import { remapInsertedFrame } from "@/studio/animation/DocumentCycles";
import {
  LOCAL_PRECISION_SOURCE,
  MAX_PRECISION_RECORDS,
  type PrecisionAuditOperation,
  readPrecisionAudit
} from "@/studio/ai/PrecisionAudit";
import { Constants } from "@/Constants";
import { app } from "@/app";
import type { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import type { HistoryService } from "@/service/HistoryService";
import { captureDocument } from "@/studio/library/EditorBridge";
import type { LibraryRepository } from "@/studio/library/Repository";
import { encodePixels, LibraryError } from "@/studio/library/Schema";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import { exportNativePng } from "@/studio/precision/NativePng";
import {
  defaultProfile,
  parseProfile,
  rgbaHex,
  type ProjectProfile
} from "@/studio/precision/Profile";
import { activeProject } from "@/studio/precision/ProjectContext";
import { validateDocument } from "@/studio/precision/Validator";
import {
  applyToDocument,
  checkProjectRules
} from "@/studio/procedural/ApplyGeneration";
import { GenerationService } from "@/studio/procedural/GenerationService";
import {
  GenerationError,
  normalizeRecipe,
  rgbaDigest
} from "@/studio/procedural/Recipe";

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
  "createFrame",
  "setPalette",
  "validateAsset",
  "generateTexture",
  "exportPNG",
  "saveAsset",
  "beginBatch",
  "commitBatch",
  "cancelBatch",
  "undo",
  "redo"
] as const;
const BATCHABLE = new Set<string>([
  "setPixel",
  "fillRectangle",
  "replaceColor",
  "setAlpha",
  "createLayer",
  "createFrame",
  "setPalette",
  "generateTexture"
]);
const BATCH_CONTROL = new Set<string>([
  "beginBatch",
  "commitBatch",
  "cancelBatch",
  "undo",
  "redo"
]);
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
  | "RECIPE_REJECTED"
  | "LIBRARY_CONFLICT"
  | "STORAGE_ERROR"
  | "BATCH_STATE"
  | "HISTORY_UNAVAILABLE"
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
  library?: LibraryRepository;
  history?: HistoryService;
  generation?: Pick<GenerationService, "generate">;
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
type CommandBatch = {
  precisionOperations?: PrecisionAuditOperation[];
  id: string;
  opening: { documentId: string; expectedRevision: number };
  original: ArrayBuffer;
  working: DocumentState;
  historyId: string | false;
  profileKey: string;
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
function restoreDocument(snapshot: ArrayBuffer): Piskel {
  let copy: Piskel | undefined;
  NativeHistory.deserialize(snapshot, (piskel) => {
    copy = piskel;
  });
  if (!copy) {
    return fail("INTERNAL_ERROR", "Não foi possível preparar a edição.");
  }
  return copy;
}
function copyDocument(document: Piskel): Piskel {
  return restoreDocument(NativeHistory.serialize(document));
}
function sameSnapshot(first: ArrayBuffer, second: ArrayBuffer): boolean {
  if (first.byteLength !== second.byteLength) {
    return false;
  }
  const a = new Uint8Array(first),
    b = new Uint8Array(second);
  return a.every((value, i) => value === b[i]);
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
    savePath: document.savePath,
    commandPalette: document.commandPalette,
    hiddenFrames: document.hiddenFrames,
    voxelPreview: document.voxelPreview,
    proceduralRecipes: document.proceduralRecipes,
    precisionAudit: document.precisionAudit,
    animationCycles: document.animationCycles,
    articulationRig: document.articulationRig,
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
    frames: state.frameIds.map((id) => ({ id })),
    palette: [...(state.document.commandPalette ?? [])]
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
  const { canReplaceDocument, library } = options;
  const wrapped = controller.getWrappedPiskelController();
  function history(): HistoryService | undefined {
    const candidate = options.history ?? app.historyService;
    return candidate?.piskelController === wrapped &&
      candidate.supportsCommandNavigation() &&
      candidate.getCurrentStateId()
      ? candidate
      : undefined;
  }
  const generator =
    options.generation ??
    (typeof Worker !== "undefined" ? new GenerationService() : undefined);
  let state: DocumentState | undefined;
  let batch: CommandBatch | undefined;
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

  function publish(
    active: DocumentState,
    next: Piskel,
    extra: JsonObject,
    batchEdit: boolean = false
  ): JsonObject {
    if (!batchEdit) {
      controller.setPiskel(next, { preserveState: true });
    }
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
    if (!batchEdit) {
      active.revision++;
    }
    return {
      ...extra,
      revision: active.revision,
      changed: true,
      ...(batchEdit ? { provisional: true } : {})
    };
  }

  function frameIndex(active: DocumentState, value: unknown): number {
    const index = active.frameIds.indexOf(identifier(value, "args.frameId"));
    if (index < 0) {
      return fail("NOT_FOUND", "Quadro não encontrado.", "args.frameId");
    }
    return index;
  }

  function profile(): {
    projectId: string | null;
    version: number | null;
    rules: ProjectProfile;
  } {
    return {
      projectId: activeProject?.id ?? null,
      version: activeProject?.profileVersion ?? null,
      rules: activeProject?.profile
        ? parseProfile(activeProject.profile)
        : defaultProfile()
    };
  }

  function liveFor(open: CommandBatch): DocumentState {
    const live = requireEdit(sync(wrapped.piskel), open.opening);
    if (
      open.profileKey !== JSON.stringify(profile()) ||
      open.historyId !== history()?.getCurrentStateId()
    ) {
      return fail(
        "STALE_DOCUMENT",
        "O perfil ou o histórico mudou durante o lote."
      );
    }
    return live;
  }

  async function apply(
    command: Command,
    args: JsonObject
  ): Promise<JsonObject> {
    if (command === "capabilities") {
      shape(args, []);
      return {
        versions: [VERSION],
        commands: COMMANDS.filter(
          (name) =>
            (name !== "saveAsset" || library) &&
            (name !== "generateTexture" || generator) &&
            (!BATCH_CONTROL.has(name) || history())
        ),
        limits: {
          dimension: DIMENSION,
          samples: SAMPLES,
          layers: STRUCTURE_LIMIT,
          frames: STRUCTURE_LIMIT,
          palette: Constants.MAX_PALETTE_COLORS
        },
        library: Boolean(library),
        worker: Boolean(generator),
        history: Boolean(history()),
        batchReads: Boolean(history()),
        precisionAudit: Boolean(history())
      };
    }
    const live = sync(wrapped.piskel);
    if (command === "beginBatch") {
      shape(args, EDIT_ARGS, ["precisionSource"]);
      if (
        "precisionSource" in args &&
        args.precisionSource !== LOCAL_PRECISION_SOURCE
      ) {
        return fail("INVALID_ARGUMENT", "Origem de revisão indisponível.");
      }
      const active = requireEdit(live, args);
      const service = history();
      if (!service) {
        return fail(
          "HISTORY_UNAVAILABLE",
          "O histórico não está ativo nesta sessão."
        );
      }
      if (batch) {
        return fail("BATCH_STATE", "Já existe um lote aberto.");
      }
      checkSize(
        active.document.getWidth(),
        active.document.getHeight(),
        active.layerIds.length,
        active.frameIds.length
      );
      const snapshot = NativeHistory.serialize(active.document);
      const copy = restoreDocument(snapshot);
      batch = {
        id: crypto.randomUUID(),
        ...(args.precisionSource === LOCAL_PRECISION_SOURCE
          ? { precisionOperations: [] }
          : {}),
        original: snapshot,
        opening: {
          documentId: active.documentId,
          expectedRevision: active.revision
        },
        historyId: service.getCurrentStateId(),
        profileKey: JSON.stringify(profile()),
        working: {
          ...active,
          document: copy,
          layers: [...copy.getLayers()],
          frameLayout: frameLayout(copy),
          signature: signature(copy),
          layerIds: [...active.layerIds],
          frameIds: [...active.frameIds]
        }
      };
      return { batchId: batch.id, revision: active.revision };
    }

    if (command === "commitBatch" || command === "cancelBatch") {
      shape(args, [...EDIT_ARGS, "batchId"]);
      if (!batch || args.batchId !== batch.id) {
        return fail("BATCH_STATE", "Lote não encontrado.");
      }
      const open = batch;
      requireEdit(open.working, args);
      if (command === "cancelBatch") {
        batch = undefined;
        return { cancelled: true };
      }
      const active = liveFor(open);
      const working = open.working;
      const changed = !sameSnapshot(
        open.original,
        NativeHistory.serialize(working.document)
      );
      batch = undefined;
      // Reverted pixels really are a no-op; handles from an uncommitted
      // structure do not become visible in the live session.
      if (!changed) {
        return { revision: active.revision, changed: false };
      }
      if (open.precisionOperations?.length) {
        working.document.precisionAudit = readPrecisionAudit([
          ...working.document.precisionAudit.slice(
            -(MAX_PRECISION_RECORDS - 1)
          ),
          {
            version: 1,
            source: LOCAL_PRECISION_SOURCE,
            fromRevision: active.revision,
            toRevision: active.revision + 1,
            operations: open.precisionOperations
          }
        ]);
      }
      const result = publish(active, working.document, {});
      active.layerIds = [...working.layerIds];
      active.frameIds = [...working.frameIds];
      return result;
    }

    if (command === "undo" || command === "redo") {
      shape(args, EDIT_ARGS);
      if (batch) {
        return fail(
          "BATCH_STATE",
          "Confirme ou cancele o lote antes de navegar no histórico."
        );
      }
      const active = requireEdit(live, args);
      const service = history();
      if (!service?.navigateCommand(command)) {
        return fail(
          "HISTORY_UNAVAILABLE",
          "Não há estado disponível nessa direção."
        );
      }
      const next = sync(wrapped.piskel);
      if (!next) {
        return fail(
          "HISTORY_UNAVAILABLE",
          "Estado de histórico não encontrado."
        );
      }
      next.documentId = active.documentId;
      next.revision = active.revision + 1;
      return { ...describe(next), changed: true };
    }

    const hasBatchId = Object.prototype.hasOwnProperty.call(args, "batchId");
    const scoped =
      hasBatchId && batch && args.batchId === batch.id ? batch : undefined;
    const batchRead = command === "validateAsset" || command === "exportPNG";
    if (hasBatchId && (!scoped || (!BATCHABLE.has(command) && !batchRead))) {
      return fail("BATCH_STATE", "O comando não pertence a um lote válido.");
    }
    if (
      batch &&
      !scoped &&
      (BATCHABLE.has(command) ||
        command === "createAsset" ||
        command === "saveAsset")
    ) {
      return fail(
        "BATCH_STATE",
        "Confirme ou cancele o lote antes de outra escrita."
      );
    }
    if (scoped) {
      if (
        scoped.precisionOperations &&
        command !== "setPixel" &&
        command !== "fillRectangle" &&
        !batchRead
      ) {
        return fail(
          "BATCH_STATE",
          "O lote de precisão aceita apenas pixel e retângulo."
        );
      }
      liveFor(scoped);
      // The common implementation validates identical arguments and uses an
      // isolated document; only the batch envelope is removed.
      const { batchId: _batchId, ...editArgs } = args;
      args = editArgs;
    }
    const current = scoped?.working ?? live;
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

    if (command === "setPalette") {
      shape(args, [...EDIT_ARGS, "palette"]);
      const active = requireEdit(current, args);
      if (
        !Array.isArray(args.palette) ||
        args.palette.length > Constants.MAX_PALETTE_COLORS
      ) {
        return fail(
          "INVALID_ARGUMENT",
          "Informe uma lista de cores RGBA dentro do limite.",
          "args.palette"
        );
      }
      const rules = profile().rules;
      const colors = [
        ...new Set(
          Array.from(args.palette, (color: unknown, i) => {
            const pixel = rgba(color, "args.palette." + i);
            const hex = rgbaHex(pixel);
            const alpha = pixel >>> 24;
            if (
              (rules.alpha === "opaque" && alpha !== 255) ||
              (rules.alpha === "binary" && alpha !== 0 && alpha !== 255) ||
              (rules.palette.length && !rules.palette.includes(hex))
            ) {
              return fail(
                "INVALID_ARGUMENT",
                "A cor não é permitida pelo perfil ativo.",
                "args.palette." + i
              );
            }
            return hex;
          })
        )
      ];
      const previous = active.document.commandPalette ?? [];
      const changed =
        colors.length !== previous.length ||
        colors.some((color, i) => color !== previous[i]);
      if (!changed) {
        return {
          revision: active.revision,
          changed: false,
          palette: [...previous],
          ...(scoped ? { provisional: true } : {})
        };
      }
      const next = copyDocument(active.document);
      next.commandPalette = colors.length ? colors : undefined;
      return publish(active, next, { palette: [...colors] }, Boolean(scoped));
    }

    if (command === "validateAsset" || command === "exportPNG") {
      shape(
        args,
        command === "validateAsset" ? EDIT_ARGS : [...EDIT_ARGS, "frameId"]
      );
      const active = requireEdit(current, args);
      const document = active.document;
      const width = document.getWidth();
      const height = document.getHeight();
      checkSize(width, height, active.layerIds.length, active.frameIds.length);
      if (command === "validateAsset") {
        return {
          ...validateDocument(document, profile().rules),
          revision: active.revision
        };
      }
      const revision = active.revision;
      const png = exportNativePng(
        document,
        1,
        frameIndex(active, args.frameId)
      );
      return {
        revision,
        mimeType: "image/png",
        width,
        height,
        base64: encodePixels(new Uint8Array(await png.arrayBuffer()))
      };
    }

    if (command === "generateTexture") {
      shape(args, [...TARGET_ARGS, "x", "y", "mode", "recipe"]);
      const active = requireEdit(current, args);
      if (!generator) {
        return fail("UNAVAILABLE", "Worker de geração indisponível.");
      }
      const layer = active.layerIds.indexOf(
        identifier(args.layerId, "args.layerId")
      );
      const frame = frameIndex(active, args.frameId);
      if (layer < 0) {
        return fail("NOT_FOUND", "Camada não encontrada.", "args.layerId");
      }
      const mode = args.mode;
      if (mode !== "replace" && mode !== "new-layer") {
        return fail(
          "INVALID_ARGUMENT",
          "Modo de geração inválido.",
          "args.mode"
        );
      }
      const x = int(args.x, "args.x");
      const y = int(args.y, "args.y");
      if (!object(args.recipe)) {
        return fail(
          "RECIPE_REJECTED",
          "Receita procedural inválida.",
          "args.recipe"
        );
      }
      const startContext = profile();
      const work = active.document.commandPalette ?? [];
      const fallback = work.length ? work : startContext.rules.palette;
      const recipeInput =
        Array.isArray(args.recipe.palette) &&
        args.recipe.palette.length === 0 &&
        fallback.length
          ? { ...args.recipe, palette: [...fallback] }
          : args.recipe;
      try {
        const recipe = normalizeRecipe(recipeInput);
        const document = active.document;
        const width = document.getWidth();
        const height = document.getHeight();
        checkSize(
          width,
          height,
          active.layerIds.length + (mode === "new-layer" ? 1 : 0),
          active.frameIds.length
        );
        if (document.proceduralRecipes.length >= 128) {
          return fail("LIMIT_EXCEEDED", "Limite de receitas no documento.");
        }
        if (recipe.size > width - x || recipe.size > height - y) {
          return fail(
            "OUT_OF_BOUNDS",
            "A textura não cabe no destino.",
            "args.recipe.size"
          );
        }
        const guard = {
          documentId: active.documentId,
          expectedRevision: active.revision
        };
        const generated = await generator.generate(recipe);
        const hash = await rgbaDigest(generated.rgba);
        if (scoped) {
          liveFor(scoped);
          requireEdit(scoped.working, guard);
        } else {
          requireEdit(sync(wrapped.piskel), guard);
        }
        if (JSON.stringify(startContext) !== JSON.stringify(profile())) {
          return fail(
            "STALE_DOCUMENT",
            "O perfil ativo mudou durante a geração."
          );
        }
        checkProjectRules(generated, document, startContext.rules);
        const record = {
          id: crypto.randomUUID(),
          recipe: { ...generated.recipe },
          rgbaHash: hash,
          target: { layer, frame, x, y, size: recipe.size }
        };
        const result = applyToDocument(
          document,
          generated,
          { mode, layer, frame, x, y },
          record
        );
        const layerId =
          mode === "new-layer"
            ? crypto.randomUUID()
            : active.layerIds[result.layer];
        return publish(
          active,
          result.document,
          {
            ...(mode === "new-layer" ? { layerId } : {}),
            provenance: {
              id: record.id,
              recipe: record.recipe,
              rgbaHash: hash,
              target: {
                layerId,
                frameId: active.frameIds[frame],
                x,
                y,
                size: recipe.size
              }
            }
          },
          Boolean(scoped)
        );
      } catch (error) {
        if (error instanceof GenerationError) {
          return fail(
            error.code === "worker" ? "UNAVAILABLE" : "RECIPE_REJECTED",
            error.code === "worker"
              ? "Worker de geração indisponível."
              : "A receita não pode ser aplicada ao documento.",
            "args.recipe"
          );
        }
        throw error;
      }
    }

    if (command === "saveAsset") {
      shape(args, [...EDIT_ARGS, "projectId", "destination"]);
      const active = requireEdit(current, args);
      if (!library) {
        return fail(
          "UNAVAILABLE",
          "Biblioteca não configurada para esta sessão."
        );
      }
      const projectId = identifier(args.projectId, "args.projectId");
      if (!object(args.destination)) {
        return fail(
          "INVALID_ARGUMENT",
          "Informe o destino.",
          "args.destination"
        );
      }
      const mode = args.destination.mode;
      if (mode !== "new" && mode !== "revision") {
        return fail(
          "INVALID_ARGUMENT",
          "Modo de salvamento inválido.",
          "args.destination.mode"
        );
      }
      const destination = shape(
        args.destination,
        mode === "new"
          ? ["mode", "name", "category"]
          : ["mode", "assetId", "expectedAssetVersion"],
        [],
        "args.destination"
      );
      const guard = {
        documentId: active.documentId,
        expectedRevision: active.revision
      };
      const document = active.document;
      checkSize(
        document.getWidth(),
        document.getHeight(),
        active.layerIds.length,
        active.frameIds.length
      );
      try {
        let assetId: string | undefined;
        let version = 0;
        let name = "";
        let category = "";
        if (mode === "new") {
          name = label(destination.name, "args.destination.name");
          if (
            typeof destination.category !== "string" ||
            destination.category.length > 120
          ) {
            return fail(
              "INVALID_ARGUMENT",
              "Categoria inválida.",
              "args.destination.category"
            );
          }
          category = destination.category;
        } else {
          assetId = identifier(destination.assetId, "args.destination.assetId");
          version = int(
            destination.expectedAssetVersion,
            "args.destination.expectedAssetVersion",
            1
          );
          const existing = (await library.load(assetId)).asset;
          if (existing.projectId !== projectId) {
            return fail("NOT_FOUND", "Asset não encontrado nesse projeto.");
          }
          if (existing.version !== version) {
            return fail("LIBRARY_CONFLICT", "A versão da biblioteca mudou.");
          }
          category = existing.category;
        }
        requireEdit(
          sync(controller.getWrappedPiskelController().piskel),
          guard
        );
        const snapshot = await captureDocument(document);
        requireEdit(
          sync(controller.getWrappedPiskelController().piskel),
          guard
        );
        const saved = assetId
          ? await library.save(
              assetId,
              version,
              category,
              snapshot,
              undefined,
              projectId
            )
          : await library.createAsset(projectId, name, category, snapshot);
        return {
          projectId: saved.projectId,
          assetId: saved.id,
          revisionId: saved.headRevisionId,
          assetVersion: saved.version,
          digest: snapshot.digest
        };
      } catch (error) {
        if (error instanceof LibraryError) {
          if (error.code === "missing") {
            return fail("NOT_FOUND", "Projeto ou asset não encontrado.");
          }
          if (error.code === "conflict" || error.code === "collision") {
            return fail("LIBRARY_CONFLICT", "A versão da biblioteca mudou.");
          }
          return fail(
            "STORAGE_ERROR",
            "Não foi possível salvar na biblioteca local."
          );
        }
        throw error;
      }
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
      remapInsertedFrame(next, frames);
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
      if (scoped?.precisionOperations) {
        if (command !== "setPixel" && command !== "fillRectangle") {
          return fail("BATCH_STATE", "Operação não permitida.");
        }
        const past = scoped.precisionOperations;
        const area = past.reduce((sum, op) => sum + op.width * op.height, 0);
        if (past.length >= 8 || area + w * h > 4096) {
          return fail("LIMIT_EXCEEDED", "O lote de precisão excede o limite.");
        }
        past.push({
          command,
          layer,
          frame,
          x,
          y,
          width: w,
          height: h,
          rgba: to
        });
      }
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
        return {
          revision: active.revision,
          changed: false,
          ...(scoped ? { provisional: true } : {})
        };
      }
      next = copyDocument(document);
      next.getLayerAt(layer).getFrameAt(frame).setPixels(pixels);
    }
    return publish(active, next, extra, Boolean(scoped));
  }

  const api: InternalCommandApi = {
    execute(input: unknown): Promise<CommandResponse> {
      const result = queue.then(async (): Promise<CommandResponse> => {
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
            result: await apply(request.command as Command, request.args)
          };
        } catch (error) {
          if (
            batch &&
            object(input) &&
            object(input.args) &&
            input.args.batchId === batch.id
          ) {
            batch = undefined;
          }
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
