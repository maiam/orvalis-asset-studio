export const LOCAL_PRECISION_SOURCE = "local-precision-demo-v1";
export const MAX_PRECISION_RECORDS = 32;

export type PrecisionAuditOperation = Readonly<{
  command: "setPixel" | "fillRectangle";
  layer: number;
  frame: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rgba: number;
}>;

export type PrecisionAudit = Readonly<{
  version: 1;
  source: typeof LOCAL_PRECISION_SOURCE;
  fromRevision: number;
  toRevision: number;
  operations: readonly PrecisionAuditOperation[];
}>;

function bounded(value: unknown, low: number, high: number): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < low ||
    value > high
  ) {
    throw new Error("Invalid precision history");
  }
  return value;
}

function fields(
  value: unknown,
  keys: readonly string[]
): Record<string, unknown> {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.getPrototypeOf(value) !== Object.prototype ||
    Object.keys(value).length !== keys.length ||
    keys.some((key) => !Object.prototype.hasOwnProperty.call(value, key))
  ) {
    throw new Error("Invalid precision history");
  }
  return value as Record<string, unknown>;
}

export function readPrecisionAudit(input: unknown): PrecisionAudit[] {
  if (input === undefined) {
    return [];
  }
  if (!Array.isArray(input) || input.length > MAX_PRECISION_RECORDS) {
    throw new Error("Invalid precision history");
  }
  return Array.from(input, (value: unknown): PrecisionAudit => {
    const r = fields(value, [
      "version",
      "source",
      "fromRevision",
      "toRevision",
      "operations"
    ]);
    const from = bounded(r.fromRevision, 0, Number.MAX_SAFE_INTEGER - 1);
    if (
      r.version !== 1 ||
      r.source !== LOCAL_PRECISION_SOURCE ||
      r.toRevision !== from + 1 ||
      !Array.isArray(r.operations) ||
      r.operations.length < 1 ||
      r.operations.length > 8
    ) {
      throw new Error("Invalid precision history");
    }
    let total = 0;
    const operations = Array.from(
      r.operations,
      (value: unknown): PrecisionAuditOperation => {
        const op = fields(value, [
          "command",
          "layer",
          "frame",
          "x",
          "y",
          "width",
          "height",
          "rgba"
        ]);
        if (op.command !== "setPixel" && op.command !== "fillRectangle") {
          throw new Error("Invalid precision history");
        }
        const x = bounded(op.x, 0, 4095);
        const y = bounded(op.y, 0, 4095);
        const width = bounded(
          op.width,
          1,
          op.command === "setPixel" ? 1 : 4096 - x
        );
        const height = bounded(
          op.height,
          1,
          op.command === "setPixel" ? 1 : 4096 - y
        );
        total += width * height;
        if (total > 4096) {
          throw new Error("Invalid precision history");
        }
        return {
          command: op.command,
          x,
          y,
          width,
          height,
          layer: bounded(op.layer, 0, 255),
          frame: bounded(op.frame, 0, 255),
          rgba: bounded(op.rgba, 0, 0xffffffff)
        };
      }
    );
    return {
      version: 1,
      source: LOCAL_PRECISION_SOURCE,
      fromRevision: from,
      toRevision: from + 1,
      operations
    };
  });
}
