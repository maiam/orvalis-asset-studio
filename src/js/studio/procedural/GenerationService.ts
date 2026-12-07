import GeneratorWorker from "./GeneratorWorker?worker&inline";
import { GenerationError, normalizeRecipe, type Recipe } from "./Recipe";
import type { GeneratorResponse } from "./GeneratorWorker";
import {
  NORMAL_MAP_VERSION,
  validateNormalStrength,
  type NormalMap
} from "./NormalMap";
export type Generation = {
  recipe: Recipe;
  rgba: Uint8Array;
  elapsed: number;
  normalMap?: NormalMap;
};
export class GenerationService {
  private sequence = 0;
  private worker: Worker | undefined;
  private reject: ((error: Error) => void) | undefined;
  constructor(private factory: () => Worker = () => new GeneratorWorker()) {}
  cancel(): void {
    this.sequence++;
    this.worker?.terminate();
    this.worker = undefined;
    this.reject?.(new GenerationError("cancelled"));
    this.reject = undefined;
  }
  generate(input: unknown, normalStrength?: number): Promise<Generation> {
    this.cancel();
    const recipe = normalizeRecipe(input),
      id = ++this.sequence;
    if (normalStrength !== undefined) {
      validateNormalStrength(recipe, normalStrength);
    }
    return new Promise((resolve, reject) => {
      const worker = this.factory();
      this.worker = worker;
      this.reject = reject;
      const finish = () => {
        worker.terminate();
        this.worker = undefined;
        this.reject = undefined;
      };
      worker.onmessage = (event: MessageEvent<GeneratorResponse>) => {
        if (
          this.worker !== worker ||
          event.data.id !== id ||
          this.sequence !== id
        ) {
          return;
        }
        const response = event.data;
        if ("error" in response) {
          finish();
          reject(new GenerationError("worker"));
          return;
        }
        const { normalMap } = response;
        const validNormalMap =
          normalStrength === undefined
            ? normalMap === undefined
            : normalMap?.version === NORMAL_MAP_VERSION &&
              normalMap.rgb instanceof ArrayBuffer &&
              normalMap.rgb.byteLength === recipe.size * recipe.size * 3;
        if (
          !validNormalMap ||
          !(response.rgba instanceof ArrayBuffer) ||
          response.rgba.byteLength !== recipe.size * recipe.size * 4
        ) {
          finish();
          reject(new GenerationError("worker"));
          return;
        }
        finish();
        resolve({
          recipe,
          rgba: new Uint8Array(response.rgba),
          elapsed: response.elapsed,
          ...(normalMap
            ? {
                normalMap: {
                  version: NORMAL_MAP_VERSION,
                  rgb: new Uint8Array(normalMap.rgb)
                }
              }
            : {})
        });
      };
      worker.onerror = (event) => {
        event.preventDefault();
        if (this.worker === worker) {
          finish();
          reject(new GenerationError("worker"));
        }
      };
      worker.onmessageerror = () => {
        if (this.worker === worker) {
          finish();
          reject(new GenerationError("worker"));
        }
      };
      try {
        worker.postMessage({ id, recipe, normalStrength });
      } catch {
        finish();
        reject(new GenerationError("worker"));
      }
    });
  }
}
