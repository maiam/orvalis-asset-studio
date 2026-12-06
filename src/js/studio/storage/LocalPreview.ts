import type { Asset, ProjectBackup, Revision } from "@/studio/library/Schema";

export type Candidate = {
  path: string;
  mediaType: string;
  bytes: Uint8Array<ArrayBuffer>;
};

export type PreviewEntry = {
  path: string;
  mediaType: string;
  size: number;
  sha256: string;
  action: "add" | "unchanged" | "conflict";
};

export async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

const json = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value));

export function backupFiles(backup: ProjectBackup): Candidate[] {
  return [
    {
      path: "project.orvalis.json",
      mediaType: "application/json",
      bytes: json(backup)
    }
  ];
}

export async function publicationFiles(
  projectId: string,
  asset: Asset,
  revision: Revision
): Promise<Candidate[]> {
  if (
    projectId !== asset.projectId ||
    revision.assetId !== asset.id ||
    revision.status !== "approved"
  ) {
    throw new Error("An approved revision of this project is required.");
  }
  const prefix = "data:image/png;base64,";
  if (!revision.png.startsWith(prefix)) {
    throw new Error("The saved PNG is invalid.");
  }
  // Use fixed paths: project and asset names never become paths or markup.
  const files = [
    {
      path: "asset.piskel",
      mediaType: "application/json",
      bytes: new TextEncoder().encode(revision.document)
    },
    {
      path: "asset.png",
      mediaType: "image/png",
      bytes: Uint8Array.from(atob(revision.png.slice(prefix.length)), (c) =>
        c.charCodeAt(0)
      )
    }
  ];
  const hashes = await Promise.all(
    files.map(async ({ path, mediaType, bytes }) => ({
      path,
      mediaType,
      size: bytes.byteLength,
      sha256: await sha256(bytes)
    }))
  );
  return [
    ...files,
    {
      path: "manifest.json",
      mediaType: "application/json",
      bytes: json({
        schemaVersion: 1,
        projectId,
        assetId: asset.id,
        revisionId: revision.id,
        revision: revision.number,
        files: hashes
      })
    }
  ];
}

export async function previewFiles(
  files: readonly Candidate[],
  baseline: ReadonlyMap<string, string>
): Promise<{ entries: PreviewEntry[]; blocked: boolean }> {
  const seen = new Set<string>();
  const entries: PreviewEntry[] = [];
  for (const { path, mediaType, bytes } of files) {
    if (
      !path.split("/").every((part) => /^[a-z0-9][a-z0-9._-]*$/i.test(part)) ||
      seen.has(path.toLowerCase())
    ) {
      throw new Error("Invalid or duplicate planned path.");
    }
    seen.add(path.toLowerCase());
    const hash = await sha256(bytes);
    const previous = baseline.get(path);
    entries.push({
      path,
      mediaType,
      size: bytes.byteLength,
      sha256: hash,
      action:
        previous === undefined
          ? "add"
          : previous === hash
            ? "unchanged"
            : "conflict"
    });
  }
  return {
    entries,
    blocked: entries.some(({ action }) => action === "conflict")
  };
}
