import { expect, it, vi } from "vitest";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { buildAnimationExport } from "@/studio/animation/AnimationExport";

const makeDocument = () =>
  Piskel.fromLayers(
    [
      Layer.fromFrames(
        "Character",
        Array.from({ length: 3 }, () => new Frame(2, 3))
      )
    ],
    12,
    { name: "Fixture", description: "" }
  );

it("packs only referenced frames and preserves ordered steps, durations and effective pivots", () => {
  const doc = makeDocument();
  doc.animationCycles = {
    version: 1,
    cycles: [
      {
        id: "walk",
        name: "Andar",
        direction: "e",
        repeat: "loop",
        pivot: { x: 1, y: 3 },
        steps: [
          { frame: 2, durationMs: 90 },
          { frame: 0, durationMs: 120, pivot: { x: 2, y: 0 } },
          { frame: 2, durationMs: 80 }
        ]
      }
    ]
  };
  const original = JSON.stringify(doc.animationCycles);
  const { manifest, png } = buildAnimationExport(doc);
  expect(manifest.image).toEqual({
    file: "spritesheet.png",
    width: 4,
    height: 3
  });
  expect(manifest.frames).toEqual([
    { sourceFrame: 0, rect: { x: 0, y: 0, width: 2, height: 3 } },
    { sourceFrame: 2, rect: { x: 2, y: 0, width: 2, height: 3 } }
  ]);
  expect(manifest.cycles[0]).toEqual({
    id: "walk",
    name: "Andar",
    direction: "e",
    repeat: "loop",
    pivot: { x: 1, y: 3 },
    steps: [
      { atlasFrame: 1, durationMs: 90, pivot: { x: 1, y: 3 } },
      { atlasFrame: 0, durationMs: 120, pivot: { x: 2, y: 0 } },
      { atlasFrame: 1, durationMs: 80, pivot: { x: 1, y: 3 } }
    ]
  });
  expect(png.type).toBe("image/png");
  expect(JSON.stringify(doc.animationCycles)).toBe(original);
});

it("leaves legacy documents alone and rejects oversized exports before raster work", () => {
  const doc = makeDocument();
  expect(() => buildAnimationExport(doc)).toThrow("No saved animation cycles");
  expect(doc.animationCycles).toBeUndefined();
  doc.animationCycles = {
    version: 1,
    cycles: [
      {
        id: "idle",
        name: "Idle",
        direction: "none",
        repeat: "once",
        pivot: { x: 0, y: 0 },
        steps: [{ frame: 0, durationMs: 100 }]
      }
    ]
  };
  vi.spyOn(doc, "getWidth").mockReturnValue(4096);
  vi.spyOn(doc, "getHeight").mockReturnValue(1025);
  expect(() => buildAnimationExport(doc)).toThrow(
    "Animation spritesheet is too large"
  );
});
