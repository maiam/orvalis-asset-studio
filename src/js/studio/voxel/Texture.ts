import type { Piskel } from "@/model/Piskel";
export type TexturePixels = { width: number; height: number; rgba: Uint8Array };
// Straight RGBA integer source-over, no Canvas/GPU readback in document data.
export function documentTexture(piskel: Piskel, frame: number): TexturePixels {
  const width = piskel.getWidth(),
    height = piskel.getHeight();
  if (width > 1024 || height > 1024 || width < 1 || height < 1) {
    throw new Error("Voxel textures support up to 1024 × 1024 pixels");
  }
  const rgba = new Uint8Array(width * height * 4);
  for (const layer of piskel.getLayers()) {
    const source = layer.getFrameAt(frame);
    if (!source) {
      continue;
    }
    const opacity = layer.getOpacity();
    for (let i = 0; i < source.pixels.length; i++) {
      const p = source.pixels[i],
        at = i * 4,
        a = ((p >>> 24) / 255) * opacity,
        b = (rgba[at + 3] / 255) * (1 - a),
        alpha = a + b;
      if (!a) {
        continue;
      }
      for (let c = 0; c < 3; c++) {
        rgba[at + c] = Math.round(
          (((p >>> (c * 8)) & 255) * a + rgba[at + c] * b) / alpha
        );
      }
      rgba[at + 3] = Math.round(alpha * 255);
    }
  }
  return { width, height, rgba };
}
export function equalTexture(
  a: TexturePixels | undefined,
  b: TexturePixels
): boolean {
  return (
    !!a &&
    a.width === b.width &&
    a.height === b.height &&
    a.rgba.length === b.rgba.length &&
    a.rgba.every((n, i) => n === b.rgba[i])
  );
}
