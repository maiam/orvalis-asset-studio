import { PiskelController } from "@/controller/piskel/PiskelController";
import { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import { createCommandApi } from "@/studio/commands/CommandApi";
import { captureDocument, decodeDocument } from "@/studio/library/EditorBridge";
import { MergeUtils } from "@/utils/MergeUtils";
import { ResizeUtils } from "@/utils/ResizeUtils";
import { describe, expect, it } from "vitest";

function fixture(): PublicPiskelController {
  const frames = [new Frame(4, 4), new Frame(4, 4), new Frame(4, 4)];
  const piskel = Piskel.fromLayers(
    [Layer.fromFrames("Art", frames)],
    12,
    new Descriptor("Cycle", "")
  );
  const controller = new PublicPiskelController(new PiskelController(piskel));
  controller.setAnimationCycles({
    version: 1,
    cycles: [
      {
        id: "walk-east",
        name: "Walk",
        direction: "e",
        repeat: "loop",
        pivot: { x: 2, y: 4 },
        steps: [
          { frame: 0, durationMs: 120 },
          { frame: 2, durationMs: 160 }
        ]
      }
    ]
  });
  return controller;
}
describe("document animation cycles", () => {
  it("round-trips document metadata and follows original frame identities", async () => {
    const controller = fixture();
    const model = controller.getPiskel();
    const first = model.getLayerAt(0).getFrameAt(0);
    const last = model.getLayerAt(0).getFrameAt(2);
    controller.duplicateFrameAt(0);
    expect(model.animationCycles?.cycles[0].steps.map((s) => s.frame)).toEqual([
      1, 3
    ]);
    expect(model.getLayerAt(0).getFrameAt(1)).toBe(first);
    controller.addFrameAt(2);
    controller.moveFrame(4, 0);
    expect(model.animationCycles?.cycles[0].steps.map((s) => s.frame)).toEqual([
      2, 0
    ]);
    expect(model.getLayerAt(0).getFrameAt(0)).toBe(last);
    controller.removeFrameAt(0);
    expect(model.animationCycles?.cycles[0].steps.map((s) => s.frame)).toEqual([
      1
    ]);
    expect(model.getLayerAt(0).getFrameAt(1)).toBe(first);
    const snapshot = await captureDocument(model);
    const restored = await decodeDocument(snapshot.document, snapshot.pixels);
    expect(restored.animationCycles).toEqual(model.animationCycles);
  });

  it("keeps destination cycles through merge, command append and resize", async () => {
    const controller = fixture();
    const model = controller.getPiskel();
    const api = createCommandApi(controller);
    const result = await api.execute({
      version: 1,
      requestId: "read",
      command: "getDocument",
      args: {}
    });
    if (!result.ok) {
      throw new Error("missing fixture");
    }
    expect(
      await api.execute({
        version: 1,
        requestId: "add",
        command: "createFrame",
        args: {
          documentId: result.result.documentId,
          expectedRevision: result.result.revision
        }
      })
    ).toMatchObject({ ok: true });
    const appended = controller.getPiskel();
    expect(appended.animationCycles).toEqual(model.animationCycles);
    expect(appended.getFrameCount()).toBe(4);
    const source = Piskel.fromLayers(
      [Layer.fromFrames("Imported", [new Frame(4, 4)])],
      12,
      new Descriptor("Fixture", "")
    );
    const merged = MergeUtils.merge(appended, source, {
      origin: "TOP-LEFT",
      resize: "keep",
      insertMode: "add",
      insertIndex: 1
    });
    expect(merged.animationCycles?.cycles[0].steps.map((s) => s.frame)).toEqual(
      [0, 3]
    );
    const resized = ResizeUtils.resizePiskel(merged, {
      width: 8,
      height: 8,
      origin: "TOP-LEFT",
      resizeContent: true
    });
    expect(resized.animationCycles?.cycles[0].pivot).toEqual({ x: 4, y: 8 });
    const cropped = ResizeUtils.resizePiskel(resized, {
      width: 4,
      height: 4,
      origin: "TOP-LEFT",
      resizeContent: false,
      pivotOffset: { x: -2, y: -5 }
    });
    expect(cropped.animationCycles?.cycles[0].pivot).toEqual({ x: 2, y: 3 });
  });
});
