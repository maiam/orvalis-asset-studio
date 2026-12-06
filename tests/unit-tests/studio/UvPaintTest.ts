import { expect, it } from "vitest";
import { assertInitialized } from "@/utils/core";
import { FACES } from "@/studio/voxel/Mapping";
import { VoxelRenderer } from "@/studio/voxel/Renderer";
import {
  FACE_VIEW,
  TILE,
  grassBlock,
  paintStroke
} from "@/studio/voxel/UvPaint";

it("paints a connected line with exact RGBA without changing input or crossing bounds", () => {
  const pixels = { width: 5, height: 4, rgba: new Uint8Array(80) };
  const ink = [3, 20, 251, 255] as const;
  const next = paintStroke(pixels, [0, 0], [4, 2], ink);
  const opaque = Array.from(next.rgba).filter(
    (_, i) => i % 4 === 3 && next.rgba[i] === 255
  );
  expect(opaque).toHaveLength(5);
  expect([...next.rgba.slice(0, 4)]).toEqual(ink);
  expect([...next.rgba.slice(56, 60)]).toEqual(ink);
  expect(pixels.rgba.every((byte) => byte === 0)).toBe(true);
  expect(paintStroke(next, [0, 0], [4, 2], ink)).toBe(next);
  expect(paintStroke(next, [5, 2], [0, 0], ink)).toBe(next);
  expect(paintStroke(next, [0, 0], [1, -1], ink)).toBe(next);
  expect(paintStroke(next, [0, 0], [1.2, 2], ink)).toBe(next);
});

it.each(
  FACES
)("paints %s in native outside-view orientation, uploading only that face", (face) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const renderer = new VoxelRenderer(canvas);
  try {
    const textures = grassBlock();
    for (const [f, pixels] of textures) {
      renderer.setFace(f, pixels);
    }
    const ink = [23, 97, 245, 255] as const;
    const before = assertInitialized(textures.get(face), "demo face");
    const after = paintStroke(before, [2, 3], [2, 3], ink);
    textures.set(face, after);
    for (const [f, pixels] of textures) {
      renderer.setFace(f, pixels);
    }
    expect(renderer.uploads).toBe(7);
    const sample = new Uint8Array(4);
    const { gl } = renderer;
    for (const f of FACES) {
      renderer.draw(...FACE_VIEW[f], 0.8, false, "#000000", false);
      // Cube occupies 128x128 centered on the 160x160 buffer: 8px/texel.
      gl.readPixels(36, 116, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample);
      const at = (3 * TILE + 2) * 4;
      const rgba = assertInitialized(textures.get(f), "demo face").rgba;
      const expected = f === face ? ink : rgba.slice(at, at + 4);
      expect([...sample]).toEqual([...expected]);
      gl.readPixels(116, 36, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample);
      const untouched = (13 * TILE + 12) * 4;
      expect([...sample]).toEqual([...rgba.slice(untouched, untouched + 4)]);
    }
    expect(before.rgba).not.toEqual(after.rgba);
  } finally {
    renderer.dispose();
  }
});
