import { assert, describe, expect, it } from "vitest";
import { generateTexture } from "@/studio/procedural/Engine";
import { normalMapV1, type NormalMap } from "@/studio/procedural/NormalMap";
import { defaultRecipe, rgbaDigest } from "@/studio/procedural/Recipe";

const fixtures = [
  ["sand", "9be688b1bd41b23a069cdaa06fe67602aa345e145a9ee8ae50f5d8fbe8a57d38"],
  ["stone", "9e1ec65810c19ff14727bdddb81cfd0c0ec9c600c5530ba5bc65c4493931d241"]
] as const;

function normalPixels(result: { normalMap?: NormalMap }): Uint8Array {
  assert(result.normalMap, "Expected generated normal map");
  return result.normalMap.rgb;
}

describe("Normal map v1", () => {
  it.each(
    fixtures
  )("keeps %s RGBA unchanged and produces fixed linear RGB", async (material, hash) => {
    const recipe = { ...defaultRecipe(material), seed: 123456789 };
    const color = generateTexture(recipe);
    const paired = generateTexture(recipe, 50);
    expect(color.normalMap).toBeUndefined();
    expect(paired.rgba).toEqual(color.rgba);
    expect(paired.normalMap?.version).toBe(1);
    const rgb = normalPixels(paired);
    expect(rgb.length).toBe(16 * 16 * 3);
    expect(await rgbaDigest(rgb)).toBe(hash);
    expect(generateTexture(recipe, 50).normalMap?.rgb).toEqual(rgb);
    expect(
      generateTexture({ ...recipe, palette: ["#ff000080"] }, 50).normalMap?.rgb
    ).toEqual(rgb);
    expect(
      generateTexture({ ...recipe, seed: 1 }, 50).normalMap?.rgb
    ).not.toEqual(rgb);
    const flat = normalPixels(generateTexture(recipe, 0));
    expect(
      Array.from(flat).every((v, i) => v === (i % 3 === 2 ? 255 : 128))
    ).toBe(true);
  });
  it("makes stronger relief for stone than sand on the reference seed", () => {
    const relief = (rgb: Uint8Array) =>
      rgb.reduce(
        (sum, value, i) => sum + (i % 3 === 2 ? 0 : Math.abs(value - 128)),
        0
      );
    const recipe = { ...defaultRecipe("sand"), seed: 123456789 };
    const sand = normalPixels(generateTexture(recipe, 50));
    const stone = normalPixels(
      generateTexture({ ...recipe, material: "stone" }, 50)
    );
    expect(relief(stone)).toBeGreaterThan(relief(sand));
    expect(relief(normalPixels(generateTexture(recipe, 25)))).toBeLessThan(
      relief(sand)
    );
  });
  it("encodes a ramp rising right and down as negative X and positive Y, with wrap on both axes", () => {
    const heights = Uint8Array.from(
      { length: 16 },
      (_, i) => 20 * (i % 4) + 50 * Math.floor(i / 4)
    );
    const { rgb } = normalMapV1(4, heights, new Uint8Array(64).fill(255), 100);
    const middle = rgb.slice(15, 18);
    expect(middle[0]).toBeLessThan(128);
    expect(middle[1]).toBeGreaterThan(128);
    expect(middle[1] - 128).toBeGreaterThan(128 - middle[0]);
    const corner = rgb.slice(0, 3);
    expect(corner[0]).toBeGreaterThan(128);
    expect(corner[1]).toBeLessThan(128);
  });
  it("matches a 2×2 repeated tile including all internal joins", () => {
    const size = 4;
    const heights = Uint8Array.of(
      10,
      128,
      10,
      33,
      50,
      5,
      30,
      70,
      5,
      44,
      22,
      99,
      10,
      205,
      3,
      55
    );
    const tile = normalMapV1(
      size,
      heights,
      new Uint8Array(64).fill(255),
      90
    ).rgb;
    const wide = size * 2;
    const repeatIndex = (i: number) =>
      (Math.floor(i / wide) % size) * size + (i % size);
    const repeated = Uint8Array.from(
      { length: wide * wide },
      (_, i) => heights[repeatIndex(i)]
    );
    const { rgb } = normalMapV1(
      wide,
      repeated,
      new Uint8Array(256).fill(255),
      90
    );
    for (let i = 0; i < wide * wide; i++) {
      expect(rgb.slice(i * 3, i * 3 + 3)).toEqual(
        tile.slice(repeatIndex(i) * 3, repeatIndex(i) * 3 + 3)
      );
    }
  });
  it("uses a flat normal in holes and never samples their hidden heights", () => {
    const rgba = new Uint8Array(64).fill(255);
    rgba[3] = 0;
    const heights = new Uint8Array(16).fill(44);
    const a = normalMapV1(4, heights, rgba, 100).rgb;
    heights[0] = 255;
    const b = normalMapV1(4, heights, rgba, 100).rgb;
    expect(a).toEqual(b);
    expect(Array.from(b).every((v, i) => v === (i % 3 === 2 ? 255 : 128))).toBe(
      true
    );
  });
  it("rejects unsupported materials and invalid intensity without changing recipes", () => {
    expect(() => generateTexture(defaultRecipe("wood"), 50)).toThrow("invalid");
    for (const strength of [NaN, -1, 101, 1.5]) {
      expect(() => generateTexture(defaultRecipe(), strength)).toThrow(
        "invalid"
      );
    }
  });
});
