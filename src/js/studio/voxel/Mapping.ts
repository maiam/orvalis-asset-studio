export const FACES = [
  "front",
  "back",
  "right",
  "left",
  "top",
  "bottom"
] as const;
export type Face = (typeof FACES)[number];
export type FaceSource =
  | { kind: "document" }
  | { kind: "revision"; assetId: string; revisionId: string }
  | { kind: "empty" };
export type VoxelMapping = { version: 1; faces: Record<Face, FaceSource> };
export function defaultMapping(): VoxelMapping {
  return {
    version: 1,
    faces: Object.fromEntries(
      FACES.map((f) => [f, { kind: "document" }])
    ) as Record<Face, FaceSource>
  };
}
export function readMapping(value: unknown): VoxelMapping | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid voxel mapping");
  }
  const v = value as Record<string, unknown>;
  if (
    v.version !== 1 ||
    Object.keys(v).sort().join() !== "faces,version" ||
    !v.faces ||
    typeof v.faces !== "object" ||
    Array.isArray(v.faces)
  ) {
    throw new Error("Unsupported voxel mapping");
  }
  const faces = v.faces as Record<string, unknown>;
  if (Object.keys(faces).sort().join() !== [...FACES].sort().join()) {
    throw new Error("Invalid voxel faces");
  }
  const result = defaultMapping();
  for (const face of FACES) {
    const source = faces[face];
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      throw new Error("Invalid voxel source");
    }
    const s = source as Record<string, unknown>;
    if (s.kind === "document" || s.kind === "empty") {
      if (Object.keys(s).length !== 1) {
        throw new Error("Invalid voxel source");
      }
      result.faces[face] = { kind: s.kind };
    } else if (
      s.kind === "revision" &&
      Object.keys(s).length === 3 &&
      [s.assetId, s.revisionId].every(
        (id) => typeof id === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(id)
      )
    ) {
      result.faces[face] = {
        kind: "revision",
        assetId: String(s.assetId),
        revisionId: String(s.revisionId)
      };
    } else {
      throw new Error("Invalid voxel revision");
    }
  }
  return result;
}
// Four corners, viewed from OUTSIDE: texture top-left, top-right, bottom-right, bottom-left.
export const CORNERS: Record<Face, number[][]> = {
  front: [
    [-1, 1, 1],
    [1, 1, 1],
    [1, -1, 1],
    [-1, -1, 1]
  ],
  back: [
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, -1],
    [1, -1, -1]
  ],
  right: [
    [1, 1, 1],
    [1, 1, -1],
    [1, -1, -1],
    [1, -1, 1]
  ],
  left: [
    [-1, 1, -1],
    [-1, 1, 1],
    [-1, -1, 1],
    [-1, -1, -1]
  ],
  top: [
    [-1, 1, -1],
    [1, 1, -1],
    [1, 1, 1],
    [-1, 1, 1]
  ],
  bottom: [
    [-1, -1, 1],
    [1, -1, 1],
    [1, -1, -1],
    [-1, -1, -1]
  ]
};
