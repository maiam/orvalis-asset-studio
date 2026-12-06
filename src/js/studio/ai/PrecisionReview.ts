import { LOCAL_PRECISION_SOURCE } from "./PrecisionAudit";
import type { InternalCommandApi } from "@/studio/commands/CommandApi";
import {
  type PrecisionCommand,
  type PrecisionDraft,
  type PrecisionPolicy,
  PrecisionProposalError,
  capturePrecisionTarget,
  precisionOrigin
} from "./PrecisionProposal";

type Fields = Record<string, unknown>;
export type PrecisionReview = Readonly<{
  before: string;
  after: string;
  width: number;
  height: number;
  dimensions: number;
  palette: number;
  alpha: number;
  unchecked: number;
}>;
type Context = {
  api: InternalCommandApi;
  readPolicy: () => PrecisionPolicy;
};
const approvals = new WeakMap<
  PrecisionReview,
  {
    context: Context;
    draft: PrecisionDraft;
    selected: readonly PrecisionCommand[];
  }
>();

async function execute(api: InternalCommandApi, command: string, args: Fields) {
  const response = await api.execute({
    version: 1,
    requestId: crypto.randomUUID(),
    command,
    args
  });
  if (!response.ok) {
    throw new PrecisionProposalError(
      response.error.code === "STALE_DOCUMENT" ? "stale" : "unavailable"
    );
  }
  return response.result;
}

async function check(
  context: Context,
  draft: PrecisionDraft,
  signal: AbortSignal
) {
  signal.throwIfAborted();
  const target = await capturePrecisionTarget(context.api, context.readPolicy);
  signal.throwIfAborted();
  if (precisionOrigin(draft) !== JSON.stringify(target)) {
    throw new PrecisionProposalError("stale");
  }
  if (
    target.width > 256 ||
    target.height > 256 ||
    target.width * target.height * target.layerCount * target.frameCount >
      1_000_000
  ) {
    throw new PrecisionProposalError("limit");
  }
  return target;
}

function choose(
  draft: PrecisionDraft,
  indices: readonly number[]
): PrecisionCommand[] {
  if (
    !indices.length ||
    indices.some(
      (index, i) =>
        !Number.isInteger(index) ||
        index < 0 ||
        index >= draft.commands.length ||
        (i > 0 && index <= indices[i - 1])
    )
  ) {
    throw new PrecisionProposalError("invalid");
  }
  return indices.map((i) => draft.commands[i]);
}

async function withBatch<T>(
  context: Context,
  draft: PrecisionDraft,
  selected: readonly PrecisionCommand[],
  signal: AbortSignal,
  finish: (guard: Fields, frameId: string) => Promise<T>,
  record = false
): Promise<T> {
  const target = await check(context, draft, signal);
  const { documentId, expectedRevision, frameId } = target.guard;
  const guard = { documentId, expectedRevision };
  const batch = await execute(
    context.api,
    "beginBatch",
    record ? { ...guard, precisionSource: LOCAL_PRECISION_SOURCE } : guard
  );
  const batchId = batch.batchId;
  if (typeof batchId !== "string") {
    throw new PrecisionProposalError("unavailable");
  }
  const scoped = { ...guard, batchId };
  try {
    for (const operation of selected) {
      signal.throwIfAborted();
      await execute(context.api, operation.command, {
        ...operation.args,
        batchId
      });
    }
    await check(context, draft, signal);
    return await finish(scoped, frameId);
  } finally {
    // A successful commit or a command failure already consumes the batch.
    await context.api.execute({
      version: 1,
      requestId: crypto.randomUUID(),
      command: "cancelBatch",
      args: scoped
    });
  }
}

function png(result: Fields): string {
  const value = result.base64;
  if (
    result.mimeType !== "image/png" ||
    typeof value !== "string" ||
    value.length > 400_000 ||
    !/^[a-z0-9+/]+=*$/i.test(value)
  ) {
    throw new PrecisionProposalError("unavailable");
  }
  return `data:image/png;base64,${value}`;
}

function diagnostics(
  result: Fields
): Pick<PrecisionReview, "dimensions" | "palette" | "alpha" | "unchecked"> {
  if (!Array.isArray(result.issues) || typeof result.total !== "number") {
    throw new PrecisionProposalError("unavailable");
  }
  const counts = {
    dimensions: 0,
    palette: 0,
    alpha: 0,
    unchecked: Math.max(0, result.total - result.issues.length)
  };
  for (const issue of result.issues) {
    switch (issue.rule) {
      case "dimensions":
        counts.dimensions++;
        break;
      case "palette":
        counts.palette++;
        break;
      case "alpha":
        counts.alpha++;
        break;
    }
  }
  return counts;
}

export async function previewPrecisionReview(
  context: Context,
  draft: PrecisionDraft,
  indices: readonly number[],
  signal: AbortSignal
): Promise<PrecisionReview> {
  const target = await check(context, draft, signal);
  const selected = choose(draft, indices);
  const { documentId, expectedRevision, frameId } = target.guard;
  const before = png(
    await execute(context.api, "exportPNG", {
      documentId,
      expectedRevision,
      frameId
    })
  );
  const preview = await withBatch(
    context,
    draft,
    selected,
    signal,
    async (scope, frameId) => {
      const after = png(
        await execute(context.api, "exportPNG", { ...scope, frameId })
      );
      const report = diagnostics(
        await execute(context.api, "validateAsset", scope)
      );
      await check(context, draft, signal);
      return Object.freeze({
        before,
        after,
        width: target.width,
        height: target.height,
        ...report
      });
    }
  );
  signal.throwIfAborted();
  approvals.set(preview, { context, draft, selected });
  return preview;
}

export async function applyPrecisionReview(
  review: PrecisionReview,
  signal: AbortSignal
): Promise<boolean> {
  const approved = approvals.get(review);
  if (!approved) {
    throw new PrecisionProposalError("invalid");
  }
  approvals.delete(review);
  const { context, draft, selected } = approved;
  if (draft.providerId !== LOCAL_PRECISION_SOURCE) {
    throw new PrecisionProposalError("unavailable");
  }
  return withBatch(
    context,
    draft,
    selected,
    signal,
    async (scope) => {
      signal.throwIfAborted();
      const result = await execute(context.api, "commitBatch", scope);
      return result.changed === true;
    },
    true
  );
}
