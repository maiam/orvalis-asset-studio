import type { Piskel } from "@/model/Piskel";
// Native-size export avoids canvas premultiplication/quantization of partial alpha.
// PNG RGB8/RGBA8, filter 0, zlib stored blocks. Decodable by ordinary PNG readers.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c >>> 0;
});
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length + 12),
    view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) {
    out[4 + i] = type.charCodeAt(i);
  }
  out.set(data, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < out.length - 4; i++) {
    crc = crcTable[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  }
  view.setUint32(out.length - 4, (crc ^ 0xffffffff) >>> 0);
  return out;
}
export function encodePng(
  width: number,
  height: number,
  pixels: Uint8Array,
  mode: "rgba" | "rgb" = "rgba"
): Blob {
  const stride = mode === "rgba" ? 4 : 3;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width * height > 64_000_000 ||
    pixels.length !== width * height * stride
  ) {
    throw new Error("Invalid PNG dimensions");
  }
  const raw = new Uint8Array(height * (width * stride + 1));
  for (let y = 0; y < height; y++) {
    raw.set(
      pixels.subarray(y * width * stride, (y + 1) * width * stride),
      y * (width * stride + 1) + 1
    );
  }
  const deflate = new Uint8Array(
    2 + raw.length + Math.ceil(raw.length / 65535) * 5 + 4
  );
  deflate.set([0x78, 0x01]);
  let position = 2,
    a = 1,
    b = 0;
  for (let offset = 0; offset < raw.length; offset += 65535) {
    const block = raw.subarray(offset, offset + 65535),
      length = block.length;
    deflate[position++] = offset + length === raw.length ? 1 : 0;
    deflate[position++] = length & 255;
    deflate[position++] = length >>> 8;
    deflate[position++] = ~length & 255;
    deflate[position++] = (~length >>> 8) & 255;
    deflate.set(block, position);
    position += length;
    for (const byte of block) {
      a = (a + byte) % 65521;
      b = (b + a) % 65521;
    }
  }
  new DataView(deflate.buffer).setUint32(position, ((b << 16) | a) >>> 0);
  const header = new Uint8Array(13),
    view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8;
  header[9] = mode === "rgba" ? 6 : 2;
  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", header).buffer as ArrayBuffer,
      chunk("IDAT", deflate).buffer as ArrayBuffer,
      chunk("IEND", new Uint8Array()).buffer as ArrayBuffer
    ],
    { type: "image/png" }
  );
}
export function nativeFrame(piskel: Piskel, index: number): Uint8Array {
  const out = new Uint8Array(piskel.getWidth() * piskel.getHeight() * 4);
  for (let i = 0; i < out.length / 4; i++) {
    let r = 0,
      g = 0,
      b = 0,
      a = 0;
    for (const layer of piskel.getLayers()) {
      const pixel = layer.getFrameAt(index).pixels[i],
        alpha = ((pixel >>> 24) / 255) * layer.getOpacity();
      if (!alpha) {
        continue;
      }
      // Source-over in straight RGBA; defer rounding until the final sample.
      const next = alpha + a * (1 - alpha);
      r = ((pixel & 255) * alpha + r * a * (1 - alpha)) / next;
      g = (((pixel >>> 8) & 255) * alpha + g * a * (1 - alpha)) / next;
      b = (((pixel >>> 16) & 255) * alpha + b * a * (1 - alpha)) / next;
      a = next;
    }
    out.set(
      [Math.round(r), Math.round(g), Math.round(b), Math.round(a * 255)],
      i * 4
    );
  }
  return out;
}
export function exportNativePng(
  piskel: Piskel,
  columns: number,
  selected?: number
): Blob {
  const count =
    selected === undefined ? piskel.getLayers()[0].getFrames().length : 1;
  const width = piskel.getWidth(),
    height = piskel.getHeight(),
    rows = Math.ceil(count / columns);
  if (width * columns * height * rows > 64_000_000) {
    throw new Error("PNG export too large");
  }
  const rgba = new Uint8Array(width * columns * height * rows * 4);
  for (let frame = 0; frame < count; frame++) {
    const pixels = nativeFrame(
      piskel,
      selected === undefined ? frame : selected
    );
    for (let y = 0; y < height; y++) {
      const offset =
        ((Math.floor(frame / columns) * height + y) * width * columns +
          (frame % columns) * width) *
        4;
      rgba.set(pixels.subarray(y * width * 4, (y + 1) * width * 4), offset);
    }
  }
  return encodePng(width * columns, height * rows, rgba);
}
