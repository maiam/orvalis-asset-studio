import { Events } from "@/Events";
import { PiskelController } from "@/controller/piskel/PiskelController";
import { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import { HistoryService } from "@/service/HistoryService";
import { ShortcutService } from "@/service/keyboard/ShortcutService";
import { createCommandApi } from "@/studio/commands/CommandApi";
import { decodeDocument } from "@/studio/library/EditorBridge";
import { LibraryRepository } from "@/studio/library/Repository";
import { nativeFrame } from "@/studio/precision/NativePng";
import { rgbaDigest } from "@/studio/procedural/Recipe";
import { expect, it, vi } from "vitest";
import fixture from "./fixtures/command-tile-v1.json";
import { commandJourney } from "./fixtures/commandJourney";

async function verifyPng(input: unknown): Promise<void> {
  if (typeof input !== "string") {
    throw new Error("Expected native PNG from the command");
  }
  const bytes = Uint8Array.from(atob(input), (c) => c.charCodeAt(0));
  expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const view = new DataView(bytes.buffer);
  expect([view.getUint32(16), view.getUint32(20)]).toEqual([
    fixture.width,
    fixture.height
  ]);
  const compressed = bytes.slice(41, 41 + view.getUint32(33));
  const decoded = new Uint8Array(
    await new Response(
      new Blob([compressed])
        .stream()
        .pipeThrough(new DecompressionStream("deflate"))
    ).arrayBuffer()
  );
  const rgba = new Uint8Array(fixture.width * fixture.height * 4);
  const rowBytes = fixture.width * 4;
  expect(decoded).toHaveLength((rowBytes + 1) * fixture.height);
  for (let y = 0; y < fixture.height; y++) {
    const start = y * (rowBytes + 1);
    expect(decoded[start]).toBe(0);
    rgba.set(decoded.subarray(start + 1, start + 1 + rowBytes), y * rowBytes);
  }
  expect(await rgbaDigest(rgba)).toBe(fixture.compositeRgbaSha256);
}
it("verifies F06 end-to-end through the v1 consumer, native history and isolated IndexedDB", async () => {
  const repo = new LibraryRepository(
    "orvalis-command-journey-" + crypto.randomUUID()
  );
  const controller = new PublicPiskelController(
    new PiskelController(
      Piskel.fromLayers(
        [Layer.fromFrames("Initial", [new Frame(2, 2)])],
        12,
        new Descriptor("Fixture host", "")
      )
    )
  );
  const history = new HistoryService(controller, new ShortcutService());
  const listener = history.onSaveStateEvent.bind(history);
  $.subscribe(Events.PISKEL_SAVE_STATE, listener);
  history.saveState({ type: HistoryService.SNAPSHOT });
  try {
    const project = await repo.createProject("Fixture project", "orvalis");
    const api = createCommandApi(controller, {
      history,
      library: repo,
      canReplaceDocument: () => true
    });
    const events = vi.spyOn($, "publish");
    const result = await commandJourney(api, project.id);
    expect(result.available).toEqual(
      expect.arrayContaining([
        "beginBatch",
        "generateTexture",
        "exportPNG",
        "saveAsset",
        "undo",
        "redo"
      ])
    );
    expect(result.unsupported).toMatchObject({
      ok: false,
      error: { code: "UNSUPPORTED_VERSION" }
    });
    expect(result.rejected).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" }
    });
    expect(result.rejectedCommit).toMatchObject({
      ok: false,
      error: { code: "BATCH_STATE" }
    });
    expect(result.cancel).toEqual({ cancelled: true });
    expect(result.cancelledCommit).toMatchObject({
      ok: false,
      error: { code: "BATCH_STATE" }
    });
    expect(result.before).toMatchObject({
      revision: 0,
      layers: [{ name: "Layer 1" }],
      frames: [{ id: expect.any(String) }]
    });
    expect(result.committed).toEqual({ revision: 1, changed: true });
    expect(result.undone).toMatchObject({
      revision: 2,
      width: 16,
      height: 16,
      layers: [{ name: "Layer 1" }],
      palette: []
    });
    expect(result.redone).toMatchObject({
      revision: 3,
      palette: ["#204060ff"]
    });
    expect(result.validation).toMatchObject({ valid: true, revision: 1 });
    expect(result.png.base64).toBe(result.pngAfterRedo.base64);
    await verifyPng(result.png.base64);
    expect(await rgbaDigest(nativeFrame(controller.getPiskel(), 1))).toBe(
      fixture.secondFrameRgbaSha256
    );
    expect(
      events.mock.calls.filter(([name]) => name === Events.PISKEL_SAVE_STATE)
    ).toHaveLength(2);
    expect(history.currentIndex).toBe(2);
    if (typeof result.saved.assetId !== "string") {
      throw new Error("Expected an IndexedDB asset ID");
    }
    const saved = await repo.load(result.saved.assetId);
    expect(saved.asset.approvedRevisionId).toBeNull();
    expect(saved.revisions).toHaveLength(1);
    const stored = saved.revisions[0];
    expect(stored).toMatchObject({
      id: result.saved.revisionId,
      digest: result.saved.digest,
      status: "draft",
      width: 16,
      height: 16,
      frames: 2,
      layers: 2
    });
    const restored = await decodeDocument(stored.document, stored.pixels);
    expect(await rgbaDigest(nativeFrame(restored, 0))).toBe(
      fixture.compositeRgbaSha256
    );
    expect(await rgbaDigest(nativeFrame(restored, 1))).toBe(
      fixture.secondFrameRgbaSha256
    );

    // These are the same controller operations used by the interactive layer/frame controls.
    controller.setCurrentFrameIndex(1);
    controller.createLayer("Interactive");
    expect(
      controller.getLayers().map((layer) => layer.getFrames().length)
    ).toEqual([2, 2, 2]);
    expect(controller.getCurrentFrameIndex()).toBe(1);
    expect(history.currentIndex).toBe(3);
    expect((await repo.load(saved.asset.id)).revisions[0].digest).toBe(
      stored.digest
    );
  } finally {
    $.unsubscribe(Events.PISKEL_SAVE_STATE, listener);
    await repo.close();
    indexedDB.deleteDatabase(repo.databaseName);
  }
});
