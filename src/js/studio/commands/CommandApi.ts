import { Constants } from "@/Constants";
import type { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import { NativeHistory } from "@/studio/precision/NativeHistory";

const VERSION = 1;
const COMMANDS = [
  "capabilities",
  "getDocument",
  "createAsset",
  "setPixel",
  "fillRectangle",
  "replaceColor",
  "setAlpha",
  "createLayer",
  "createFrame"
] as const;
const DIMENSION = 4096;
const SAMPLES = 64_000_000;
const STRUCTURE_LIMIT = 256;
type Command = (typeof COMMANDS)[number];
type JsonObject = Record<string, unknown>;
type ErrorCode =
  | "INVALID_REQUEST"
  | "UNSUPPORTED_VERSION"
  | "UNKNOWN_COMMAND"
  | "INVALID_ARGUMENT"
  | "NOT_FOUND"
  | "OUT_OF_BOUNDS"
  | "LIMIT_EXCEEDED"
  | "STALE_DOCUMENT"
  | "UNAVAILABLE"
  | "INTERNAL_ERROR";
export type CommandResponse = {
  version: 1;
  requestId: string | null;
} & (
  | { ok: true; result: JsonObject }
  | { ok: false; error: { code: ErrorCode; message: string; path?: string } }
);
export type InternalCommandApi = {
  execute(input: unknown): Promise<CommandResponse>;
};

// A caller decides whether its editor context can be replaced. The shared live
// Library panel is not wired to this API: new drafts must not inherit its asset.
export type CommandOptions = {
  canReplaceDocument?: (document: Piskel) => boolean;
};

type DocumentState = {
  document: Piskel;
  documentId: string;
  revision: number;
  layerIds: string[];
  frameIds: string[];
  layers: Layer[];
  frameLayout: string;
  signature: string;
};
class CommandError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly path?: string
  ) {
    super(message);
  }
}
function fail(code: ErrorCode, message: string, path?: string): never {
  throw new CommandError(code, message, path);
}
function object(input: unknown): input is JsonObject {
  return (
    input !== null &&
    typeof input === "object" &&
    [Object.prototype, null].includes(Object.getPrototypeOf(input))
  );
}
function shape(
  input: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
  path = "args",
  code: ErrorCode = "INVALID_ARGUMENT"
): JsonObject {
  if (!object(input)) {
    return fail(code, "Informe um objeto.", path);
  }
  const keys = Object.keys(input);
  for (const key of keys) {
    if (!required.includes(key) && !optional.includes(key)) {
      return fail(code, "Campo desconhecido.", path + "." + key);
    }
  }
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(input, key)) {
      return fail(code, "Campo obrigatório.", path + "." + key);
    }
  }
  return input;
}
function int(
  value: unknown,
  path: string,
  min = 0,
  max = Number.MAX_SAFE_INTEGER
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  ) {
    return fail("INVALID_ARGUMENT", "Valor inteiro fora do intervalo.", path);
  }
  return value;
}
function label(value: unknown, path: string, limit = 120): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit) {
    return fail("INVALID_ARGUMENT", "Texto vazio ou muito longo.", path);
  }
  return value.trim();
}
function identifier(value: unknown, path: string): string {
  if (
    typeof value !== "string" ||
    !value ||
    value.length > 80 ||
    value !== value.trim()
  ) {
    return fail("INVALID_ARGUMENT", "Identificador inválido.", path);
  }
  return value;
}
function rgba(value: unknown, path: string): number {
  if (!Array.isArray(value) || value.length !== 4) {
    return fail("INVALID_ARGUMENT", "Informe quatro canais RGBA.", path);
  }
  return (
    (int(value[0], path + ".0", 0, 255) |
      (int(value[1], path + ".1", 0, 255) << 8) |
      (int(value[2], path + ".2", 0, 255) << 16) |
      (int(value[3], path + ".3", 0, 255) << 24)) >>>
    0
  );
}
function checkSize(
  width: number,
  height: number,
  layers = 1,
  frames = 1
): void {
  if (
    width > DIMENSION ||
    height > DIMENSION ||
    layers > STRUCTURE_LIMIT ||
    frames > STRUCTURE_LIMIT ||
    width * height * layers * frames > SAMPLES
  ) {
    fail("LIMIT_EXCEEDED", "O documento excede o limite de edição.");
  }
}
function copyDocument(document: Piskel): Piskel {
  let copy: Piskel | undefined;
  NativeHistory.deserialize(NativeHistory.serialize(document), (piskel) => {
    copy = piskel;
  });
  if (!copy) {
    return fail("INTERNAL_ERROR", "Não foi possível preparar a edição.");
  }
  return copy;
}
function frameLayout(document: Piskel): string {
  return JSON.stringify(
    document
      .getLayers()
      .map((layer) => layer.getFrames().map((frame) => frame.id))
  );
}
function signature(document: Piskel): string {
  return JSON.stringify({
    size: [document.getWidth(), document.getHeight()],
    name: document.getDescriptor(),
    fps: document.getFPS(),
    hiddenFrames: document.hiddenFrames,
    voxelPreview: document.voxelPreview,
    proceduralRecipes: document.proceduralRecipes,
    layers: document
      .getLayers()
      .map((layer) => [
        layer.getName(),
        layer.getOpacity(),
        layer.getFrames().map((frame) => frame.getHash())
      ])
  });
}
function describe(state: DocumentState): JsonObject {
  return {
    documentId: state.documentId,
    revision: state.revision,
    name: state.document.getDescriptor().name,
    width: state.document.getWidth(),
    height: state.document.getHeight(),
    layers: state.layerIds.map((id, i) => ({
      id,
      name: state.document.getLayerAt(i).getName()
    })),
    frames: state.frameIds.map((id) => ({ id }))
  };
}
const EDIT_ARGS = ["documentId", "expectedRevision"] as const;
const TARGET_ARGS = [...EDIT_ARGS, "layerId", "frameId"] as const;

