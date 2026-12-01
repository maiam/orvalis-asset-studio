import { mock } from "../testutils/TestUtils";
import { PiskelController } from "@/controller/piskel/PiskelController";
import { describe, expect, it, vi, type Mock } from "vitest";
import {
  MATERIALS,
  defaultRecipe,
  normalizeRecipe,
  readProceduralRecords,
  rgbaDigest
} from "@/studio/procedural/Recipe";
import { generateTexture, randomStream } from "@/studio/procedural/Engine";
import { GenerationService } from "@/studio/procedural/GenerationService";
import type { GeneratorResponse } from "@/studio/procedural/GeneratorWorker";
import { applyToDocument } from "@/studio/procedural/ApplyGeneration";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import vectors from "./fixtures/procedural-v1.json";
const record = (recipe = defaultRecipe()) => ({
  id: "fixture",
  recipe: { ...recipe },
  rgbaHash: "0".repeat(64),
  target: { layer: 0, frame: 0, x: 0, y: 0, size: 16 }
});
const piskel = () =>
  Piskel.fromLayers(
    [Layer.fromFrames("Original", [new Frame(32, 32), new Frame(32, 32)])],
    7,
    { name: "MVP", description: "fixture" }
  );
describe("Procedural v1 integer contract", () => {
  it.each(
    vectors.rng
  )("matches fixed uint32 stream for seed $seed and independent BigInt arithmetic", ({
    seed,
    values
  }) => {
    const next = randomStream(seed);
    expect(values.map(() => next())).toEqual(values);
    let state = BigInt(seed);
    const mathematical = values.map(() => {
      state = (state * 1664525n + 1013904223n) % 4294967296n;
      return Number(state);
    });
    expect(values).toEqual(mathematical);
  });
  it("matches all frozen RGBA vectors in the browser", async () => {
    const forbidden = vi.spyOn(Math, "random").mockImplementation(() => {
      throw new Error("unseeded random");
    });
    try {
      for (const vector of vectors.vectors) {
        const output = generateTexture(vector.recipe);
        expect(await rgbaDigest(output.rgba)).toBe(vector.sha256);
        expect(generateTexture(vector.recipe).rgba).toEqual(output.rgba);
      }
    } finally {
      forbidden.mockRestore();
    }
  });
  it.each(
    MATERIALS
  )("uses exact ordered RGBA palette and respects binary/opaque policy for %s", (material) => {
    const colors = ["#56341233", "#32547680", "#00ff00ff"],
      r = { ...defaultRecipe(material), palette: colors };
    const output = generateTexture(r).rgba;
    const allowed = new Set(colors);
    for (let i = 0; i < output.length; i += 4) {
      if (output[i + 3]) {
        expect(
          allowed.has(
            "#" +
              Array.from(output.slice(i, i + 4), (n) =>
                n.toString(16).padStart(2, "0")
              ).join("")
          )
        ).toBe(true);
      }
    }
    const opaque = generateTexture({
      ...r,
      palette: ["#123456ff"],
      alpha: "opaque",
      coverage: 100
    }).rgba;
    expect(
      Array.from(opaque)
        .filter((_, i) => i % 4 === 3)
        .every((a) => a === 255)
    ).toBe(true);
    const binary = generateTexture({
      ...r,
      palette: ["#123456ff"],
      alpha: "binary"
    }).rgba;
    expect(
      Array.from(binary)
        .filter((_, i) => i % 4 === 3)
        .every((a) => a === 0 || a === 255)
    ).toBe(true);
  });
  it.each([
    0, 1, 50, 75, 100
  ])("keeps exact visible leaf coverage %s", (coverage) => {
    for (const geometry of [
      "material",
      "bands",
      "square-rings",
      "diamond"
    ] as const) {
      const output = generateTexture({
        ...defaultRecipe("leaves", 32),
        coverage,
        geometry
      }).rgba;
      expect(
        Array.from(output).filter((a, i) => i % 4 === 3 && a !== 0).length
      ).toBe(Math.floor((32 * 32 * coverage) / 100));
    }
  });
  it("changes pixels with seed/geometry/scale and leaves intensity zero flat", async () => {
    const r = defaultRecipe("wood", 32),
      base = await rgbaDigest(generateTexture(r).rgba);
    for (const change of [
      { seed: 2 },
      { geometry: "square-rings" },
      { featureSize: 8 },
      { distribution: 100 }
    ]) {
      expect(
        await rgbaDigest(generateTexture({ ...r, ...change }).rgba)
      ).not.toBe(base);
    }
    const flat = generateTexture({ ...r, intensity: 0 }).rgba;
    const expected = Array.from(flat.slice(0, 4));
    for (let i = 0; i < flat.length; i += 4) {
      expect(Array.from(flat.slice(i, i + 4))).toEqual(expected);
    }
  });
  it("rejects invalid or unsupported input without silently rounding or quantizing", () => {
    const r = defaultRecipe();
    for (const change of [
      { seed: -1 },
      { seed: 4294967296 },
      { seed: 1.5 },
      { seed: NaN },
      { size: 17 },
      { intensity: 101 },
      { distribution: -1 },
      { featureSize: 0 },
      { coverage: 50 },
      { extra: true },
      { palette: ["red"] },
      { alpha: "binary", palette: ["#ff000080"] },
      { alpha: "opaque", palette: ["#00000000"] }
    ]) {
      expect(() => generateTexture({ ...r, ...change })).toThrow();
    }
    expect(() => generateTexture({ ...r, algorithmVersion: 2 })).toThrow(
      "unsupported"
    );
    expect(() =>
      generateTexture({ ...defaultRecipe("leaves"), alpha: "opaque" })
    ).toThrow("profile");
    expect(
      normalizeRecipe({ ...r, palette: ["#FF0000", "#ff0000ff"] }).palette
    ).toEqual(["#ff0000ff"]);
  });
});
describe("Procedural application and inert provenance", () => {
  it("clones all layers/frames and replaces only the explicit square", () => {
    const original = piskel();
    original.hiddenFrames = [1];
    original.savePath = "mvp.piskel";
    original.getLayers()[0].setOpacity(0.5);
    original.getLayers()[0].getFrameAt(0).setPixel(0, 0, 0x33123456);
    const generation = { ...generateTexture(defaultRecipe()), elapsed: 0 },
      target = { mode: "replace" as const, x: 8, y: 8, layer: 0, frame: 1 };
    const output = applyToDocument(original, generation, target, record());
    expect(output.document.getLayers().length).toBe(1);
    expect(output.document.getLayers()[0].getFrameAt(0).pixels).toEqual(
      original.getLayers()[0].getFrameAt(0).pixels
    );
    expect(output.document.getLayers()[0].getFrameAt(1).pixels[0]).toBe(0);
    expect(
      output.document.getLayers()[0].getFrameAt(1).pixels[8 * 32 + 8]
    ).not.toBe(0);
    expect(
      original
        .getLayers()[0]
        .getFrameAt(1)
        .pixels.every((p) => p === 0)
    ).toBe(true);
    expect(output.document.hiddenFrames).toEqual([1]);
    expect(output.document.savePath).toBe("mvp.piskel");
    expect(output.document.getLayers()[0].getOpacity()).toBe(0.5);
    expect(output.document.proceduralRecipes[0].target).toEqual({
      layer: 0,
      frame: 1,
      x: 8,
      y: 8,
      size: 16
    });
  });
  it("new layer changes only the chosen frame and bounds failure preserves the source", () => {
    const source = piskel(),
      generation = { ...generateTexture(defaultRecipe()), elapsed: 0 };
    const result = applyToDocument(
      source,
      generation,
      { mode: "new-layer", x: 0, y: 0, layer: 0, frame: 1 },
      record()
    );
    expect(result.layer).toBe(1);
    expect(
      result.document
        .getLayers()[1]
        .getFrameAt(0)
        .pixels.every((p) => p === 0)
    ).toBe(true);
    expect(
      result.document
        .getLayers()[1]
        .getFrameAt(1)
        .pixels.some((p) => p !== 0)
    ).toBe(true);
    expect(() =>
      applyToDocument(
        source,
        generation,
        { mode: "replace", x: 31, y: 0, layer: 0, frame: 0 },
        record()
      )
    ).toThrow("bounds");
    expect(source.proceduralRecipes).toEqual([]);
    expect(source.getLayers().length).toBe(1);
  });
  it("preserves unknown algorithms through native history but refuses regeneration", () => {
    const unknown = {
      ...record(),
      recipe: {
        ...defaultRecipe(),
        algorithmVersion: 42,
        extra: { future: "inert" }
      }
    };
    const source = piskel();
    source.proceduralRecipes = readProceduralRecords([unknown]);
    NativeHistory.deserialize(NativeHistory.serialize(source), (restored) =>
      expect(restored.proceduralRecipes).toEqual([unknown])
    );
    expect(() => generateTexture(unknown.recipe)).toThrow("unsupported");
    expect(
      source
        .getLayers()[0]
        .getFrameAt(0)
        .pixels.every((p) => p === 0)
    ).toBe(true);
    expect(() =>
      readProceduralRecords([{ ...unknown, rgbaHash: "bad" }])
    ).toThrow();
    expect(() =>
      readProceduralRecords([record({ ...defaultRecipe(), seed: -1 })])
    ).toThrow();
  });
});
describe("Generation worker lifecycle", () => {
  function factory() {
    type FakeWorker = {
      onmessage: (event: { data: GeneratorResponse }) => void;
      onerror: (event: ErrorEvent) => void;
      onmessageerror: () => void;
      postMessage: Mock;
      terminate: Mock;
    };
    const workers: FakeWorker[] = [];
    return {
      workers,
      create: () => {
        const w = {
          onmessage: () => undefined,
          onerror: () => undefined,
          onmessageerror: () => undefined,
          postMessage: vi.fn(),
          terminate: vi.fn()
        };
        workers.push(w);
        return mock<Worker>(w);
      }
    };
  }
  it("ignores late messages from superseded jobs and terminates on cancellation", async () => {
    const fake = factory(),
      service = new GenerationService(fake.create);
    const first = service.generate(defaultRecipe()).catch((e) => e.code),
      old = fake.workers[0],
      oldId = old.postMessage.mock.calls[0][0].id;
    const second = service.generate({ ...defaultRecipe(), seed: 2 }),
      current = fake.workers[1],
      id = current.postMessage.mock.calls[0][0].id;
    old.onmessage({
      data: { id: oldId, rgba: new ArrayBuffer(1024), elapsed: 1 }
    });
    expect(await first).toBe("cancelled");
    current.onmessage({
      data: { id, rgba: new ArrayBuffer(1024), elapsed: 2 }
    });
    expect((await second).recipe.seed).toBe(2);
    expect(old.terminate).toHaveBeenCalled();
    expect(current.terminate).toHaveBeenCalled();
    const third = service.generate(defaultRecipe()).catch((e) => e.code);
    service.cancel();
    expect(await third).toBe("cancelled");
    expect(fake.workers[2].terminate).toHaveBeenCalled();
  });
  it("rejects corrupt worker output and worker creation failure", async () => {
    const fake = factory(),
      service = new GenerationService(fake.create),
      promise = service.generate(defaultRecipe()),
      worker = fake.workers[0],
      id = worker.postMessage.mock.calls[0][0].id;
    worker.onmessage({ data: { id, rgba: new ArrayBuffer(4), elapsed: 0 } });
    await expect(promise).rejects.toMatchObject({ code: "worker" });
    expect(worker.terminate).toHaveBeenCalled();
    await expect(
      new GenerationService(() => {
        throw new Error("blocked");
      }).generate(defaultRecipe())
    ).rejects.toThrow("blocked");
  });
  it("runs the real inline worker with the same RGBA as the pure engine", async () => {
    const service = new GenerationService(),
      recipe = { ...defaultRecipe("leaves", 64), seed: 123 };
    const output = await service.generate(recipe);
    expect(output.rgba).toEqual(generateTexture(recipe).rgba);
    service.cancel();
  });
});

