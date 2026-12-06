// A compact, self-contained snapshot; it never resolves against mutable layer indexes.
export type RigPart = {
  id: string;
  name: string;
  parent: string | null;
  pivotX: number;
  pivotY: number;
  offsetX: number;
  offsetY: number;
  turn: 0 | 1 | 2 | 3;
  opacity: number;
  rgba: string;
};
export type Rig = {
  version: 1;
  width: number;
  height: number;
  parts: RigPart[];
};

export const MAX_RIG_SIDE = 128;
export const MAX_RIG_PARTS = 8;
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max;
function invalid(): never {
  throw new Error("Invalid rig");
}
function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return invalid();
  }
  return input as Record<string, unknown>;
}

export function encodeRigPixels(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  return btoa(chunks.join(""));
}

export function readRig(input: unknown): Rig | undefined {
  if (input === undefined) {
    return undefined;
  }
  const { version, width, height, parts } = record(input);
  if (
    version !== 1 ||
    !integer(width, 1, MAX_RIG_SIDE) ||
    !integer(height, 1, MAX_RIG_SIDE) ||
    !Array.isArray(parts) ||
    parts.length < 2 ||
    parts.length > MAX_RIG_PARTS
  ) {
    return invalid();
  }
  const bytes = width * height * 4;
  const encodedLength = Math.ceil(bytes / 3) * 4;
  const ids = new Set<string>();
  const result = Array.from(parts, (entry): RigPart => {
    const {
      id,
      name,
      parent,
      pivotX,
      pivotY,
      offsetX,
      offsetY,
      turn,
      opacity,
      rgba
    } = record(entry);
    if (
      typeof id !== "string" ||
      !/^[a-zA-Z0-9_-]{1,40}$/.test(id) ||
      ids.has(id) ||
      typeof name !== "string" ||
      name.trim().length === 0 ||
      name.length > 80 ||
      (parent !== null && typeof parent !== "string") ||
      !integer(pivotX, 0, width - 1) ||
      !integer(pivotY, 0, height - 1) ||
      !integer(offsetX, -width, width) ||
      !integer(offsetY, -height, height) ||
      !integer(turn, 0, 3) ||
      typeof opacity !== "number" ||
      !Number.isFinite(opacity) ||
      opacity < 0 ||
      opacity > 1 ||
      typeof rgba !== "string" ||
      rgba.length !== encodedLength ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(rgba) ||
      atob(rgba).length !== bytes
    ) {
      return invalid();
    }
    ids.add(id);
    return {
      id,
      name: name.trim(),
      parent,
      pivotX,
      pivotY,
      offsetX,
      offsetY,
      turn: turn as RigPart["turn"],
      opacity,
      rgba
    };
  });
  const byId = new Map(result.map((part) => [part.id, part]));
  for (const part of result) {
    const seen = new Set([part.id]);
    let parent = part.parent;
    while (parent !== null) {
      const ancestor = byId.get(parent);
      if (!ancestor || seen.has(parent)) {
        return invalid();
      }
      seen.add(parent);
      parent = ancestor.parent;
    }
  }
  return { version: 1, width, height, parts: result };
}

export function rasterRig(input: Rig, pose: "rest" | "posed"): Uint8Array {
  const rig = readRig(input);
  if (!rig) {
    return invalid();
  }
  const { width, height, parts } = rig;
  const byId = new Map(parts.map((part) => [part.id, part]));
  const accum = new Float64Array(width * height * 4);
  for (const part of parts) {
    const path = [part];
    let parentId = part.parent;
    while (parentId !== null) {
      const parent = byId.get(parentId);
      if (!parent) {
        return invalid();
      }
      path.push(parent);
      parentId = parent.parent;
    }
    const pixels = atob(part.rgba);
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = (pixels.charCodeAt(i + 3) * part.opacity) / 255;
      if (!alpha) {
        continue;
      }
      let x = (i / 4) % width,
        y = Math.floor(i / (width * 4));
      if (pose === "posed") {
        for (const step of path) {
          const dx = x - step.pivotX,
            dy = y - step.pivotY;
          const rx = [dx, -dy, -dx, dy][step.turn];
          const ry = [dy, dx, -dy, -dx][step.turn];
          x = step.pivotX + rx + step.offsetX;
          y = step.pivotY + ry + step.offsetY;
        }
      }
      if (x < 0 || y < 0 || x >= width || y >= height) {
        continue;
      }
      const target = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        accum[target + channel] =
          pixels.charCodeAt(i + channel) * alpha +
          accum[target + channel] * (1 - alpha);
      }
      accum[target + 3] = alpha + accum[target + 3] * (1 - alpha);
    }
  }
  const rgba = new Uint8Array(accum.length);
  for (let i = 0; i < rgba.length; i += 4) {
    const a = accum[i + 3];
    rgba[i + 3] = Math.round(a * 255);
    if (rgba[i + 3]) {
      for (let channel = 0; channel < 3; channel++) {
        rgba[i + channel] = Math.round(accum[i + channel] / a);
      }
    }
  }
  return rgba;
}
