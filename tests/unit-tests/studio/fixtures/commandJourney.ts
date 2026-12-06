import type {
  InternalCommandApi,
  CommandResponse
} from "@/studio/commands/CommandApi";
import fixture from "./command-tile-v1.json";

type Result = Record<string, unknown>;
type Cursor = { documentId: string; expectedRevision: number };

function str(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Expected a response identifier");
  }
  return value;
}
function revision(value: unknown): number {
  if (typeof value !== "number") {
    throw new Error("Expected a response revision");
  }
  return value;
}
function firstId(value: unknown): string {
  const handle: unknown = Array.isArray(value) ? value[0] : undefined;
  if (!handle || typeof handle !== "object" || !("id" in handle)) {
    throw new Error("Expected a document handle");
  }
  return str(handle.id);
}
function cursor(result: Result): Cursor {
  return {
    documentId: str(result.documentId),
    expectedRevision: revision(result.revision)
  };
}
export type JourneyResult = {
  unsupported: CommandResponse;
  available: unknown;
  rejected: CommandResponse;
  rejectedCommit: CommandResponse;
  cancel: Result;
  cancelledCommit: CommandResponse;
  before: Result;
  committed: Result;
  matchingLayer: string;
  matchingFrame: string;
  validation: Result;
  png: Result;
  undone: Result;
  redone: Result;
  pngAfterRedo: Result;
  saved: Result;
};

// Consumer only sees the internal v1 interface: no controller/worker, DOM or DB access.
export async function commandJourney(
  api: InternalCommandApi,
  projectId: string
): Promise<JourneyResult> {
  let seq = 0;
  function request(
    command: string,
    args: Result,
    version = 1
  ): Promise<CommandResponse> {
    return api.execute({
      version,
      requestId: "fixture-" + ++seq,
      command,
      args
    });
  }
  async function execute(command: string, args: Result = {}): Promise<Result> {
    const result = await request(command, args);
    if (!result.ok) {
      throw new Error(command + ": " + result.error.code);
    }
    return result.result;
  }
  const available = (await execute("capabilities")).commands;
  const unsupported = await request("getDocument", {}, 2);
  const previous = await execute("getDocument");
  const initial = await execute("createAsset", {
    name: "Fixture tile v1",
    width: fixture.width,
    height: fixture.height,
    replaceDocument: cursor(previous)
  });
  const base = cursor(initial),
    layerId = firstId(initial.layers),
    frameId = firstId(initial.frames);
  async function begin(): Promise<Cursor & { batchId: string }> {
    return {
      ...base,
      batchId: str((await execute("beginBatch", base)).batchId)
    };
  }
  const bad = await begin();
  await execute("setPixel", {
    ...bad,
    layerId,
    frameId,
    x: 0,
    y: 0,
    rgba: fixture.highlight
  });
  const rejected = await request("setPixel", {
    ...bad,
    layerId,
    frameId: "invalid-frame-identifier",
    x: 0,
    y: 1,
    rgba: fixture.highlight
  });
  const rejectedCommit = await request("commitBatch", bad);
  const cancelled = await begin();
  await execute("setPixel", {
    ...cancelled,
    layerId,
    frameId,
    x: 1,
    y: 0,
    rgba: fixture.highlight
  });
  const cancel = await execute("cancelBatch", cancelled);
  const cancelledCommit = await request("commitBatch", cancelled);
  const batch = await begin();
  const matchingLayer = str(
    (await execute("createLayer", { ...batch, name: "Detail" })).layerId
  );
  const matchingFrame = str((await execute("createFrame", batch)).frameId);
  await execute("setPalette", { ...batch, palette: [fixture.base] });
  await execute("generateTexture", {
    ...batch,
    layerId,
    frameId,
    mode: "replace",
    x: 0,
    y: 0,
    recipe: {
      format: "orvalis-procedural",
      schemaVersion: 1,
      algorithm: "orvalis-texture",
      algorithmVersion: 1,
      material: "stone",
      size: 16,
      seed: 11,
      palette: [],
      alpha: "opaque",
      intensity: 60,
      distribution: 30,
      featureSize: 4,
      geometry: "material",
      coverage: 100
    }
  });
  await execute("fillRectangle", {
    ...batch,
    layerId: matchingLayer,
    frameId,
    rect: fixture.rect,
    rgba: fixture.highlight
  });
  await execute("setPixel", {
    ...batch,
    layerId: matchingLayer,
    frameId: matchingFrame,
    x: 15,
    y: 15,
    rgba: fixture.marker
  });
  const before = await execute("getDocument");
  const committed = await execute("commitBatch", batch);
  const confirmed = { ...base, expectedRevision: revision(committed.revision) };
  const validation = await execute("validateAsset", confirmed);
  const png = await execute("exportPNG", { ...confirmed, frameId });
  const undone = await execute("undo", confirmed);
  const redone = await execute("redo", cursor(undone));
  const pngAfterRedo = await execute("exportPNG", {
    ...cursor(redone),
    frameId: firstId(redone.frames)
  });
  const saved = await execute("saveAsset", {
    ...cursor(redone),
    projectId,
    destination: {
      mode: "new",
      name: "Fixture tile v1",
      category: "integration"
    }
  });
  return {
    unsupported,
    available,
    rejected,
    rejectedCommit,
    cancel,
    cancelledCommit,
    before,
    committed,
    matchingLayer,
    matchingFrame,
    validation,
    png,
    undone,
    redone,
    pngAfterRedo,
    saved
  };
}
