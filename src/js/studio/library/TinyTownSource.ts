export const tinyTownSource = {
  pack: "Tiny Town",
  author: "Kenney",
  release: "1.1",
  license: "CC0-1.0",
  url: "https://kenney.nl/assets/tiny-town"
} as const;

export type TinyTownSource = typeof tinyTownSource & { tile: string };

export function readTinyTownSource(value: unknown): TinyTownSource | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const entry = value as Record<string, unknown>;
  if (
    entry.pack !== tinyTownSource.pack ||
    entry.author !== tinyTownSource.author ||
    entry.release !== tinyTownSource.release ||
    entry.license !== tinyTownSource.license ||
    entry.url !== tinyTownSource.url ||
    typeof entry.tile !== "string" ||
    !/^tile_\d{4}$/.test(entry.tile)
  ) {
    return undefined;
  }
  return { ...tinyTownSource, tile: entry.tile };
}
