export const CYCLE_DIRECTIONS = [
  "none",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
  "nw"
] as const;
export type CycleDirection = (typeof CYCLE_DIRECTIONS)[number];
export type CycleLayout = Readonly<{
  width: number;
  height: number;
  frameCount: number;
}>;
export type CyclePivot = Readonly<{ x: number; y: number }>;
export type CycleStep = Readonly<{
  frame: number;
  durationMs: number;
  pivot?: CyclePivot;
}>;
export type AnimationCycle = Readonly<{
  id: string;
  name: string;
  direction: CycleDirection;
  repeat: "loop" | "once";
  pivot: CyclePivot;
  steps: readonly CycleStep[];
}>;
export type AnimationCycles = Readonly<{
  version: 1;
  cycles: readonly AnimationCycle[];
}>;
export type CycleSample = Readonly<{
  frame: number;
  step: number;
  pivot: CyclePivot;
  finished: boolean;
}>;
type Fields = Record<string, unknown>;
const maxCycles = 64;
const maxSteps = 1024;
const maxDuration = 600_000;

function invalid(): never {
  throw new Error("Invalid animation cycles");
}
function keys(
  input: unknown,
  required: readonly string[],
  optional: readonly string[] = []
): Fields {
  if (
    input === null ||
    typeof input !== "object" ||
    Object.getPrototypeOf(input) !== Object.prototype
  ) {
    return invalid();
  }
  const value = input as Fields;
  if (
    required.some((key) => !Object.prototype.hasOwnProperty.call(value, key)) ||
    Object.keys(value).some(
      (key) => !required.includes(key) && !optional.includes(key)
    )
  ) {
    return invalid();
  }
  return value;
}
function integer(value: unknown, min: number, max: number): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  ) {
    return invalid();
  }
  return value;
}
function validateLayout(layout: CycleLayout): void {
  integer(layout.width, 1, 4096);
  integer(layout.height, 1, 4096);
  integer(layout.frameCount, 1, 4096);
}
function direction(value: unknown): CycleDirection {
  const match = CYCLE_DIRECTIONS.find((direction) => direction === value);
  return match ?? invalid();
}
function pivot(input: unknown, layout: CycleLayout): CyclePivot {
  const value = keys(input, ["x", "y"]);
  // Foot contacts may sit exactly at the bottom or right edge of a frame.
  return Object.freeze({
    x: integer(value.x, 0, layout.width),
    y: integer(value.y, 0, layout.height)
  });
}

export function readAnimationCycles(
  input: unknown,
  layout: CycleLayout
): AnimationCycles | undefined {
  if (input === undefined) {
    return undefined; // A legacy document has no authored cycles.
  }
  validateLayout(layout);
  const value = keys(input, ["version", "cycles"]);
  if (
    value.version !== 1 ||
    !Array.isArray(value.cycles) ||
    value.cycles.length > maxCycles
  ) {
    return invalid();
  }
  const ids = new Set<string>();
  const groups = new Set<string>();
  const cycles = Array.from(value.cycles, (raw: unknown): AnimationCycle => {
    const cycle = keys(raw, [
      "id",
      "name",
      "direction",
      "repeat",
      "pivot",
      "steps"
    ]);
    const { id, name, repeat } = cycle;
    if (
      typeof id !== "string" ||
      !/^[a-z0-9][a-z0-9-]{0,47}$/.test(id) ||
      typeof name !== "string" ||
      name !== name.trim() ||
      name.length < 1 ||
      name.length > 80 ||
      /[\u0000-\u001f\u007f]/u.test(name) ||
      (repeat !== "loop" && repeat !== "once") ||
      !Array.isArray(cycle.steps) ||
      cycle.steps.length === 0 ||
      cycle.steps.length > maxSteps
    ) {
      return invalid();
    }
    const facing = direction(cycle.direction);
    const group = JSON.stringify([name.normalize("NFC").toLowerCase(), facing]);
    if (ids.has(id) || groups.has(group)) {
      return invalid();
    }
    ids.add(id);
    groups.add(group);
    let duration = 0;
    const steps = Array.from(cycle.steps, (raw: unknown): CycleStep => {
      const step = keys(raw, ["frame", "durationMs"], ["pivot"]);
      const durationMs = integer(step.durationMs, 1, 60_000);
      duration += durationMs;
      if (duration > maxDuration) {
        return invalid();
      }
      return Object.freeze({
        frame: integer(step.frame, 0, layout.frameCount - 1),
        durationMs,
        ...(Object.prototype.hasOwnProperty.call(step, "pivot")
          ? { pivot: pivot(step.pivot, layout) }
          : {})
      });
    });
    return Object.freeze({
      id,
      name,
      direction: facing,
      repeat,
      pivot: pivot(cycle.pivot, layout),
      steps: Object.freeze(steps)
    });
  });
  return Object.freeze({ version: 1, cycles: Object.freeze(cycles) });
}

// Ordered choices are authored separately from the timeline's global FPS or
// hidden frame list. Integer milliseconds and half-open intervals are explicit.
export function sampleAnimationCycle(
  cycle: AnimationCycle,
  elapsedMs: number
): CycleSample {
  integer(elapsedMs, 0, Number.MAX_SAFE_INTEGER);
  const total = cycle.steps.reduce((sum, step) => sum + step.durationMs, 0);
  if (!total) {
    return invalid();
  }
  const finished = cycle.repeat === "once" && elapsedMs >= total;
  let remaining =
    cycle.repeat === "loop"
      ? elapsedMs % total
      : Math.min(elapsedMs, total - 1);
  for (const [index, step] of cycle.steps.entries()) {
    if (remaining < step.durationMs) {
      return {
        frame: step.frame,
        step: index,
        pivot: step.pivot ?? cycle.pivot,
        finished
      };
    }
    remaining -= step.durationMs;
  }
  return invalid();
}

// The host must supply the full old-index to new-index map. Omitted mappings
// are rejected: the reader cannot guess which poses survived an editor change.
export function remapAnimationCycles(
  data: AnimationCycles,
  before: CycleLayout,
  after: CycleLayout,
  frameMap: readonly (number | null)[]
): AnimationCycles {
  validateLayout(before);
  validateLayout(after);
  if (
    before.width !== after.width ||
    before.height !== after.height ||
    frameMap.length !== before.frameCount
  ) {
    return invalid();
  }
  const seen = new Set<number>();
  for (const pos of frameMap) {
    if (pos !== null) {
      integer(pos, 0, after.frameCount - 1);
      if (seen.has(pos)) {
        return invalid();
      }
      seen.add(pos);
    }
  }
  const normalized = readAnimationCycles(data, before) ?? invalid();
  const cycles = normalized.cycles.flatMap((cycle) => {
    const steps = cycle.steps.flatMap((step) => {
      const frame = frameMap[step.frame];
      return frame === null ? [] : [{ ...step, frame }];
    });
    return steps.length ? [{ ...cycle, steps }] : [];
  });
  return readAnimationCycles({ version: 1, cycles }, after) ?? invalid();
}
