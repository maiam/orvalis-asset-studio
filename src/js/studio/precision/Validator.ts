import type { Piskel } from "@/model/Piskel";
import { parseProfile, rgbaHex, type ProjectProfile } from "./Profile";
export type Diagnostic = {
  rule: "dimensions" | "palette" | "alpha";
  severity: "error";
  location: { layer?: number; frame?: number; x?: number; y?: number };
  suggestion: string;
  actual: string;
};
export type ValidationResult = {
  valid: boolean;
  issues: Diagnostic[];
  total: number;
  truncated: boolean;
};
export function validateDocument(
  piskel: Piskel,
  input: ProjectProfile
): ValidationResult {
  const profile = parseProfile(input),
    issues: Diagnostic[] = [];
  let total = 0;
  const report = (issue: Diagnostic) => {
    total++;
    if (issues.length < 1000) {
      issues.push(issue);
    }
  };
  if (
    profile.size !== null &&
    (piskel.getWidth() !== profile.size || piskel.getHeight() !== profile.size)
  ) {
    report({
      rule: "dimensions",
      severity: "error",
      location: {},
      suggestion: "Resize explicitly using nearest neighbor.",
      actual: `${piskel.getWidth()}×${piskel.getHeight()}`
    });
  }
  const colors = new Set(profile.palette);
  piskel.getLayers().forEach((layer, l) =>
    layer.getFrames().forEach((frame, f) => {
      frame.forEachPixel((pixel, x, y) => {
        const alpha = (pixel >>> 24) * layer.getOpacity(),
          location = { layer: l, frame: f, x, y };
        if (
          (profile.alpha === "opaque" && alpha !== 255) ||
          (profile.alpha === "binary" && alpha !== 0 && alpha !== 255)
        ) {
          report({
            rule: "alpha",
            severity: "error",
            location,
            suggestion:
              "Edit transparency explicitly or change the project profile.",
            actual: String(alpha)
          });
        }
        // Empty pixels have no visible color. Partial alpha is compared exactly.
        if (alpha !== 0 && colors.size && !colors.has(rgbaHex(pixel))) {
          report({
            rule: "palette",
            severity: "error",
            location,
            suggestion: "Choose a project palette color or update the palette.",
            actual: rgbaHex(pixel)
          });
        }
      });
    })
  );
  return {
    valid: total === 0,
    issues,
    total,
    truncated: total > issues.length
  };
}
