import { requestProposal } from "./ProviderDeadline";
import type { InternalCommandApi } from "@/studio/commands/CommandApi";
import { type ProjectProfile, parseProfile } from "@/studio/precision/Profile";
import {
  AI_PROPOSAL_VERSION,
  type ProposalProvider,
  supportsProposal
} from "./ProposalProvider";

type Fields = Record<string, unknown>;
type RGBA = readonly [number, number, number, number];
type Point = Readonly<{ x: number; y: number }>;
type Rect = Point & Readonly<{ width: number; height: number }>;
type DocumentGuard = Readonly<{
  documentId: string;
  expectedRevision: number;
  layerId: string;
  frameId: string;
}>;
export type PrecisionPolicy = Readonly<{
  layerIndex: number;
  frameIndex: number;
  layerOpacity: number;
  profile: ProjectProfile;
  projectKey: string;
}>;
export type PrecisionCommand = Readonly<{
  version: 1;
  requestId: string;
}> &
  (
    | Readonly<{
        command: "setPixel";
        args: DocumentGuard & Point & { readonly rgba: RGBA };
      }>
    | Readonly<{
        command: "fillRectangle";
        args: DocumentGuard & { readonly rect: Rect; readonly rgba: RGBA };
      }>
  );
export type PrecisionDraft = Readonly<{
  instruction: string;
  providerId: string;
  policyFingerprint: string;
  commands: readonly PrecisionCommand[];
}>;

export class PrecisionProposalError extends Error {
  constructor(
    readonly code: "invalid" | "stale" | "unavailable" | "policy" | "limit"
  ) {
    super(code);
  }
}

function record(value: unknown): Fields {
  if (
    typeof value !== "object" ||
    value === null ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new PrecisionProposalError("invalid");
  }
  return value as Fields;
}

function exact(obj: Fields, keys: readonly string[]): void {
  if (
    Object.keys(obj).length !== keys.length ||
    keys.some((k) => !Object.prototype.hasOwnProperty.call(obj, k))
  ) {
    throw new PrecisionProposalError("invalid");
  }
}

function integer(value: unknown, low: number, high: number): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < low ||
    value > high
  ) {
    throw new PrecisionProposalError("invalid");
  }
  return value;
}

function id(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value ||
    value.length > 80 ||
    value.trim() !== value
  ) {
    throw new PrecisionProposalError("invalid");
  }
  return value;
}

function surface(list: unknown, index: number): string {
  if (!Array.isArray(list)) {
    throw new PrecisionProposalError("invalid");
  }
  return id(record(list[integer(index, 0, list.length - 1)]).id);
}

export type PrecisionTarget = Readonly<{
  guard: DocumentGuard;
  width: number;
  height: number;
  policy: PrecisionPolicy;
  layerCount: number;
  frameCount: number;
}>;
export async function capturePrecisionTarget(
  api: InternalCommandApi,
  readPolicy: () => PrecisionPolicy
): Promise<PrecisionTarget> {
  const result = await api.execute({
    version: 1,
    requestId: "precision-document",
    command: "getDocument",
    args: {}
  });
  if (!result.ok) {
    throw new PrecisionProposalError("unavailable");
  }
  const document = result.result;
  const policy = readPolicy();
  return {
    layerCount: Array.isArray(document.layers) ? document.layers.length : 0,
    frameCount: Array.isArray(document.frames) ? document.frames.length : 0,
    width: integer(document.width, 1, 4096),
    height: integer(document.height, 1, 4096),
    guard: {
      documentId: id(document.documentId),
      expectedRevision: integer(document.revision, 0, Number.MAX_SAFE_INTEGER),
      layerId: surface(document.layers, policy.layerIndex),
      frameId: surface(document.frames, policy.frameIndex)
    },
    policy: {
      layerIndex: policy.layerIndex,
      frameIndex: policy.frameIndex,
      layerOpacity: policy.layerOpacity,
      projectKey: policy.projectKey,
      profile: parseProfile(policy.profile)
    }
  };
}

function readColor(value: unknown, target: PrecisionTarget): RGBA {
  if (!Array.isArray(value) || value.length !== 4) {
    throw new PrecisionProposalError("invalid");
  }
  const color: RGBA = [
    integer(value[0], 0, 255),
    integer(value[1], 0, 255),
    integer(value[2], 0, 255),
    integer(value[3], 0, 255)
  ];
  const { profile, layerOpacity } = target.policy;
  if (!Number.isFinite(layerOpacity) || layerOpacity < 0 || layerOpacity > 1) {
    throw new PrecisionProposalError("policy");
  }
  const alpha = color[3] * layerOpacity;
  const hex = "#" + color.map((n) => n.toString(16).padStart(2, "0")).join("");
  if (
    (profile.alpha === "opaque" && alpha !== 255) ||
    (profile.alpha === "binary" && alpha !== 0 && alpha !== 255) ||
    (alpha !== 0 &&
      profile.palette.length > 0 &&
      !profile.palette.includes(hex))
  ) {
    throw new PrecisionProposalError("policy");
  }
  return color;
}

