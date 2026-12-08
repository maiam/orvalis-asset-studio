import {
  normalMapV1,
  validateNormalStrength,
  type NormalMap
} from "./NormalMap";
import { normalizeRecipe, type Recipe } from "./Recipe";
// v1 contract: uint32 LCG, integer coordinate mixing and row-major consumption.
export function randomStream(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state;
  };
}
function noise(seed: number, x: number, y: number, salt: number): number {
  let h =
    (seed ^
      Math.imul(x + 1, 0x9e3779b1) ^
      Math.imul(y + 1, 0x85ebca6b) ^
      salt) >>>
    0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 24) & 255;
}
const mix = (a: number, b: number, weight: number) =>
  Math.floor((a * (100 - weight) + b * weight) / 100);
function field(r: Recipe, x: number, y: number): number {
  const s = r.featureSize,
    cx = Math.floor(x / s),
    cy = Math.floor(y / s);
  const coarse = noise(r.seed, cx, cy, 17);
  const dx = Math.abs(2 * x + 1 - r.size),
    dy = Math.abs(2 * y + 1 - r.size);
  if (r.geometry === "bands") {
    return Math.floor(((x % s) * 255) / Math.max(1, s - 1));
  }
  if (r.geometry === "square-rings") {
    return Math.floor(((Math.max(dx, dy) % (s * 2)) * 255) / (s * 2 - 1));
  }
  if (r.geometry === "diamond") {
    return Math.floor((((dx + dy) % (s * 2)) * 255) / (s * 2 - 1));
  }
  switch (r.material) {
    case "sand":
      return mix(coarse, noise(r.seed, x, y, 31), 70);
    case "stone":
      return mix(
        noise(r.seed, Math.floor(cx / 2), Math.floor(cy / 2), 47),
        coarse,
        30
      );
    case "soil":
      return mix(coarse, noise(r.seed, x >> 1, y >> 1, 61), 45);
    case "grass":
      return mix(noise(r.seed, x, Math.floor(y / (s * 3)), 79), coarse, 25);
    case "wood":
      return mix(
        Math.floor(
          (((x + (noise(r.seed, cx, Math.floor(cy / 3), 97) % s)) % (s * 2)) *
            255) /
            (s * 2 - 1)
        ),
        coarse,
        20
      );
    case "leaves":
      return (x + y) % s === 0
        ? 210
        : mix(coarse, noise(r.seed, x, y, 113), 50);
  }
}
export function generateTexture(
  input: unknown,
  normalStrength?: number
): {
  recipe: Recipe;
  rgba: Uint8Array;
  normalMap?: NormalMap;
} {
  const r = normalizeRecipe(input),
    size = r.size,
    rgba = new Uint8Array(size * size * 4),
    next = randomStream(r.seed);
  if (normalStrength !== undefined) {
    validateNormalStrength(r, normalStrength);
  }
  const heights =
    normalStrength === undefined ? undefined : new Uint8Array(size * size);
  const colors = r.palette
    .filter((c) => c.slice(7) !== "00")
    .map((c) => [1, 3, 5, 7].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const visible = new Uint8Array(size * size);
  visible.fill(1);
  if (r.material === "leaves" && r.coverage < 100) {
    const ranked = Array.from({ length: size * size }, (_, index) => {
      const x = index % size,
        y = Math.floor(index / size),
        dx = Math.abs(2 * x + 1 - size),
        dy = Math.abs(2 * y + 1 - size);
      const distance =
        r.geometry === "square-rings"
          ? Math.max(dx, dy) * size
          : r.geometry === "diamond"
            ? (dx + dy) * size
            : dx * dx + dy * dy;
      return {
        index,
        score:
          distance * 128 +
          noise(
            r.seed,
            Math.floor(x / r.featureSize),
            Math.floor(y / r.featureSize),
            149
          ) *
            r.distribution
      };
    });
    ranked.sort((a, b) => a.score - b.score || a.index - b.index);
    visible.fill(0);
    for (const entry of ranked.slice(
      0,
      Math.floor((size * size * r.coverage) / 100)
    )) {
      visible[entry.index] = 1;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x,
        grain = next() >>> 24;
      const structure = field(r, x, y);
      if (heights) {
        // Share the recipe's material signal, not palette colors or random color grain.
        heights[index] =
          r.material === "sand"
            ? Math.floor((structure * 18) / 100)
            : r.geometry === "material"
              ? mix(structure, noise(r.seed, x, y, 173), 23)
              : structure;
      }
      const value =
        128 +
        Math.floor(
          ((mix(structure, grain, r.distribution) - 128) * r.intensity) / 100
        );
      if (visible[index]) {
        rgba.set(
          colors[
            Math.min(
              colors.length - 1,
              Math.floor((value * colors.length) / 256)
            )
          ],
          index * 4
        );
      }
    }
  }
  if (heights && normalStrength !== undefined) {
    return {
      recipe: r,
      rgba,
      normalMap: normalMapV1(size, heights, rgba, normalStrength)
    };
  }
  return { recipe: r, rgba };
}
