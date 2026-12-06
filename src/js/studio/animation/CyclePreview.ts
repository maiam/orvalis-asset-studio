import type { Piskel } from "@/model/Piskel";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import { nativeFrame } from "@/studio/precision/NativePng";
import {
  type AnimationCycles,
  type CycleLayout,
  type CycleSample,
  readAnimationCycles,
  sampleAnimationCycle
} from "./Cycles";

export type NativeCyclePreview = Readonly<{
  layout: CycleLayout;
  data: AnimationCycles;
  sample(
    cycleId: string,
    elapsedMs: number
  ): CycleSample & { rgba: Uint8Array };
}>;

function copy(piskel: Piskel): Piskel {
  let result: Piskel | undefined;
  NativeHistory.deserialize(NativeHistory.serialize(piskel), (clone) => {
    result = clone;
  });
  if (!result) {
    throw new Error("Animation snapshot unavailable");
  }
  return result;
}

// Preview is tied to a captured timeline; later edits cannot select the wrong
// frame or overwrite the original. A host may request a new capture explicitly.
export function captureCyclePreview(
  document: Piskel,
  input: unknown
): NativeCyclePreview {
  const layout = Object.freeze({
    width: document.getWidth(),
    height: document.getHeight(),
    frameCount: document.getFrameCount()
  });
  const layers = document.getLayers();
  if (
    !layers.length ||
    layers.length > 256 ||
    layers.some((layer) => layer.getFrames().length !== layout.frameCount) ||
    layout.width * layout.height * layout.frameCount * layers.length > 1_000_000
  ) {
    throw new Error("Animation snapshot exceeds preview limits");
  }
  const data = readAnimationCycles(input, layout);
  if (!data) {
    throw new Error("Animation cycles unavailable");
  }
  const snapshot = copy(document);
  return Object.freeze({
    layout,
    data,
    sample(cycleId: string, elapsedMs: number) {
      const cycle = data.cycles.find((cycle) => cycle.id === cycleId);
      if (!cycle) {
        throw new Error("Unknown animation cycle");
      }
      const sample = sampleAnimationCycle(cycle, elapsedMs);
      return { ...sample, rgba: nativeFrame(snapshot, sample.frame) };
    }
  });
}
