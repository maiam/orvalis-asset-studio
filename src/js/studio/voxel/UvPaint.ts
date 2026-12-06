import { FACES, type Face } from "./Mapping";
import type { TexturePixels } from "./Texture";

export const TILE = 16;
export type Point = readonly [number, number];
export type Ink = readonly [number, number, number, number];

// Outside view; the selected face is flat, upright and points at the camera.
export const FACE_VIEW: Record<Face, Point> = {
  front: [0, 0],
  back: [Math.PI, 0],
  right: [Math.PI / 2, 0],
  left: [-Math.PI / 2, 0],
  top: [0, Math.PI / 2],
  bottom: [0, -Math.PI / 2]
};

export function grassBlock(): Map<Face, TexturePixels> {
  const faces = new Map<Face, TexturePixels>();
  for (const [index, face] of FACES.entries()) {
    const rgba = new Uint8Array(TILE * TILE * 4);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const noise = ((x * 17 + y * 23 + x * y * 7 + index * 13) % 19) - 9;
        const green =
          face === "top" || (face !== "bottom" && y < 3 + ((x * 3) % 4));
        const rgb = green ? [81, 136, 59] : [132, 88, 57];
        rgba.set([...rgb.map((c) => c + noise), 255], (y * TILE + x) * 4);
      }
    }
    faces.set(face, { width: TILE, height: TILE, rgba });
  }
  return faces;
}

export function paintStroke(
  texture: TexturePixels,
  from: Point,
  to: Point,
  ink: Ink
): TexturePixels {
  const { width, height } = texture;
  const inside = ([x, y]: Point) =>
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    y >= 0 &&
    x < width &&
    y < height;
  if (!inside(from) || !inside(to)) {
    return texture;
  }
  let [x, y] = from;
  const [targetX, targetY] = to;
  const dx = Math.abs(targetX - x),
    dy = -Math.abs(targetY - y);
  const sx = x < targetX ? 1 : -1,
    sy = y < targetY ? 1 : -1;
  let error = dx + dy;
  let rgba = texture.rgba;
  while (true) {
    const offset = (y * width + x) * 4;
    if (ink.some((value, i) => value !== rgba[offset + i])) {
      if (rgba === texture.rgba) {
        rgba = rgba.slice();
      }
      rgba.set(ink, offset);
    }
    if (x === targetX && y === targetY) {
      break;
    }
    const step = 2 * error;
    if (step >= dy) {
      error += dy;
      x += sx;
    }
    if (step <= dx) {
      error += dx;
      y += sy;
    }
  }
  return rgba === texture.rgba ? texture : { width, height, rgba };
}
