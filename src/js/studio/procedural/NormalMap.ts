import { GenerationError, type Recipe } from "./Recipe";

export const NORMAL_MAP_VERSION = 1;
export type NormalMap = { version: typeof NORMAL_MAP_VERSION; rgb: Uint8Array };

export const supportsNormalMap = (material: string): boolean =>
  material === "sand" || material === "stone";

export function validateNormalStrength(recipe: Recipe, strength: number): void {
  if (
    !supportsNormalMap(recipe.material) ||
    !Number.isInteger(strength) ||
    strength < 0 ||
    strength > 100
  ) {
    throw new GenerationError("invalid");
  }
}

// Positive tangent Y points towards the top of the PNG. Use periodic central
// differences, replacing a fully transparent neighbor with the center height.
export function normalMapV1(
  size: number,
  heights: Uint8Array,
  rgba: Uint8Array,
  strength: number
): NormalMap {
  const rgb = new Uint8Array(size * size * 3);
  const sample = (x: number, y: number, center: number) => {
    const i = ((y + size) % size) * size + ((x + size) % size);
    return rgba[i * 4 + 3] ? heights[i] : center;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const offset = i * 3;
      if (!strength || !rgba[i * 4 + 3]) {
        rgb[offset] = rgb[offset + 1] = 128;
        rgb[offset + 2] = 255;
        continue;
      }
      const center = heights[i];
      const nx =
        (sample(x - 1, y, center) - sample(x + 1, y, center)) * strength;
      const ny =
        (sample(x, y + 1, center) - sample(x, y - 1, center)) * strength;
      const nz = 25500;
      const norm = Math.sqrt(nx * nx + ny * ny + nz * nz);
      rgb[offset] = Math.round(127.5 + (127.5 * nx) / norm);
      rgb[offset + 1] = Math.round(127.5 + (127.5 * ny) / norm);
      rgb[offset + 2] = Math.round(127.5 + (127.5 * nz) / norm);
    }
  }
  return { version: NORMAL_MAP_VERSION, rgb };
}
