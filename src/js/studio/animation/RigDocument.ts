import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import type { Piskel } from "@/model/Piskel";
import {
  encodeRigPixels,
  MAX_RIG_PARTS,
  MAX_RIG_SIDE,
  rasterRig,
  readRig,
  type Rig,
  type RigPart
} from "./Rig";

export function rigFromLayers(document: Piskel, index: number): Rig {
  const width = document.getWidth(),
    height = document.getHeight();
  const layers = document.getLayers().filter((layer) => layer.getOpacity() > 0);
  if (
    width > MAX_RIG_SIDE ||
    height > MAX_RIG_SIDE ||
    layers.length < 2 ||
    layers.length > MAX_RIG_PARTS
  ) {
    throw new Error("Unsupported rig capture");
  }
  const parts = layers.map((layer, i): RigPart => {
    const frame = layer.getFrameAt(index);
    if (!frame || frame.pixels.length !== width * height) {
      throw new Error("Invalid rig frame");
    }
    const rgba = new Uint8Array(width * height * 4);
    frame.pixels.forEach((pixel, pos) => {
      rgba[pos * 4] = pixel & 255;
      rgba[pos * 4 + 1] = (pixel >>> 8) & 255;
      rgba[pos * 4 + 2] = (pixel >>> 16) & 255;
      rgba[pos * 4 + 3] = pixel >>> 24;
    });
    return {
      id: `part-${i + 1}`,
      name: layer.getName().trim().slice(0, 80) || `Part ${i + 1}`,
      parent: null,
      pivotX: Math.floor(width / 2),
      pivotY: Math.floor(height / 2),
      offsetX: 0,
      offsetY: 0,
      turn: 0,
      opacity: layer.getOpacity(),
      rgba: encodeRigPixels(rgba)
    };
  });
  return { version: 1, width, height, parts };
}

export function demoRig(width: number, height: number, names: string[]): Rig {
  if (
    width < 12 ||
    height < 12 ||
    width > MAX_RIG_SIDE ||
    height > MAX_RIG_SIDE
  ) {
    throw new Error("Unsupported demo size");
  }
  // A deliberately simple geometric fixture, not official game artwork.
  const cx = Math.floor(width / 2) - 1,
    cy = Math.floor(height / 2) - 2;
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: number[]
  ) => {
    const buf = new Uint8Array(width * height * 4);
    for (let row = y; row < y + h; row++) {
      for (let col = x; col < x + w; col++) {
        buf.set(color, (row * width + col) * 4);
      }
    }
    return encodeRigPixels(buf);
  };
  const part = (
    id: string,
    index: number,
    parent: string | null,
    pivotX: number,
    pivotY: number,
    rgba: string
  ): RigPart => ({
    id,
    name: names[index],
    parent,
    pivotX,
    pivotY,
    rgba,
    offsetX: 0,
    offsetY: 0,
    turn: 0,
    opacity: 1
  });
  return {
    version: 1,
    width,
    height,
    parts: [
      part(
        "body",
        0,
        null,
        cx,
        cy,
        rect(cx - 2, cy, 4, 6, [82, 160, 116, 255])
      ),
      part(
        "arm",
        1,
        "body",
        cx + 2,
        cy,
        rect(cx + 2, cy, 2, 4, [232, 129, 76, 255])
      ),
      part(
        "hand",
        2,
        "arm",
        cx + 2,
        cy + 4,
        rect(cx + 2, cy + 4, 2, 2, [247, 202, 117, 255])
      )
    ]
  };
}

export function appendRigFrames(
  document: Piskel,
  input: unknown,
  name: string
): number {
  const rig = readRig(input);
  const layers = document.getLayers();
  const n = document.getFrameCount();
  const width = document.getWidth(),
    height = document.getHeight();
  if (
    !rig ||
    rig.width !== width ||
    rig.height !== height ||
    layers.length >= 256 ||
    n + 2 > 4096 ||
    (n + 2) * (layers.length + 1) * width * height > 1_000_000 ||
    layers.some((layer) => layer.size() !== n)
  ) {
    throw new Error("Cannot rasterize into this document");
  }
  const blank = () => new Frame(width, height);
  const render = (pose: "rest" | "posed") => {
    const bytes = rasterRig(rig, pose);
    const frame = blank();
    frame.setPixels(
      Uint32Array.from({ length: width * height }, (_, index) => {
        const at = index * 4;
        return (
          (bytes[at] |
            (bytes[at + 1] << 8) |
            (bytes[at + 2] << 16) |
            (bytes[at + 3] << 24)) >>>
          0
        );
      })
    );
    return frame;
  };
  // Prepare all output before editing the document; appended frames never renumber old cycles.
  const next = Layer.fromFrames(name, [
    ...Array.from({ length: n }, blank),
    render("rest"),
    render("posed")
  ]);
  const padding = layers.map(() => [blank(), blank()]);
  for (const [i, layer] of layers.entries()) {
    layer.addFrame(padding[i][0]);
    layer.addFrame(padding[i][1]);
  }
  document.addLayer(next);
  document.articulationRig = rig;
  return n;
}
