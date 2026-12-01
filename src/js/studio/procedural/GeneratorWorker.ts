import { generateTexture } from "./Engine";
import { GenerationError } from "./Recipe";
export type GeneratorRequest = { id: number; recipe: unknown };
export type GeneratorResponse =
  | { id: number; rgba: ArrayBuffer; elapsed: number }
  | { id: number; error: string };
self.onmessage = (event: MessageEvent<GeneratorRequest>) => {
  const { id, recipe } = event.data;
  try {
    const start = performance.now(),
      result = generateTexture(recipe),
      elapsed = performance.now() - start;
    self.postMessage(
      { id, rgba: result.rgba.buffer, elapsed },
      { transfer: [result.rgba.buffer] }
    );
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof GenerationError ? error.code : "worker"
    });
  }
};
