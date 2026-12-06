import { readRig } from "@/studio/animation/Rig";
import { readAnimationCycles } from "@/studio/animation/Cycles";
import { cycleLayout } from "@/studio/animation/DocumentCycles";
import { readPrecisionAudit } from "@/studio/ai/PrecisionAudit";
import { readMapping } from "@/studio/voxel/Mapping";
import { readProceduralRecords } from "@/studio/procedural/Recipe";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
// In-memory history only. Files and library backups keep their existing formats.
// Raw bytes avoid the old PNG/canvas round-trip and 16-bit opacity rounding.
export const NativeHistory = {
  serialize(piskel: Piskel): ArrayBuffer {
    const layers = piskel.getLayers();
    const meta = new TextEncoder().encode(
      JSON.stringify({
        width: piskel.getWidth(),
        height: piskel.getHeight(),
        fps: piskel.getFPS(),
        descriptor: piskel.getDescriptor(),
        hiddenFrames: piskel.hiddenFrames,
        savePath: piskel.savePath,
        voxelPreview: piskel.voxelPreview,
        commandPalette: piskel.commandPalette,
        proceduralRecipes: piskel.proceduralRecipes,
        precisionAudit: piskel.precisionAudit,
        animationCycles: piskel.animationCycles,
        articulationRig: piskel.articulationRig,
        layers: layers.map((layer) => ({
          name: layer.getName(),
          opacity: layer.getOpacity(),
          frames: layer.getFrames().length
        }))
      })
    );
    const count =
      layers.reduce((sum, layer) => sum + layer.getFrames().length, 0) *
      piskel.getWidth() *
      piskel.getHeight();
    const buffer = new ArrayBuffer(4 + meta.length + count * 4),
      view = new DataView(buffer);
    view.setUint32(0, meta.length);
    new Uint8Array(buffer).set(meta, 4);
    let offset = 4 + meta.length;
    for (const layer of layers) {
      for (const frame of layer.getFrames()) {
        for (const pixel of frame.pixels) {
          view.setUint32(offset, pixel, true);
          offset += 4;
        }
      }
    }
    return buffer;
  },
  deserialize(buffer: ArrayBuffer, callback: (piskel: Piskel) => void): void {
    const view = new DataView(buffer),
      length = view.getUint32(0);
    const meta = JSON.parse(
      new TextDecoder().decode(new Uint8Array(buffer, 4, length))
    ) as {
      width: number;
      height: number;
      fps: number;
      descriptor: { name: string; description: string };
      hiddenFrames: number[];
      savePath: string | null;
      proceduralRecipes?: unknown;
      precisionAudit?: unknown;
      animationCycles?: unknown;
      articulationRig?: unknown;
      voxelPreview?: unknown;
      commandPalette?: string[];
      layers: { name: string; opacity: number; frames: number }[];
    };
    let offset = 4 + length;
    const layers = meta.layers.map((layer) => {
      const frames = Array.from({ length: layer.frames }, () => {
        const frame = new Frame(meta.width, meta.height),
          pixels = new Uint32Array(meta.width * meta.height);
        for (let i = 0; i < pixels.length; i++) {
          pixels[i] = view.getUint32(offset, true);
          offset += 4;
        }
        frame.setPixels(pixels);
        return frame;
      });
      const result = Layer.fromFrames(layer.name, frames);
      result.setOpacity(layer.opacity);
      return result;
    });
    const piskel = Piskel.fromLayers(
      layers,
      meta.fps,
      new Descriptor(meta.descriptor.name, meta.descriptor.description)
    );
    piskel.hiddenFrames = meta.hiddenFrames;
    piskel.savePath = meta.savePath;
    piskel.voxelPreview = readMapping(meta.voxelPreview);
    piskel.commandPalette = meta.commandPalette;
    piskel.proceduralRecipes = readProceduralRecords(meta.proceduralRecipes);
    piskel.precisionAudit = readPrecisionAudit(meta.precisionAudit);
    piskel.animationCycles = readAnimationCycles(
      meta.animationCycles,
      cycleLayout(piskel)
    );
    piskel.articulationRig = readRig(meta.articulationRig);
    callback(piskel);
  }
};