describe("Transactional selection", () => {
  it("rejects invalid initial selection before replacing the current document", () => {
    const original = piskel(),
      controller = new PiskelController(original),
      next = piskel();
    expect(() =>
      controller.setPiskel(next, {
        selection: { layerIndex: 9, frameIndex: 0 }
      })
    ).toThrow();
    expect(controller.getPiskel()).toBe(original);
    expect(controller.getCurrentLayerIndex()).toBe(0);
    expect(() =>
      controller.setPiskel(next, {
        selection: { layerIndex: 0, frameIndex: 9 }
      })
    ).toThrow();
    expect(controller.getPiskel()).toBe(original);
  });
});

describe("Applied RGBA bytes", () => {
  it("retains every partial-alpha sample through application and native history", () => {
    const recipe = normalizeRecipe({
      ...defaultRecipe(),
      palette: ["#56341233", "#32547680"]
    });
    const generated = { ...generateTexture(recipe), elapsed: 0 };
    const applied = applyToDocument(
      piskel(),
      generated,
      { mode: "new-layer", x: 0, y: 0, layer: 0, frame: 0 },
      record(recipe)
    );
    const frame = applied.document.getLayers()[1].getFrameAt(0),
      bytes: number[] = [];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const n = frame.pixels[y * 32 + x];
        bytes.push(n & 255, (n >>> 8) & 255, (n >>> 16) & 255, n >>> 24);
      }
    }
    expect(bytes).toEqual(Array.from(generated.rgba));
    NativeHistory.deserialize(
      NativeHistory.serialize(applied.document),
      (restored) =>
        expect(restored.getLayers()[1].getFrameAt(0).pixels).toEqual(
          frame.pixels
        )
    );
  });
});

describe("Material structure", () => {
  it("keeps six distinct spatial patterns even with the same palette and full coverage", async () => {
    const hashes = await Promise.all(
      MATERIALS.map((material) =>
        rgbaDigest(
          generateTexture({
            ...defaultRecipe(material, 32),
            coverage: 100,
            palette: ["#222222ff", "#666666ff", "#aaaaaaff", "#eeeeeeff"]
          }).rgba
        )
      )
    );
    expect(new Set(hashes).size).toBe(6);
  });
});

describe("Application memory budget", () => {
  it("rejects excessive pixel totals before cloning or allocating a new layer", () => {
    const source = piskel();
    vi.spyOn(source, "getWidth").mockReturnValue(4096);
    vi.spyOn(source, "getHeight").mockReturnValue(4096);
    expect(() =>
      applyToDocument(
        source,
        { ...generateTexture(defaultRecipe()), elapsed: 0 },
        { mode: "new-layer", x: 0, y: 0, layer: 0, frame: 0 },
        record()
      )
    ).toThrow("limit");
    expect(source.getLayers().length).toBe(1);
    expect(source.proceduralRecipes).toEqual([]);
  });
});
