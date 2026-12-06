import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import { captureCyclePreview } from "@/studio/animation/CyclePreview";
import {
  readAnimationCycles,
  remapAnimationCycles,
  sampleAnimationCycle
} from "@/studio/animation/Cycles";
import { describe, expect, it } from "vitest";

const layout = { width: 2, height: 2, frameCount: 3 };
const fixture = () => ({
  version: 1,
  cycles: [
    {
      id: "walk-e",
      name: "Caminhar",
      direction: "e",
      repeat: "loop",
      pivot: { x: 1, y: 2 },
      steps: [
        { frame: 2, durationMs: 100 },
        { frame: 0, durationMs: 180, pivot: { x: 0, y: 2 } },
        { frame: 2, durationMs: 30 }
      ]
    },
    {
      id: "sit-s",
      name: "Sentar",
      direction: "s",
      repeat: "once",
      pivot: { x: 1, y: 1 },
      steps: [
        { frame: 1, durationMs: 500 },
        { frame: 0, durationMs: 200 }
      ]
    }
  ]
});

describe("animation cycle timing and frame references", () => {
  it("samples variable holds, pivot overrides and the end of either playback mode", () => {
    const data = readAnimationCycles(fixture(), layout);
    if (!data) {
      throw new Error("fixture missing");
    }
    const [walk, sit] = data.cycles;
    expect(sampleAnimationCycle(walk, 99)).toEqual({
      frame: 2,
      step: 0,
      pivot: { x: 1, y: 2 },
      finished: false
    });
    expect(sampleAnimationCycle(walk, 100)).toMatchObject({
      frame: 0,
      step: 1,
      pivot: { x: 0, y: 2 }
    });
    expect(sampleAnimationCycle(walk, 310)).toMatchObject({
      frame: 2,
      step: 0
    });
    expect(sampleAnimationCycle(sit, 500)).toMatchObject({
      frame: 0,
      finished: false
    });
    expect(sampleAnimationCycle(sit, 700)).toMatchObject({
      frame: 0,
      finished: true
    });
    expect(() => sampleAnimationCycle(walk, -1)).toThrow();
  });

  it("preserves authored order through mapped frame changes", () => {
    const original = readAnimationCycles(fixture(), layout);
    if (!original) {
      throw new Error("fixture missing");
    }
    const remapped = remapAnimationCycles(
      original,
      layout,
      { ...layout, frameCount: 2 },
      [1, null, 0]
    );
    expect(
      remapped.cycles.map((cycle) => cycle.steps.map((step) => step.frame))
    ).toEqual([[0, 1, 0], [1]]);
    expect(original.cycles[0].steps[0].frame).toBe(2);
    expect(() =>
      remapAnimationCycles(original, layout, layout, [0, 0, 2])
    ).toThrow();
    expect(() =>
      remapAnimationCycles(original, layout, layout, [0, 2])
    ).toThrow();
  });

  it("keeps legacy input optional and refuses malformed or ambiguous cycles", () => {
    expect(readAnimationCycles(undefined, layout)).toBeUndefined();
    const model = fixture();
    expect(() =>
      readAnimationCycles({ ...model, version: 2 }, layout)
    ).toThrow();
    expect(() =>
      readAnimationCycles(
        { ...model, cycles: [model.cycles[0], model.cycles[0]] },
        layout
      )
    ).toThrow();
    const badFrame = {
      ...model.cycles[0],
      steps: [{ frame: 3, durationMs: 100 }]
    };
    const badPivot = { ...model.cycles[0], pivot: { x: 3, y: 0 } };
    for (const cycle of [
      badFrame,
      badPivot,
      { ...model.cycles[0], direction: "leftish" }
    ]) {
      expect(() =>
        readAnimationCycles({ version: 1, cycles: [cycle] }, layout)
      ).toThrow();
    }
  });

  it("renders native pixels from the captured, unmodified timeline", () => {
    const frames = Array.from({ length: 3 }, () => new Frame(2, 2));
    frames[0].setPixel(0, 0, "#ff0000");
    frames[2].setPixel(0, 0, "#0000ff");
    const layer = Layer.fromFrames("Core", frames);
    const piskel = Piskel.fromLayers(
      [layer],
      12,
      new Descriptor("Fixture", "")
    );
    const preview = captureCyclePreview(piskel, fixture());
    expect([...preview.sample("walk-e", 0).rgba.slice(0, 4)]).toEqual([
      0, 0, 255, 255
    ]);
    frames[0].setPixel(0, 0, "#00ff00");
    expect([...preview.sample("walk-e", 100).rgba.slice(0, 4)]).toEqual([
      255, 0, 0, 255
    ]);
    expect(piskel.getFrameCount()).toBe(3);
    expect(() => preview.sample("missing", 0)).toThrow();
  });
});
