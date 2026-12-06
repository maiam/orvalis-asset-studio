import { t } from "@/studio/I18n";
import { app } from "@/app";
import type { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import type { Piskel } from "@/model/Piskel";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import { activeProject } from "@/studio/precision/ProjectContext";
import {
  parseProfile,
  rgbaHex,
  type ProjectProfile
} from "@/studio/precision/Profile";
import {
  GenerationError,
  MATERIAL_LABELS,
  normalizeRecipe,
  readProceduralRecords,
  rgbaDigest,
  type ProceduralRecord
} from "./Recipe";
import type { Generation } from "./GenerationService";
export function documentToken(controller: PublicPiskelController): string {
  const p = controller.getPiskel();
  return JSON.stringify({
    state: app.historyService?.getCurrentStateId(),
    size: [p.getWidth(), p.getHeight()],
    frame: controller.getCurrentFrameIndex(),
    layer: controller.getCurrentLayerIndex(),
    descriptor: p.getDescriptor(),
    fps: p.getFPS(),
    hidden: p.hiddenFrames,
    recipes: p.proceduralRecipes,
    layers: p.getLayers().map((l) => ({
      name: l.getName(),
      opacity: l.getOpacity(),
      frames: l.getFrames().map((f) => f.getHash())
    })),
    project: activeProject?.id,
    profileVersion: activeProject?.profileVersion
  });
}
export type ApplyTarget = {
  mode: "new-layer" | "replace";
  x: number;
  y: number;
  layer: number;
  frame: number;
};
export function applyToDocument(
  piskel: Piskel,
  generation: Generation,
  target: ApplyTarget,
  record: ProceduralRecord
): { document: Piskel; layer: number } {
  const recipe = normalizeRecipe(generation.recipe),
    size = recipe.size;
  if (
    !["new-layer", "replace"].includes(target.mode) ||
    generation.rgba.length !== size * size * 4 ||
    ![target.x, target.y, target.layer, target.frame].every(Number.isInteger) ||
    target.x < 0 ||
    target.y < 0 ||
    target.x + size > piskel.getWidth() ||
    target.y + size > piskel.getHeight() ||
    target.layer < 0 ||
    target.layer >= piskel.getLayers().length ||
    target.frame < 0 ||
    target.frame >= piskel.getFrameCount()
  ) {
    throw new GenerationError("bounds");
  }
  if (
    piskel.getWidth() *
      piskel.getHeight() *
      piskel.getFrameCount() *
      (piskel.getLayers().length + (target.mode === "new-layer" ? 1 : 0)) >
      64_000_000 ||
    piskel.proceduralRecipes.length >= 128 ||
    (target.mode === "new-layer" && piskel.getLayers().length >= 256)
  ) {
    throw new GenerationError("limit");
  }
  let copy: Piskel | undefined;
  NativeHistory.deserialize(NativeHistory.serialize(piskel), (p) => {
    copy = p;
  });
  if (!copy) {
    throw new GenerationError("invalid");
  }
  const result = copy;
  let layerIndex = target.layer;
  if (target.mode === "new-layer") {
    const frames = Array.from(
      { length: result.getFrameCount() },
      () => new Frame(result.getWidth(), result.getHeight())
    );
    result.addLayer(
      Layer.fromFrames(t(MATERIAL_LABELS[recipe.material]), frames)
    );
    layerIndex = result.getLayers().length - 1;
  }
  const frame = result.getLayerAt(layerIndex).getFrameAt(target.frame),
    pixels = frame.getPixels(),
    bytes = generation.rgba;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      pixels[(y + target.y) * frame.width + x + target.x] =
        (bytes[i] |
          (bytes[i + 1] << 8) |
          (bytes[i + 2] << 16) |
          (bytes[i + 3] << 24)) >>>
        0;
    }
  }
  frame.setPixels(pixels);
  const saved = {
    ...record,
    target: {
      layer: layerIndex,
      frame: target.frame,
      x: target.x,
      y: target.y,
      size
    }
  };
  result.proceduralRecipes = readProceduralRecords([
    ...result.proceduralRecipes,
    saved
  ]);
  return { document: result, layer: layerIndex };
}
export function checkProjectRules(
  generation: Generation,
  piskel: Piskel,
  rules: ProjectProfile | undefined = activeProject?.profile
): void {
  if (!rules) {
    return;
  }
  const profile = parseProfile(rules),
    colors = new Set(profile.palette),
    bytes = generation.rgba;
  if (
    profile.size !== null &&
    (profile.size !== piskel.getWidth() ||
      profile.size !== piskel.getHeight() ||
      profile.size !== generation.recipe.size)
  ) {
    throw new GenerationError("profile");
  }
  for (let i = 0; i < bytes.length; i += 4) {
    const alpha = bytes[i + 3];
    const pixel =
      (bytes[i] |
        (bytes[i + 1] << 8) |
        (bytes[i + 2] << 16) |
        (alpha << 24)) >>>
      0;
    if (
      (profile.alpha === "opaque" && alpha !== 255) ||
      (profile.alpha === "binary" && alpha !== 0 && alpha !== 255) ||
      (alpha && colors.size && !colors.has(rgbaHex(pixel)))
    ) {
      throw new GenerationError("profile");
    }
  }
}
export async function applyGeneration(
  controller: PublicPiskelController,
  generation: Generation,
  target: ApplyTarget,
  token: string,
  isCurrent: () => boolean = () => true
): Promise<void> {
  if (!isCurrent()) {
    throw new GenerationError("cancelled");
  }
  if (documentToken(controller) !== token) {
    throw new GenerationError("stale");
  }
  const hash = await rgbaDigest(generation.rgba);
  if (!isCurrent()) {
    throw new GenerationError("cancelled");
  }
  if (documentToken(controller) !== token) {
    throw new GenerationError("stale");
  }
  checkProjectRules(generation, controller.getPiskel());
  const record: ProceduralRecord = {
    id: crypto.randomUUID(),
    recipe: { ...generation.recipe },
    rgbaHash: hash,
    target: {
      layer: target.layer,
      frame: target.frame,
      x: target.x,
      y: target.y,
      size: generation.recipe.size
    }
  };
  const result = applyToDocument(
    controller.getPiskel(),
    generation,
    target,
    record
  );
  controller.setPiskel(result.document, {
    selection: { layerIndex: result.layer, frameIndex: target.frame }
  });
}
