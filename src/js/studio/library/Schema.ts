import { readRig } from "@/studio/animation/Rig";
import { readTinyTownSource, type TinyTownSource } from "./TinyTownSource";
import { readAnimationCycles } from "@/studio/animation/Cycles";
import { readPrecisionAudit } from "@/studio/ai/PrecisionAudit";
import { readMapping } from "@/studio/voxel/Mapping";
import { readProceduralRecords } from "@/studio/procedural/Recipe";
import { parseProfile, type ProjectProfile } from "@/studio/precision/Profile";
export type Status = "draft" | "review" | "approved";
export type ProjectKind = "orvalis" | "mundoblocos" | "free";
export type Project = {
  id: string;
  name: string;
  kind: ProjectKind;
  createdAt: number;
  profile?: ProjectProfile;
  profileVersion?: number;
};
export type Asset = {
  id: string;
  projectId: string;
  name: string;
  category: string;
  headRevisionId: string;
  approvedRevisionId: string | null;
  version: number;
  source?: TinyTownSource;
};
export type Snapshot = {
  document: string;
  png: string;
  thumbnail: string;
  width: number;
  height: number;
  frames: number;
  layers: number;
  palette: string[];
  digest: string;
  pixels: string[][];
};
export type Revision = Snapshot & {
  id: string;
  assetId: string;
  parentId: string | null;
  number: number;
  status: Status;
  createdAt: number;
};
export type ProjectBackup = {
  format: "orvalis-project";
  schemaVersion: 1;
  project: Project;
  assets: Asset[];
  revisions: Revision[];
};
export class LibraryError extends Error {
  constructor(
    public code:
      | "invalid"
      | "future"
      | "conflict"
      | "collision"
      | "storage"
      | "missing",
    message: string = code
  ) {
    super(message);
  }
}
export const nameValue = (value: string): string => {
  if (typeof value !== "string" || !value.trim() || value.length > 120) {
    throw new LibraryError("invalid");
  }
  return value.trim();
};
export async function snapshotDigest(
  document: string,
  png: string,
  pixels?: string[][]
): Promise<string> {
  const bytes = new TextEncoder().encode(
    document + "\n" + png + (pixels ? "\n" + JSON.stringify(pixels) : "")
  );
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}
function requireValue(condition: unknown): asserts condition {
  if (!condition) {
    throw new LibraryError("invalid");
  }
}
const record = (v: unknown): Record<string, unknown> => {
  requireValue(v && typeof v === "object" && !Array.isArray(v));
  return v as Record<string, unknown>;
};
const id = (v: unknown): v is string =>
  typeof v === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(v);
const integer = (v: unknown, max: number): v is number =>
  Number.isInteger(v) && Number(v) > 0 && Number(v) <= max;
const pngData = (v: unknown): v is string =>
  typeof v === "string" &&
  v.length < 90_000_000 &&
  /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(v);
