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

export function demoRig(
  width: number,
  height: number,
  names: readonly [string, string, string, string]
): Rig {
  // The original 32×32 character remains pixel-perfect in a larger canvas.
  // A small or unsupported editor canvas can still preview the standalone demo.
  if (
    width < 32 ||
    height < 32 ||
    width > MAX_RIG_SIDE ||
    height > MAX_RIG_SIDE
  ) {
    width = height = 32;
  }
  const x = Math.floor((width - 32) / 2);
  const y = Math.floor((height - 32) / 2);
  type Swatch = readonly [r: number, g: number, b: number];
  type Shape = [left: number, top: number, w: number, h: number, ink: Swatch];
  const outline = [35, 38, 54] as const;
  const blue = [48, 121, 215] as const;
  const yellow = [255, 206, 78] as const;
  const draw = (...shapes: Shape[]) => {
    const buf = new Uint8Array(width * height * 4);
    for (const [left, top, w, h, ink] of shapes) {
      for (let row = top; row < top + h; row++) {
        for (let col = left; col < left + w; col++) {
          buf.set([...ink, 255], ((y + row) * width + x + col) * 4);
        }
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
    pivotX: x + pivotX,
    pivotY: y + pivotY,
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
        15,
        16,
        draw(
          [10, 12, 11, 12, outline],
          [9, 14, 3, 8, outline],
          [11, 13, 9, 10, [67, 145, 117]],
          [11, 21, 9, 2, [212, 145, 84]],
          [14, 21, 2, 2, [255, 223, 149]],
          [11, 23, 4, 5, outline],
          [16, 23, 4, 5, outline],
          [12, 24, 2, 3, [92, 102, 135]],
          [17, 24, 2, 3, [92, 102, 135]],
          [10, 27, 5, 2, outline],
          [16, 27, 5, 2, outline]
        )
      ),
      part(
        "arm",
        1,
        "body",
        20,
        13,
        draw(
          [19, 13, 4, 2, outline],
          [18, 15, 5, 7, outline],
          [19, 14, 3, 7, blue],
          [21, 15, 1, 5, [100, 181, 246]],
          [19, 20, 3, 1, [40, 73, 140]]
        )
      ),
      part(
        "hand",
        2,
        "arm",
        20,
        21,
        draw(
          [18, 21, 5, 3, outline],
          [19, 24, 3, 1, outline],
          [19, 22, 3, 2, yellow],
          [18, 22, 1, 1, yellow]
        )
      ),
      part(
        "head",
        3,
        "body",
        15,
        12,
        draw(
          [12, 3, 7, 1, outline],
          [10, 4, 11, 7, outline],
          [11, 10, 10, 3, outline],
          [11, 5, 9, 3, [101, 67, 67]],
          [12, 4, 6, 1, [150, 94, 75]],
          [12, 8, 8, 4, [237, 167, 113]],
          [14, 7, 6, 2, [252, 197, 141]],
          [15, 9, 1, 1, outline],
          [18, 9, 1, 1, outline],
          [17, 11, 2, 1, [155, 80, 75]]
        )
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
