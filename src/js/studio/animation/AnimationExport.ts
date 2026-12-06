import type { Piskel } from "@/model/Piskel";
import { encodePng, nativeFrame } from "@/studio/precision/NativePng";
import {
  type AnimationCycle,
  type CyclePivot,
  readAnimationCycles
} from "./Cycles";
import { cycleLayout } from "./DocumentCycles";

const MAX_SIDE = 4096;
const MAX_PIXELS = 4_194_304;
const MAX_SOURCE_SAMPLES = 16_777_216;

type FrameRect = { x: number; y: number; width: number; height: number };
type AtlasFrame = { sourceFrame: number; rect: FrameRect };
type ManifestCycle = Omit<AnimationCycle, "steps"> & {
  steps: { atlasFrame: number; durationMs: number; pivot: CyclePivot }[];
};

export type AnimationManifest = {
  format: "orvalis-animation";
  version: 1;
  image: { file: "spritesheet.png"; width: number; height: number };
  frames: AtlasFrame[];
  cycles: ManifestCycle[];
};

export function buildAnimationExport(document: Piskel): {
  manifest: AnimationManifest;
  png: Blob;
} {
  const layout = cycleLayout(document);
  const data = readAnimationCycles(document.animationCycles, layout);
  if (!data?.cycles.length) {
    throw new Error("No saved animation cycles");
  }
  const { width, height } = layout;
  const layers = document.getLayers();
  const sourceFrames = new Set<number>();
  for (const cycle of data.cycles) {
    for (const step of cycle.steps) {
      sourceFrames.add(step.frame);
    }
  }
  const order = [...sourceFrames].sort((a, b) => a - b);
  if (order.length * width * height * layers.length > MAX_SOURCE_SAMPLES) {
    throw new Error("Animation source is too large");
  }
  // Unscaled cells; choose the tightest row-major layout, preferring a square on ties.
  let columns = 0;
  let rows = 0;
  let area = Infinity;
  let span = Infinity;
  for (
    let cols = 1;
    cols <= Math.min(order.length, Math.floor(MAX_SIDE / width));
    cols++
  ) {
    const lines = Math.ceil(order.length / cols);
    const w = cols * width;
    const h = lines * height;
    if (h > MAX_SIDE || w * h > MAX_PIXELS) {
      continue;
    }
    if (w * h < area || (w * h === area && Math.max(w, h) < span)) {
      columns = cols;
      rows = lines;
      area = w * h;
      span = Math.max(w, h);
    }
  }
  if (!columns) {
    throw new Error("Animation spritesheet is too large");
  }

  const imageWidth = columns * width;
  const imageHeight = rows * height;
  const rgba = new Uint8Array(imageWidth * imageHeight * 4);
  const indexes = new Map<number, number>();
  const frames = order.map((sourceFrame, i): AtlasFrame => {
    if (
      layers.some(
        (layer) =>
          layer.getFrameAt(sourceFrame)?.pixels.length !== width * height
      )
    ) {
      throw new Error("Animation source frame is incomplete");
    }
    indexes.set(sourceFrame, i);
    const x = (i % columns) * width;
    const y = Math.floor(i / columns) * height;
    const frame = nativeFrame(document, sourceFrame);
    for (let row = 0; row < height; row++) {
      rgba.set(
        frame.subarray(row * width * 4, (row + 1) * width * 4),
        ((y + row) * imageWidth + x) * 4
      );
    }
    return { sourceFrame, rect: { x, y, width, height } };
  });
  const manifest: AnimationManifest = {
    format: "orvalis-animation",
    version: 1,
    image: { file: "spritesheet.png", width: imageWidth, height: imageHeight },
    frames,
    cycles: data.cycles.map((cycle) => ({
      ...cycle,
      steps: cycle.steps.map((step) => {
        const atlasFrame = indexes.get(step.frame);
        if (atlasFrame === undefined) {
          throw new Error("Missing atlas frame");
        }
        return {
          atlasFrame,
          durationMs: step.durationMs,
          pivot: step.pivot ?? cycle.pivot
        };
      })
    }))
  };
  return { manifest, png: encodePng(imageWidth, imageHeight, rgba) };
}

function pngBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result);
      const prefix = "data:image/png;base64,";
      if (data.startsWith(prefix)) {
        resolve(data.slice(prefix.length));
      } else {
        reject(new Error("Invalid PNG content"));
      }
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error("PNG could not be read"));
    reader.onabort = () => reject(new Error("PNG read aborted"));
    reader.readAsDataURL(blob);
  });
}

export async function exportAnimationZip(document: Piskel): Promise<Blob> {
  const { manifest, png } = buildAnimationExport(document);
  const zip = new window.JSZip();
  zip.file(manifest.image.file, await pngBase64(png), { base64: true });
  zip.file("animation.json", JSON.stringify(manifest, null, 2) + "\n");
  return zip.generate({ type: "blob" });
}