export async function validateImage(
  source: string
): Promise<{ width: number; height: number }> {
  requireValue(pngData(source));
  const bytes = Uint8Array.from(atob(source.split(",")[1].slice(0, 44)), (c) =>
    c.charCodeAt(0)
  );
  requireValue(
    bytes.length >= 24 &&
      [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)
  );
  const view = new DataView(bytes.buffer),
    width = view.getUint32(16),
    height = view.getUint32(20);
  requireValue(width > 0 && height > 0 && width * height <= 64_000_000);
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
  } catch {
    throw new LibraryError("invalid");
  }
  requireValue(image.naturalWidth === width && image.naturalHeight === height);
  return { width, height };
}
export async function validateSnapshot(
  value: unknown,
  allowLegacyPixels: boolean = false
): Promise<Snapshot> {
  const v = record(value);
  requireValue(
    typeof v.document === "string" && v.document.length < 100_000_000
  );
  requireValue(pngData(v.png) && pngData(v.thumbnail));
  requireValue(
    integer(v.width, 4096) &&
      integer(v.height, 4096) &&
      integer(v.frames, 4096) &&
      integer(v.layers, 256)
  );
  requireValue(
    Number(v.width) * Number(v.height) * Number(v.frames) * Number(v.layers) <=
      64_000_000
  );
  requireValue(
    Array.isArray(v.palette) &&
      v.palette.length <= 65536 &&
      v.palette.every(
        (c) =>
          typeof c === "string" && /^#[a-fA-F0-9]{6}([a-fA-F0-9]{2})?$/.test(c)
      )
  );
  await validateImage(v.png);
  await validateImage(v.thumbnail);
  const document = record(JSON.parse(v.document));
  requireValue(document.modelVersion === 2 && document.piskel);
  const piskel = record(document.piskel);
  try {
    readMapping(piskel.voxelPreview);
    readRig(piskel.articulationRig);
    readProceduralRecords(piskel.proceduralRecipes);
    readPrecisionAudit(piskel.precisionAudit);
    readAnimationCycles(piskel.animationCycles, {
      width: Number(v.width),
      height: Number(v.height),
      frameCount: Number(v.frames)
    });
  } catch {
    throw new LibraryError("invalid");
  }
  requireValue(
    piskel.width === v.width &&
      piskel.height === v.height &&
      Array.isArray(piskel.layers) &&
      piskel.layers.length === v.layers
  );
  requireValue(
    typeof piskel.fps === "number" && piskel.fps >= 0 && piskel.fps <= 1000
  );
  for (const raw of piskel.layers) {
    requireValue(typeof raw === "string");
    const layer = record(JSON.parse(raw));
    requireValue(
      typeof layer.name === "string" &&
        typeof layer.opacity === "number" &&
        layer.opacity >= 0 &&
        layer.opacity <= 1 &&
        layer.frameCount === v.frames
    );
    const chunks =
      layer.chunks ||
      (layer.base64PNG
        ? [
            {
              base64PNG: layer.base64PNG,
              layout: Array.from({ length: Number(v.frames) }, (_, i) => [i])
            }
          ]
        : null);
    requireValue(
      Array.isArray(chunks) &&
        chunks.length > 0 &&
        chunks.length <= Number(v.frames)
    );
    const seen = new Set<number>();
    for (const rawChunk of chunks) {
      const chunk = record(rawChunk);
      requireValue(
        typeof chunk.base64PNG === "string" &&
          Array.isArray(chunk.layout) &&
          chunk.layout.length > 0
      );
      const size = await validateImage(chunk.base64PNG);
      const layoutRows = Array.isArray(chunk.layout[0])
        ? chunk.layout[0].length
        : 0;
      requireValue(layoutRows > 0);
      let rows = 0;
      for (const column of chunk.layout) {
        requireValue(Array.isArray(column) && column.length === layoutRows);
        rows = Math.max(rows, column.length);
        for (const index of column) {
          requireValue(
            Number.isInteger(index) &&
              index >= 0 &&
              index < Number(v.frames) &&
              !seen.has(index)
          );
          seen.add(index);
        }
      }
      requireValue(
        size.width === chunk.layout.length * Number(v.width) &&
          size.height === rows * Number(v.height)
      );
    }
    requireValue(seen.size === v.frames);
  }
  requireValue(
    !piskel.hiddenFrames ||
      (Array.isArray(piskel.hiddenFrames) &&
        piskel.hiddenFrames.every(
          (i) => Number.isInteger(i) && i >= 0 && i < Number(v.frames)
        ))
  );
  if (allowLegacyPixels && !v.pixels) {
    requireValue(v.digest === (await snapshotDigest(v.document, v.png)));
    v.pixels = await pixelsFromDocument(v.document);
    v.digest = await snapshotDigest(v.document, v.png, v.pixels as string[][]);
  }
  requireValue(Array.isArray(v.pixels) && v.pixels.length === v.layers);
  for (const frames of v.pixels) {
    requireValue(Array.isArray(frames) && frames.length === v.frames);
    for (const bytes of frames) {
      requireValue(
        typeof bytes === "string" &&
          /^[A-Za-z0-9+/]+=*$/.test(bytes) &&
          atob(bytes).length === Number(v.width) * Number(v.height) * 4
      );
    }
  }
  requireValue(
    typeof v.digest === "string" &&
      v.digest ===
        (await snapshotDigest(v.document, v.png, v.pixels as string[][]))
  );
  return structuredClone(v) as Snapshot;
}
export async function parseBackup(input: unknown): Promise<ProjectBackup> {
  // Migrations operate on a copy. Unknown schemas are rejected before touching IDB.
  const v = structuredClone(record(input));
  requireValue(v.format === "orvalis-project");
  if (typeof v.schemaVersion === "number" && v.schemaVersion > 1) {
    throw new LibraryError("future");
  }
  requireValue(v.schemaVersion === 0 || v.schemaVersion === 1);
  const p = record(v.project);
  requireValue(
    id(p.id) &&
      ["orvalis", "mundoblocos", "free"].includes(String(p.kind)) &&
      integer(p.createdAt, Number.MAX_SAFE_INTEGER)
  );
  requireValue(typeof p.name === "string");
  nameValue(p.name);
  if (p.profile !== undefined) {
    try {
      p.profile = parseProfile(p.profile);
    } catch {
      throw new LibraryError("invalid");
    }
    requireValue(integer(p.profileVersion, Number.MAX_SAFE_INTEGER - 1));
  } else {
    requireValue(p.profileVersion === undefined);
  }
  requireValue(
    Array.isArray(v.assets) &&
      v.assets.length <= 1000 &&
      Array.isArray(v.revisions) &&
      v.revisions.length <= 10000
  );
  const assets = v.assets as Asset[],
    revisions = v.revisions as Revision[];
  const allIds = new Set<string>([String(p.id)]);
  for (const a of assets) {
    requireValue(
      id(a.id) &&
        !allIds.has(a.id) &&
        a.projectId === p.id &&
        integer(a.version, Number.MAX_SAFE_INTEGER)
    );
    allIds.add(a.id);
    nameValue(a.name);
    requireValue(typeof a.category === "string" && a.category.length <= 120);
    if (a.source !== undefined) {
      const source = readTinyTownSource(a.source);
      requireValue(source);
      a.source = source;
    }
  }
  for (const r of revisions) {
    requireValue(
      id(r.id) &&
        !allIds.has(r.id) &&
        assets.some((a) => a.id === r.assetId) &&
        integer(r.number, Number.MAX_SAFE_INTEGER) &&
        integer(r.createdAt, Number.MAX_SAFE_INTEGER) &&
        ["draft", "review", "approved"].includes(r.status)
    );
    allIds.add(r.id);
    if (v.schemaVersion === 0) {
      r.thumbnail = r.png;
    }
    Object.assign(r, await validateSnapshot(r, v.schemaVersion === 0));
  }
  for (const a of assets) {
    const own = revisions
      .filter((r) => r.assetId === a.id)
      .sort((x, y) => x.number - y.number);
    requireValue(own.length > 0 && own[own.length - 1].id === a.headRevisionId);
    own.forEach((r, i) =>
      requireValue(
        r.number === i + 1 && r.parentId === (i === 0 ? null : own[i - 1].id)
      )
    );
    requireValue(
      a.approvedRevisionId === null ||
        own.some(
          (r) => r.id === a.approvedRevisionId && r.status === "approved"
        )
    );
  }
  return {
    format: "orvalis-project",
    schemaVersion: 1,
    project: p as Project,
    assets,
    revisions
  };
}

