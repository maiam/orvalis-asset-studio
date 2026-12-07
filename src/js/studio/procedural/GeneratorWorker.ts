import { generateTexture } from "./Engine";
import { GenerationError } from "./Recipe";
export type GeneratorRequest = {
  id: number;
  recipe: unknown;
  normalStrength?: number;
};
export type GeneratorResponse =
  | {
      id: number;
      rgba: ArrayBuffer;
      elapsed: number;
      normalMap?: { version: number; rgb: ArrayBuffer };
    }
  | { id: number; error: string };
self.onmessage = (event: MessageEvent<GeneratorRequest>) => {
  const { id, recipe, normalStrength } = event.data;
  try {
    const start = performance.now(),
      result = generateTexture(recipe, normalStrength),
      elapsed = performance.now() - start;
    const rgba = result.rgba.buffer;
    if (result.normalMap) {
      const { version, rgb } = result.normalMap;
      self.postMessage(
        { id, rgba, elapsed, normalMap: { version, rgb: rgb.buffer } },
        { transfer: [rgba, rgb.buffer] }
      );
    } else {
      self.postMessage({ id, rgba, elapsed }, { transfer: [rgba] });
    }
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof GenerationError ? error.code : "worker"
    });
  }
};
