import type {
  InternalCommandApi,
  CommandResponse
} from "@/studio/commands/CommandApi";

export type QuickStartResult = {
  capabilities: CommandResponse;
  unsupported: CommandResponse;
  paint: CommandResponse;
};

// Run only in a disposable editor: this explicitly replaces its document.
export async function commandQuickStart(
  api: InternalCommandApi
): Promise<QuickStartResult> {
  const capabilities = await api.execute({
    version: 2,
    requestId: "cap",
    command: "capabilities",
    args: {}
  });
  const unsupported = await api.execute({
    version: 2,
    requestId: "unsupported",
    command: "getDocument",
    args: {}
  });
  if (
    !capabilities.ok ||
    !Array.isArray(capabilities.result.versions) ||
    !capabilities.result.versions.includes(1)
  ) {
    throw new Error("This editor has no compatible command protocol");
  }
  const old = await api.execute({
    version: 1,
    requestId: "current",
    command: "getDocument",
    args: {}
  });
  if (!old.ok) {
    throw new Error(old.error.code);
  }
  const draft = await api.execute({
    version: 1,
    requestId: "draft",
    command: "createAsset",
    args: {
      name: "Exemplo",
      width: 16,
      height: 16,
      replaceDocument: {
        documentId: old.result.documentId,
        expectedRevision: old.result.revision
      }
    }
  });
  if (!draft.ok) {
    throw new Error(draft.error.code);
  }
  const layers = draft.result.layers;
  const frames = draft.result.frames;
  const layer: unknown = Array.isArray(layers) ? layers[0] : null;
  const frame: unknown = Array.isArray(frames) ? frames[0] : null;
  if (
    typeof layer !== "object" ||
    !layer ||
    !("id" in layer) ||
    typeof frame !== "object" ||
    !frame ||
    !("id" in frame)
  ) {
    throw new Error("Missing layer or frame handle");
  }
  const paint = await api.execute({
    version: 1,
    requestId: "paint",
    command: "setPixel",
    args: {
      documentId: draft.result.documentId,
      expectedRevision: draft.result.revision,
      layerId: layer.id,
      frameId: frame.id,
      x: 3,
      y: 5,
      rgba: [255, 80, 0, 128]
    }
  });
  return { capabilities, unsupported, paint };
}