export function encodePixels(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}
export async function pixelsFromDocument(source: string): Promise<string[][]> {
  const data = JSON.parse(source).piskel;
  requireValue(
    data &&
      integer(data.width, 4096) &&
      integer(data.height, 4096) &&
      Array.isArray(data.layers) &&
      integer(data.layers.length, 256)
  );
  const first = JSON.parse(data.layers[0]);
  requireValue(
    integer(first.frameCount, 4096) &&
      data.width * data.height * data.layers.length * first.frameCount <=
        64_000_000
  );
  const layers: string[][] = [];
  for (const raw of data.layers) {
    const layer = JSON.parse(raw),
      frames: string[] = [];
    const chunks = layer.chunks || [
      {
        base64PNG: layer.base64PNG,
        layout: Array.from({ length: layer.frameCount }, (_, i) => [i])
      }
    ];
    for (const chunk of chunks) {
      await validateImage(chunk.base64PNG);
      const image = new Image();
      image.src = chunk.base64PNG;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = data.width;
      canvas.height = data.height;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new LibraryError("invalid");
      }
      for (let x = 0; x < chunk.layout.length; x++) {
        for (let y = 0; y < chunk.layout[x].length; y++) {
          context.clearRect(0, 0, data.width, data.height);
          context.drawImage(
            image,
            x * data.width,
            y * data.height,
            data.width,
            data.height,
            0,
            0,
            data.width,
            data.height
          );
          frames[chunk.layout[x][y]] = encodePixels(
            new Uint8Array(
              context.getImageData(0, 0, data.width, data.height).data.buffer
            )
          );
        }
      }
    }
    layers.push(frames);
  }
  return layers;
}