function compile(
  input: unknown,
  target: PrecisionTarget,
  requestId: string
): PrecisionCommand[] {
  const result = record(input);
  exact(result, ["version", "kind", "operations"]);
  if (
    result.version !== AI_PROPOSAL_VERSION ||
    result.kind !== "precision" ||
    !Array.isArray(result.operations) ||
    result.operations.length < 1 ||
    result.operations.length > 8
  ) {
    throw new PrecisionProposalError("invalid");
  }
  const {
    policy: { profile },
    width,
    height
  } = target;
  if (
    profile.size !== null &&
    (profile.size !== width || profile.size !== height)
  ) {
    throw new PrecisionProposalError("policy");
  }
  let pixels = 0;
  return Array.from(result.operations, (item: unknown, i): PrecisionCommand => {
    const op = record(item);
    const envelope = {
      version: 1 as const,
      requestId: `${requestId}-${i + 1}`
    };
    if (op.command !== "setPixel" && op.command !== "fillRectangle") {
      throw new PrecisionProposalError("invalid");
    }
    exact(
      op,
      op.command === "setPixel"
        ? ["command", "x", "y", "rgba"]
        : ["command", "x", "y", "width", "height", "rgba"]
    );
    const x = integer(op.x, 0, width - 1);
    const y = integer(op.y, 0, height - 1);
    const rgba = readColor(op.rgba, target);
    const args = { ...target.guard, rgba };
    if (op.command === "setPixel") {
      if (++pixels > 4096) {
        throw new PrecisionProposalError("invalid");
      }
      return { ...envelope, command: "setPixel", args: { ...args, x, y } };
    }
    const w = integer(op.width, 1, width - x);
    const h = integer(op.height, 1, height - y);
    pixels += w * h;
    if (pixels > 4096) {
      throw new PrecisionProposalError("invalid");
    }
    return {
      ...envelope,
      command: "fillRectangle",
      args: { ...args, rect: { x, y, width: w, height: h } }
    };
  });
}

const pixel =
  /^(?:pixel|pinte o pixel) +(\d+) +(\d+) +#([0-9a-f]{6}(?:[0-9a-f]{2})?)$/i;
const rect =
  /^(?:retângulo|retangulo|rectangle|preencha o retângulo) +(\d+) +(\d+) +(\d+) +(\d+) +#([0-9a-f]{6}(?:[0-9a-f]{2})?)$/i;

function rgbaFromHex(hex: string): number[] {
  const value = hex.length === 6 ? hex + "ff" : hex;
  return [0, 2, 4, 6].map((i) => Number.parseInt(value.slice(i, i + 2), 16));
}

export const demoPrecisionProvider: ProposalProvider = {
  capabilities: {
    version: AI_PROPOSAL_VERSION,
    providerId: "local-precision-demo-v1",
    execution: "local",
    kinds: ["precision"]
  },
  async propose(request, signal) {
    signal.throwIfAborted();
    if (request.kind !== "precision") {
      throw new PrecisionProposalError("invalid");
    }
    const operations = request.instruction.split(/\r?\n/).map((line) => {
      const clean = line.trim();
      const p = pixel.exec(clean);
      if (p) {
        return {
          command: "setPixel",
          x: Number(p[1]),
          y: Number(p[2]),
          rgba: rgbaFromHex(p[3])
        };
      }
      const r = rect.exec(clean);
      if (!r) {
        return null; // The Studio rejects the whole malformed proposal.
      }
      return {
        command: "fillRectangle",
        x: Number(r[1]),
        y: Number(r[2]),
        width: Number(r[3]),
        height: Number(r[4]),
        rgba: rgbaFromHex(r[5])
      };
    });
    return { version: AI_PROPOSAL_VERSION, kind: request.kind, operations };
  }
};

const issued = new WeakMap<PrecisionDraft, string>();

export function precisionOrigin(draft: PrecisionDraft): string | undefined {
  return issued.get(draft);
}

// The only request this flow can execute against CommandApi is getDocument.
// Returned write envelopes are data for future explicit review, never sent here.
export async function preparePrecisionProposal(
  api: InternalCommandApi,
  provider: ProposalProvider,
  readPolicy: () => PrecisionPolicy,
  text: string,
  signal: AbortSignal
): Promise<PrecisionDraft> {
  const instruction = text.trim();
  if (!instruction || instruction.length > 400) {
    throw new PrecisionProposalError("invalid");
  }
  if (
    provider.capabilities.execution !== "local" ||
    !supportsProposal(provider, "precision")
  ) {
    throw new PrecisionProposalError("unavailable");
  }
  signal.throwIfAborted();
  const start = await capturePrecisionTarget(api, readPolicy);
  signal.throwIfAborted();
  const requestId = crypto.randomUUID();
  const raw = await requestProposal(
    provider,
    {
      version: AI_PROPOSAL_VERSION,
      kind: "precision",
      requestId,
      instruction,
      commandApiVersion: 1,
      context: {
        width: start.width,
        height: start.height,
        layerIds: [start.guard.layerId],
        frameIds: [start.guard.frameId]
      }
    },
    signal
  );
  signal.throwIfAborted();
  const end = await capturePrecisionTarget(api, readPolicy);
  signal.throwIfAborted();
  if (JSON.stringify(start) !== JSON.stringify(end)) {
    throw new PrecisionProposalError("stale");
  }
  const commands = compile(raw, start, requestId);
  for (const command of commands) {
    Object.freeze(command.args.rgba);
    if (command.command === "fillRectangle") {
      Object.freeze(command.args.rect);
    }
    Object.freeze(command.args);
    Object.freeze(command);
  }
  const draft = Object.freeze({
    instruction,
    providerId: provider.capabilities.providerId,
    policyFingerprint: JSON.stringify(start.policy),
    commands: Object.freeze(commands)
  });
  issued.set(draft, JSON.stringify(start));
  return draft;
}
