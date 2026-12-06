import type { Piskel } from "@/model/Piskel";
import {
  type CycleLayout,
  type CyclePivot,
  readAnimationCycles,
  remapAnimationCycles
} from "./Cycles";

export function cycleLayout(document: Piskel): CycleLayout {
  return {
    width: document.getWidth(),
    height: document.getHeight(),
    frameCount: document.getFrameCount()
  };
}

export function remapInsertedFrame(document: Piskel, index: number): void {
  const data = document.animationCycles;
  if (!data) {
    return;
  }
  const after = cycleLayout(document);
  const before = { ...after, frameCount: after.frameCount - 1 };
  const pos = Math.trunc(index) || 0;
  const insertion =
    pos < 0
      ? Math.max(before.frameCount + pos, 0)
      : Math.min(pos, before.frameCount);
  document.animationCycles = remapAnimationCycles(
    data,
    before,
    after,
    Array.from({ length: before.frameCount }, (_, i) =>
      i >= insertion ? i + 1 : i
    )
  );
}

export function remapDeletedFrame(
  document: Piskel,
  index: number,
  previousCount: number
): void {
  const data = document.animationCycles;
  if (!data || previousCount === document.getFrameCount()) {
    return;
  }
  const after = cycleLayout(document);
  if (after.frameCount === 0) {
    document.animationCycles = undefined;
    return;
  }
  document.animationCycles = remapAnimationCycles(
    data,
    { ...after, frameCount: previousCount },
    after,
    Array.from({ length: previousCount }, (_, i) =>
      i === index ? null : i > index ? i - 1 : i
    )
  );
}

export function remapMovedFrame(
  document: Piskel,
  from: number,
  to: number
): void {
  const data = document.animationCycles;
  if (!data || from === to) {
    return;
  }
  const layout = cycleLayout(document);
  const order = Array.from({ length: layout.frameCount }, (_, i) => i);
  const [moved] = order.splice(from, 1);
  order.splice(to, 0, moved);
  const frameMap = new Array<number>(layout.frameCount);
  order.forEach((old, index) => {
    frameMap[old] = index;
  });
  document.animationCycles = remapAnimationCycles(
    data,
    layout,
    layout,
    frameMap
  );
}

export function resizeCyclePivots(
  source: Piskel,
  target: Piskel,
  transform: (pivot: CyclePivot) => CyclePivot
): void {
  const data = source.animationCycles;
  if (!data) {
    return;
  }
  const layout = cycleLayout(target);
  const map = (pivot: CyclePivot) => {
    const p = transform(pivot);
    return {
      x: Math.max(0, Math.min(layout.width, Math.round(p.x))),
      y: Math.max(0, Math.min(layout.height, Math.round(p.y)))
    };
  };
  target.animationCycles = readAnimationCycles(
    {
      version: 1,
      cycles: data.cycles.map((cycle) => ({
        ...cycle,
        pivot: map(cycle.pivot),
        steps: cycle.steps.map((step) =>
          step.pivot ? { ...step, pivot: map(step.pivot) } : step
        )
      }))
    },
    layout
  );
}
