import { LayerUtils } from "@/utils/LayerUtils";
import { CanvasUtils } from "@/utils/CanvasUtils";
import { RenderedFrame } from "@/model/frame/RenderedFrame";
import { app } from "@/app";
import { Piskel } from "@/model/Piskel";
import { Layer } from "@/model/Layer";
import { Descriptor } from "@/model/piskel/Descriptor";
import { FrameUtils } from "@/utils/FrameUtils";
import { Serializer } from "@/utils/serialization/Serializer";
import {
  Deserializer,
  type SerializedData
} from "@/utils/serialization/Deserializer";
import {
  LibraryError,
  type Snapshot,
  snapshotDigest,
  encodePixels,
  pixelsFromDocument,
  validateSnapshot
} from "./Schema";

export async function captureDocument(piskel: Piskel): Promise<Snapshot> {
  const serialized = JSON.parse(Serializer.serialize(piskel));
  serialized.piskel.fps = piskel.getFPS();
  const document = JSON.stringify(serialized);
  // Render using existing services; this method also supports imports without replacing editor state.
  const frame = LayerUtils.mergeFrameAt(piskel.getLayers(), 0);
  const canvas =
    frame instanceof RenderedFrame
      ? CanvasUtils.createFromImage(frame.getRenderedFrame())
      : FrameUtils.toImage(frame);
  const png = canvas.toDataURL("image/png");
  const pixels = piskel.getLayers().map((layer) =>
    layer.getFrames().map((f) => {
      const bytes = new Uint8Array(f.pixels.length * 4);
      f.pixels.forEach((pixel, i) => {
        bytes[i * 4] = pixel & 255;
        bytes[i * 4 + 1] = (pixel >>> 8) & 255;
        bytes[i * 4 + 2] = (pixel >>> 16) & 255;
        bytes[i * 4 + 3] = (pixel >>> 24) & 255;
      });
      return encodePixels(bytes);
    })
  );
  const scale = Math.min(1, 96 / canvas.width, 96 / canvas.height);
  const thumbnailCanvas = documentCanvas(
    Math.max(1, Math.round(canvas.width * scale)),
    Math.max(1, Math.round(canvas.height * scale))
  );
  const ctx = thumbnailCanvas.getContext("2d");
  if (!ctx) {
    throw new LibraryError("invalid");
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, 0, 0, thumbnailCanvas.width, thumbnailCanvas.height);
  const colors = new Set<string>();
  for (const layer of piskel.getLayers()) {
    for (const f of layer.getFrames()) {
      for (const pixel of f.pixels) {
        if (colors.size >= 65536) {
          break;
        }
        // Frame integers are little-endian RGBA.
        colors.add(
          "#" +
            [
              pixel & 255,
              (pixel >>> 8) & 255,
              (pixel >>> 16) & 255,
              (pixel >>> 24) & 255
            ]
              .map((v) => v.toString(16).padStart(2, "0"))
              .join("")
        );
      }
    }
  }
  return validateSnapshot({
    document,
    png,
    thumbnail: thumbnailCanvas.toDataURL("image/png"),
    width: piskel.getWidth(),
    height: piskel.getHeight(),
    frames: piskel.getLayers()[0].getFrames().length,
    layers: piskel.getLayers().length,
    palette: [...colors],
    pixels,
    digest: await snapshotDigest(document, png, pixels)
  });
}
function documentCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
export async function decodeDocument(
  source: string,
  exactPixels?: string[][]
): Promise<Piskel> {
  // Validate every embedded PNG and chunk layout before invoking the legacy callback decoder.
  const data = JSON.parse(source),
    p = data.piskel;
  if (
    data.modelVersion !== 2 ||
    !p ||
    !Array.isArray(p.layers) ||
    !p.layers.length
  ) {
    throw new LibraryError("invalid");
  }
  const layer = JSON.parse(p.layers[0]);
  const png = layer.chunks?.[0]?.base64PNG || layer.base64PNG;
  const pixels = exactPixels || (await pixelsFromDocument(source));
  await validateSnapshot({
    document: source,
    png,
    thumbnail: png,
    width: p.width,
    height: p.height,
    frames: layer.frameCount,
    layers: p.layers.length,
    palette: [],
    pixels,
    digest: await snapshotDigest(source, png, pixels)
  });
  const piskel = await new Promise<Piskel>((resolve, reject) =>
    Deserializer.deserialize(data as SerializedData, resolve, reject)
  );
  piskel.getLayers().forEach((layer, l) =>
    layer.getFrames().forEach((frame, f) => {
      const bytes = atob(pixels[l][f]),
        values = new Uint32Array(frame.width * frame.height);
      for (let i = 0; i < values.length; i++) {
        values[i] =
          (bytes.charCodeAt(i * 4) |
            (bytes.charCodeAt(i * 4 + 1) << 8) |
            (bytes.charCodeAt(i * 4 + 2) << 16) |
            (bytes.charCodeAt(i * 4 + 3) << 24)) >>>
          0;
      }
      frame.setPixels(values);
    })
  );
  return piskel;
}
export async function importDocument(file: File): Promise<Piskel> {
  if (file.size > 100_000_000) {
    throw new LibraryError("invalid");
  }
  if (file.name.toLowerCase().endsWith(".piskel")) {
    return decodeDocument(await file.text());
  }
  if (file.type !== "image/png") {
    throw new LibraryError("invalid");
  }
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
  const { validateImage } = await import("./Schema");
  const size = await validateImage(source);
  if (size.width > 4096 || size.height > 4096) {
    throw new LibraryError("invalid");
  }
  const image = new Image();
  image.src = source;
  await image.decode();
  const frame = FrameUtils.createFromImage(image, true);
  return Piskel.fromLayers([Layer.fromFrames("Layer 1", [frame])], 12, {
    name: file.name.replace(/\.[^.]+$/, ""),
    description: ""
  });
}
export async function openDocument(
  snapshot: Snapshot,
  name: string
): Promise<void> {
  await validateSnapshot(snapshot);
  const piskel = await decodeDocument(snapshot.document, snapshot.pixels);
  piskel.setDescriptor(
    new Descriptor(name, piskel.getDescriptor().description)
  );
  app.piskelController?.setPiskel(piskel);
}
