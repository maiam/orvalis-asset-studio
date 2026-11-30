export const PRESETS = [16, 32, 64, 128, 256] as const;
export type ProjectProfile = {
  size: (typeof PRESETS)[number] | null;
  alpha: "rgba" | "binary" | "opaque";
  palette: string[];
};
export const defaultProfile = (): ProjectProfile => ({
  size: null,
  alpha: "rgba",
  palette: []
});
export function parseProfile(input: unknown): ProjectProfile {
  const p = input as ProjectProfile;
  if (
    !p ||
    (p.size !== null && !PRESETS.includes(p.size)) ||
    !["rgba", "binary", "opaque"].includes(p.alpha) ||
    !Array.isArray(p.palette) ||
    p.palette.length > 256 ||
    !p.palette.every(
      (c) => typeof c === "string" && /^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(c)
    )
  ) {
    throw new Error("Invalid project profile");
  }
  return {
    size: p.size,
    alpha: p.alpha,
    palette: [
      ...new Set(
        p.palette.map((c) => (c.length === 7 ? c + "ff" : c).toLowerCase())
      )
    ]
  };
}
export function rgbaHex(pixel: number): string {
  return (
    "#" +
    [pixel & 255, (pixel >>> 8) & 255, (pixel >>> 16) & 255, pixel >>> 24]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}
