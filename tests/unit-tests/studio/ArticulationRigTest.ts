import { describe, expect, it } from "vitest";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import {
  encodeRigPixels,
  rasterRig,
  readRig,
  type RigPart
} from "@/studio/animation/Rig";
import {
  appendRigFrames,
  demoRig,
  rigFromLayers
} from "@/studio/animation/RigDocument";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import { nativeFrame } from "@/studio/precision/NativePng";

function pixel(
  input: Uint8Array,
  width: number,
  x: number,
  y: number
): number[] {
  const i = (y * width + x) * 4;
  return Array.from(input.subarray(i, i + 4));
}
function part(
  id: string,
  parent: string | null,
  x: number,
  y: number,
  color: number[],
  offsetX = 0,
  turn: RigPart["turn"] = 0
): RigPart {
  const rgba = new Uint8Array(6 * 6 * 4);
  rgba.set(color, (y * 6 + x) * 4);
  return {
    id,
    name: id,
    parent,
    rgba: encodeRigPixels(rgba),
    opacity: 1,
    offsetX,
    offsetY: 0,
    turn,
    pivotX: 1,
    pivotY: 1
  };
}
describe("native rig", () => {
  it("follows hierarchy, rotates about an integer pivot and clips outside canvas", () => {
    const parts = [
      part("body", null, 0, 1, [10, 20, 30, 255], 1),
      part("arm", "body", 2, 1, [100, 10, 20, 123], 0, 1),
      part("hand", "arm", 3, 1, [7, 8, 9, 255])
    ];
    const rig = { version: 1 as const, width: 6, height: 6, parts };
    const rest = rasterRig(rig, "rest"),
      posed = rasterRig(rig, "posed");
    expect(pixel(rest, 6, 3, 1)).toEqual([7, 8, 9, 255]);
    expect(pixel(posed, 6, 1, 1)).toEqual([10, 20, 30, 255]);
    expect(pixel(posed, 6, 2, 2)).toEqual([100, 10, 20, 123]);
    expect(pixel(posed, 6, 2, 3)).toEqual([7, 8, 9, 255]);
    expect(pixel(posed, 6, 3, 1)).toEqual([0, 0, 0, 0]);
    parts[0].offsetX = 6;
    expect(rasterRig(rig, "posed").every((value) => value === 0)).toBe(true);
  });
  it("renders an original character whose glove follows the arm around a fixed shoulder", () => {
    const rig = demoRig(16, 16, ["body", "arm", "hand", "head"]);
    expect([rig.width, rig.height]).toEqual([32, 32]);
    expect(rig.parts.map(({ id, parent }) => [id, parent])).toEqual([
      ["body", null],
      ["arm", "body"],
      ["hand", "arm"],
      ["head", "body"]
    ]);
    const rest = rasterRig(rig, "rest");
    rig.parts[1].turn = 3;
    const raised = rasterRig(rig, "posed");
    const glove = [255, 206, 78, 255];
    expect(pixel(rest, 32, 20, 22)).toEqual(glove);
    expect(pixel(raised, 32, 29, 13)).toEqual(glove);
    expect(pixel(raised, 32, 20, 22)).not.toEqual(glove);
    for (const [x, y] of [
      [20, 13],
      [13, 16],
      [15, 8]
    ]) {
      expect(pixel(rest, 32, x, y)[3]).toBe(255);
      expect(pixel(raised, 32, x, y)).toEqual(pixel(rest, 32, x, y));
    }
  });
  it("refuses missing, repeated or cyclic parts and impossible pixel or pivot data", () => {
    const base = demoRig(16, 16, ["body", "arm", "hand", "head"]);
    expect(readRig(undefined)).toBeUndefined();
    for (const mutate of [
      (r: typeof base) => {
        r.parts[0].parent = "hand";
      },
      (r: typeof base) => {
        r.parts[1].parent = "missing";
      },
      (r: typeof base) => {
        r.parts[1].id = r.parts[0].id;
      },
      (r: typeof base) => {
        r.parts[1].pivotX = r.width;
      },
      (r: typeof base) => {
        r.parts[1].rgba = "....";
      },
      (r: typeof base) => {
        r.width = 129;
      }
    ]) {
      const sample = structuredClone(base);
      mutate(sample);
      expect(() => readRig(sample)).toThrow();
    }
  });
  it("captures independent layer pixels and appends two native frames in one document", () => {
    const a = new Frame(16, 16),
      b = new Frame(16, 16);
    a.setPixel(3, 4, 0x7f010203);
    b.setPixel(7, 4, 0xff251809);
    const doc = Piskel.fromLayers(
      [Layer.fromFrames("Base", [a]), Layer.fromFrames("Arm", [b])],
      12,
      { name: "test", description: "" }
    );
    const captured = rigFromLayers(doc, 0);
    expect(pixel(rasterRig(captured, "rest"), 16, 3, 4)).toEqual([
      3, 2, 1, 127
    ]);
    b.setPixel(7, 4, 0);
    expect(pixel(rasterRig(captured, "rest"), 16, 7, 4)).toEqual([
      9, 24, 37, 255
    ]);
    const original = nativeFrame(doc, 0);
    const bad = demoRig(20, 20, ["body", "arm", "hand", "head"]);
    expect(() => appendRigFrames(doc, bad, "Rig")).toThrow();
    expect(doc.getFrameCount()).toBe(1);
    captured.parts[1].offsetX = 1;
    expect(appendRigFrames(doc, captured, "Rig")).toBe(1);
    expect(doc.getFrameCount()).toBe(3);
    expect(nativeFrame(doc, 0)).toEqual(original);
    expect(nativeFrame(doc, 1)).toEqual(rasterRig(captured, "rest"));
    expect(nativeFrame(doc, 2)).toEqual(rasterRig(captured, "posed"));
    NativeHistory.deserialize(NativeHistory.serialize(doc), (restored) => {
      expect(restored.articulationRig).toEqual(captured);
      expect(nativeFrame(restored, 2)).toEqual(nativeFrame(doc, 2));
    });
  });
});
