import { PRESETS, parseProfile } from "@/studio/precision/Profile";
export const MATERIALS = [
  "sand",
  "stone",
  "soil",
  "grass",
  "wood",
  "leaves"
] as const;
export type Material = (typeof MATERIALS)[number];
export const MATERIAL_LABELS: Record<Material, string> = {
  sand: "Sand",
  stone: "Stone",
  soil: "Soil",
  grass: "Grass",
  wood: "Wood",
  leaves: "Leaves"
};
export const PALETTES: Record<Material, string[]> = {
  sand: ["#aa7944ff", "#c89d60ff", "#dfbd7eff", "#f3d99fff"],
  stone: ["#404753ff", "#606d79ff", "#88969dff", "#bdc6c7ff"],
  soil: ["#422d27ff", "#674334ff", "#906348ff", "#b38459ff"],
  grass: ["#23452cff", "#38623aff", "#5e8c45ff", "#a2b65dff"],
  wood: ["#482e27ff", "#74503aff", "#a1744eff", "#c69b69ff"],
  leaves: ["#1e3e31ff", "#326447ff", "#59914fff", "#93b563ff"]
};
export type Recipe = {
  format: "orvalis-procedural";
  schemaVersion: 1;
  algorithm: "orvalis-texture";
  algorithmVersion: 1;
  material: Material;
  size: (typeof PRESETS)[number];
  seed: number;
  palette: string[];
  alpha: "rgba" | "binary" | "opaque";
  intensity: number;
  distribution: number;
  featureSize: number;
  geometry: "material" | "bands" | "square-rings" | "diamond";
  coverage: number;
};
export class GenerationError extends Error {
  constructor(
    public code:
      | "invalid"
      | "unsupported"
      | "cancelled"
      | "stale"
      | "bounds"
      | "profile"
      | "worker"
      | "limit"
  ) {
    super(code);
  }
}
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max;
export function normalizeRecipe(input: unknown): Recipe {
  const r = input as Recipe;
  if (!r || typeof r !== "object") {
    throw new GenerationError("invalid");
  }
  if (
    r.format !== "orvalis-procedural" ||
    r.schemaVersion !== 1 ||
    r.algorithm !== "orvalis-texture" ||
    r.algorithmVersion !== 1
  ) {
    throw new GenerationError("unsupported");
  }
  const keys = new Set([
    "format",
    "schemaVersion",
    "algorithm",
    "algorithmVersion",
    "material",
    "size",
    "seed",
    "palette",
    "alpha",
    "intensity",
    "distribution",
    "featureSize",
    "geometry",
    "coverage"
  ]);
  if (Object.keys(r).some((key) => !keys.has(key))) {
    throw new GenerationError("invalid");
  }
  if (
    !MATERIALS.includes(r.material) ||
    !PRESETS.includes(r.size) ||
    !integer(r.seed, 0, 0xffffffff) ||
    !integer(r.intensity, 0, 100) ||
    !integer(r.distribution, 0, 100) ||
    !integer(r.featureSize, 1, 32) ||
    !integer(r.coverage, 0, 100) ||
    !["material", "bands", "square-rings", "diamond"].includes(r.geometry) ||
    (r.material !== "leaves" && r.coverage !== 100)
  ) {
    throw new GenerationError("invalid");
  }
  let profile;
  try {
    profile = parseProfile({
      size: r.size,
      alpha: r.alpha,
      palette: r.palette
    });
  } catch {
    throw new GenerationError("invalid");
  }
  const palette = profile.palette.length
    ? profile.palette
    : [...PALETTES[r.material]];
  const alphas = palette.map((c) => parseInt(c.slice(7), 16));
  if (
    !alphas.some((a) => a > 0) ||
    (r.alpha === "opaque" &&
      (alphas.some((a) => a !== 255) || r.coverage !== 100)) ||
    (r.alpha === "binary" && alphas.some((a) => a !== 0 && a !== 255))
  ) {
    throw new GenerationError("profile");
  }
  return {
    format: "orvalis-procedural",
    schemaVersion: 1,
    algorithm: "orvalis-texture",
    algorithmVersion: 1,
    material: r.material,
    size: r.size,
    seed: r.seed,
    palette,
    alpha: r.alpha,
    intensity: r.intensity,
    distribution: r.distribution,
    featureSize: r.featureSize,
    geometry: r.geometry,
    coverage: r.coverage
  };
}
export function defaultRecipe(
  material: Material = "sand",
  size: Recipe["size"] = 16
): Recipe {
  return normalizeRecipe({
    format: "orvalis-procedural",
    schemaVersion: 1,
    algorithm: "orvalis-texture",
    algorithmVersion: 1,
    material,
    size,
    seed: 1,
    palette: [],
    alpha: "rgba",
    intensity: 75,
    distribution: 30,
    featureSize: 4,
    geometry: "material",
    coverage: material === "leaves" ? 75 : 100
  });
}
export type ProceduralRecord = {
  id: string;
  recipe: Record<string, unknown>;
  rgbaHash: string;
  target: { layer: number; frame: number; x: number; y: number; size: number };
};
// Unknown algorithm/schema versions are inert provenance, not executable instructions.
export function readProceduralRecords(input: unknown): ProceduralRecord[] {
  if (input === undefined) {
    return [];
  }
  if (!Array.isArray(input) || input.length > 128) {
    throw new GenerationError("invalid");
  }
  const ids = new Set<string>();
  for (const record of input) {
    const r = record as ProceduralRecord,
      recipe = r?.recipe,
      target = r?.target;
    if (
      !r ||
      typeof r.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,80}$/.test(r.id) ||
      ids.has(r.id) ||
      !recipe ||
      typeof recipe !== "object" ||
      Array.isArray(recipe) ||
      JSON.stringify(recipe).length > 16_384 ||
      recipe.format !== "orvalis-procedural" ||
      !integer(recipe.schemaVersion, 1, 65535) ||
      typeof recipe.algorithm !== "string" ||
      recipe.algorithm.length > 80 ||
      !integer(recipe.algorithmVersion, 1, 65535) ||
      typeof r.rgbaHash !== "string" ||
      !/^[a-f0-9]{64}$/.test(r.rgbaHash) ||
      !target ||
      !integer(target.layer, 0, 255) ||
      !integer(target.frame, 0, 4095) ||
      !integer(target.x, 0, 4095) ||
      !integer(target.y, 0, 4095) ||
      !integer(target.size, 1, 4096)
    ) {
      throw new GenerationError("invalid");
    }
    if (
      recipe.schemaVersion === 1 &&
      recipe.algorithm === "orvalis-texture" &&
      recipe.algorithmVersion === 1
    ) {
      normalizeRecipe(recipe);
    }
    ids.add(r.id);
  }
  return structuredClone(input) as ProceduralRecord[];
}
export async function rgbaDigest(rgba: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new Uint8Array(rgba));
  return Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0")
  ).join("");
}