const sessions = new WeakMap<PublicPiskelController, InternalCommandApi>();

// Module-only entry point. No global, external transport, or UI activation.
export function createCommandApi(
  controller: PublicPiskelController,
  options: CommandOptions = {}
): InternalCommandApi {
  const existing = sessions.get(controller);
  if (existing) {
    return existing;
  }
  const canReplaceDocument = options.canReplaceDocument;
  let state: DocumentState | undefined;
  let queue: Promise<void> = Promise.resolve();

  function sync(document: Piskel | undefined): DocumentState | undefined {
    if (!document) {
      state = undefined;
      return undefined;
    }
    const nextSignature = signature(document);
    const nextLayout = frameLayout(document);
    const layers = document.getLayers();
    if (!state || state.document !== document) {
      state = {
        document,
        documentId: crypto.randomUUID(),
        revision: 0,
        layerIds: layers.map(() => crypto.randomUUID()),
        frameIds: Array.from({ length: document.getFrameCount() }, () =>
          crypto.randomUUID()
        ),
        layers: [...layers],
        frameLayout: nextLayout,
        signature: nextSignature
      };
    } else {
      const layersChanged =
        state.layers.length !== layers.length ||
        layers.some((l, i) => state?.layers[i] !== l);
      if (layersChanged || state.frameLayout !== nextLayout) {
        state.layerIds = layers.map(() => crypto.randomUUID());
        state.frameIds = Array.from({ length: document.getFrameCount() }, () =>
          crypto.randomUUID()
        );
      }
      if (
        layersChanged ||
        state.frameLayout !== nextLayout ||
        state.signature !== nextSignature
      ) {
        state.revision++;
      }
      state.layers = [...layers];
      state.frameLayout = nextLayout;
      state.signature = nextSignature;
    }
    return state;
  }

  function requireEdit(
    current: DocumentState | undefined,
    args: JsonObject
  ): DocumentState {
    const id = identifier(args.documentId, "args.documentId");
    const revision = int(args.expectedRevision, "args.expectedRevision");
    if (
      !current ||
      current.documentId !== id ||
      current.revision !== revision
    ) {
      return fail(
        "STALE_DOCUMENT",
        "O documento mudou. Consulte novamente o estado."
      );
    }
    return current;
  }

  function apply(command: Command, args: JsonObject): JsonObject {
    if (command === "capabilities") {
      shape(args, []);
      return {
        versions: [VERSION],
        commands: [...COMMANDS],
        limits: {
          dimension: DIMENSION,
          samples: SAMPLES,
          layers: STRUCTURE_LIMIT,
          frames: STRUCTURE_LIMIT
        },
        library: false,
        worker: false
      };
    }
    const current = sync(controller.getWrappedPiskelController().piskel);
    if (command === "getDocument") {
      shape(args, []);
      if (!current) {
        return fail("NOT_FOUND", "Não há documento ativo.");
      }
      return describe(current);
    }
    if (command === "createAsset") {
      shape(args, ["name", "width", "height"], ["replaceDocument"]);
      const name = label(args.name, "args.name");
      const width = int(args.width, "args.width", 1);
      const height = int(args.height, "args.height", 1);
      checkSize(width, height);
      if (current) {
        if (args.replaceDocument === undefined) {
          return fail(
            "STALE_DOCUMENT",
            "A substituição do documento ativo deve ser explícita."
          );
        }
        const replace = shape(
          args.replaceDocument,
          EDIT_ARGS,
          [],
          "args.replaceDocument"
        );
        requireEdit(current, replace);
        if (!canReplaceDocument?.(current.document)) {
          return fail(
            "UNAVAILABLE",
            "Este contexto não permite substituir o documento."
          );
        }
      } else if (args.replaceDocument !== undefined) {
        return fail(
          "STALE_DOCUMENT",
          "Não há documento ativo para substituir."
        );
      }
      const draft = Piskel.fromLayers(
        [Layer.fromFrames("Layer 1", [new Frame(width, height)])],
        Constants.DEFAULT.FPS,
        new Descriptor(name, "")
      );
      controller.setPiskel(draft, {
        selection: { layerIndex: 0, frameIndex: 0 }
      });
      const result = sync(draft);
      if (!result) {
        return fail("INTERNAL_ERROR", "Não foi possível iniciar o rascunho.");
      }
      return describe(result);
    }

    const required =
      command === "createLayer"
        ? [...EDIT_ARGS, "name"]
        : command === "createFrame"
          ? EDIT_ARGS
          : command === "setPixel"
            ? [...TARGET_ARGS, "x", "y", "rgba"]
            : command === "fillRectangle"
              ? [...TARGET_ARGS, "rect", "rgba"]
              : command === "setAlpha"
                ? [...TARGET_ARGS, "rect", "alpha"]
                : [...TARGET_ARGS, "from", "to"];
    shape(args, required, command === "replaceColor" ? ["rect"] : []);
    const active = requireEdit(current, args);
    const document = active.document;
    const width = document.getWidth();
    const height = document.getHeight();
    const layers = active.layerIds.length;
    const frames = active.frameIds.length;
    const extra: JsonObject = {};
    let next: Piskel;
    if (command === "createLayer") {
      const name = label(args.name, "args.name");
      checkSize(width, height, layers + 1, frames);
      next = copyDocument(document);
      next.addLayer(
        Layer.fromFrames(
          name,
          Array.from({ length: frames }, () => new Frame(width, height))
        )
      );
      extra.layerId = crypto.randomUUID();
    } else if (command === "createFrame") {
      checkSize(width, height, layers, frames + 1);
      next = copyDocument(document);
      for (const layer of next.getLayers()) {
        layer.addFrame(new Frame(width, height));
      }
      extra.frameId = crypto.randomUUID();
    } else {
      checkSize(width, height, layers, frames);
      const layer = active.layerIds.indexOf(
        identifier(args.layerId, "args.layerId")
      );
      const frame = active.frameIds.indexOf(
        identifier(args.frameId, "args.frameId")
      );
      if (layer < 0) {
        return fail("NOT_FOUND", "Camada não encontrada.", "args.layerId");
      }
      if (frame < 0) {
        return fail("NOT_FOUND", "Quadro não encontrado.", "args.frameId");
      }
      const area =
        command === "setPixel"
          ? { x: args.x, y: args.y, width: 1, height: 1 }
          : args.rect === undefined && command === "replaceColor"
            ? { x: 0, y: 0, width, height }
            : shape(args.rect, ["x", "y", "width", "height"], [], "args.rect");
      const x = int(area.x, "args.x", -Number.MAX_SAFE_INTEGER);
      const y = int(area.y, "args.y", -Number.MAX_SAFE_INTEGER);
      const w = int(area.width, "args.rect.width", 1);
      const h = int(area.height, "args.rect.height", 1);
      if (x < 0 || x >= width || w > width - x) {
        return fail(
          "OUT_OF_BOUNDS",
          "Área fora da largura da tela.",
          command === "setPixel" ? "args.x" : "args.rect"
        );
      }
      if (y < 0 || y >= height || h > height - y) {
        return fail(
          "OUT_OF_BOUNDS",
          "Área fora da altura da tela.",
          command === "setPixel" ? "args.y" : "args.rect"
        );
      }
      const from =
        command === "replaceColor" ? rgba(args.from, "args.from") : undefined;
      const to =
        command === "setAlpha"
          ? int(args.alpha, "args.alpha", 0, 255)
          : command === "replaceColor"
            ? rgba(args.to, "args.to")
            : rgba(args.rgba, "args.rgba");
      const pixels = document.getLayerAt(layer).getFrameAt(frame).getPixels();
      let changed = false;
      for (let row = y; row < y + h; row++) {
        for (let col = x; col < x + w; col++) {
          const offset = row * width + col;
          const pixel = pixels[offset];
          if (from !== undefined && pixel !== from) {
            continue;
          }
          const updated =
            command === "setAlpha"
              ? ((pixel & 0x00ffffff) | (to << 24)) >>> 0
              : to;
          if (updated !== pixel) {
            changed = true;
            pixels[offset] = updated;
          }
        }
      }
      if (!changed) {
        return { revision: active.revision, changed: false };
      }
      next = copyDocument(document);
      next.getLayerAt(layer).getFrameAt(frame).setPixels(pixels);
    }
    controller.setPiskel(next, { preserveState: true });
    if (typeof extra.layerId === "string") {
      active.layerIds.push(extra.layerId);
    }
    if (typeof extra.frameId === "string") {
      active.frameIds.push(extra.frameId);
    }
    active.document = next;
    active.signature = signature(next);
    active.frameLayout = frameLayout(next);
    active.layers = [...next.getLayers()];
    active.revision++;
    return { ...extra, revision: active.revision, changed: true };
  }

  const api: InternalCommandApi = {
    execute(input: unknown): Promise<CommandResponse> {
      const result = queue.then((): CommandResponse => {
        let requestId: string | null = null;
        try {
          if (
            object(input) &&
            typeof input.requestId === "string" &&
            input.requestId.trim() &&
            input.requestId.length <= 80
          ) {
            requestId = input.requestId;
          }
          const request = shape(
            input,
            ["version", "requestId", "command", "args"],
            [],
            "request",
            "INVALID_REQUEST"
          );
          if (
            requestId === null ||
            typeof request.command !== "string" ||
            !Number.isSafeInteger(request.version)
          ) {
            return fail("INVALID_REQUEST", "Envelope de comando inválido.");
          }
          if (
            request.version !== VERSION &&
            request.command !== "capabilities"
          ) {
            return fail(
              "UNSUPPORTED_VERSION",
              "Versão de comandos não suportada."
            );
          }
          if (!COMMANDS.some((c) => c === request.command)) {
            return fail("UNKNOWN_COMMAND", "Comando indisponível.");
          }
          if (!object(request.args)) {
            return fail("INVALID_ARGUMENT", "Informe um objeto.", "args");
          }
          return {
            version: VERSION,
            requestId,
            ok: true,
            result: apply(request.command as Command, request.args)
          };
        } catch (error) {
          return {
            version: VERSION,
            requestId,
            ok: false,
            error:
              error instanceof CommandError
                ? {
                    code: error.code,
                    message: error.message,
                    ...(error.path ? { path: error.path } : {})
                  }
                : {
                    code: "INTERNAL_ERROR",
                    message: "Não foi possível executar o comando."
                  }
          };
        }
      });
      queue = result.then(() => {});
      return result;
    }
  };
  sessions.set(controller, api);
  return api;
}
