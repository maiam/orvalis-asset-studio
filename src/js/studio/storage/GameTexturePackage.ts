import { decodeDocument } from "@/studio/library/EditorBridge";
import type { Asset, Project, Revision } from "@/studio/library/Schema";
import { snapshotDigest } from "@/studio/library/Schema";
import { encodePng, nativeFrame } from "@/studio/precision/NativePng";
import { rgbaHex } from "@/studio/precision/Profile";
import { sha256 } from "./LocalPreview";

export type GameTextureTarget = "orvalis/pedra-topo" | "orvalis/areia";
export const gameTextureFilename = (target: GameTextureTarget): string =>
  `${target.slice("orvalis/".length)}.orvalis-texture.json`;

export async function gameTexturePackage(
  project: Project,
  asset: Asset,
  revision: Revision,
  target: GameTextureTarget
): Promise<Blob> {
  if (
    project.id !== asset.projectId ||
    revision.assetId !== asset.id ||
    revision.status !== "approved" ||
    revision.width !== 32 ||
    revision.height !== 32 ||
    revision.frames !== 1 ||
    (await snapshotDigest(revision.document, revision.png, revision.pixels)) !==
      revision.digest
  ) {
    throw new Error("Invalid texture pilot revision");
  }
  const drawing = await decodeDocument(revision.document, revision.pixels);
  if (
    drawing.getWidth() !== 32 ||
    drawing.getHeight() !== 32 ||
    drawing.getLayers()[0].getFrames().length !== 1
  ) {
    throw new Error("Invalid texture pilot dimensions");
  }
  const pixels = nativeFrame(drawing, 0);
  const palette = new Set(project.profile?.palette || []);
  let binary = "";
  for (let i = 0; i < pixels.length; i += 4) {
    if (
      pixels[i + 3] !== 255 ||
      (palette.size > 0 &&
        !palette.has(
          rgbaHex(
            pixels[i] |
              (pixels[i + 1] << 8) |
              (pixels[i + 2] << 16) |
              (pixels[i + 3] << 24)
          )
        ))
    ) {
      throw new Error("Texture pilot requires opaque project palette pixels");
    }
  }
  const png = new Uint8Array(await encodePng(32, 32, pixels).arrayBuffer());
  for (const byte of png) {
    binary += String.fromCharCode(byte);
  }
  return new Blob(
    [
      JSON.stringify({
        format: "orvalis-game-texture",
        version: 1,
        target,
        revision: { id: revision.id, digest: revision.digest },
        png: btoa(binary),
        sha256: await sha256(png)
      })
    ],
    { type: "application/json" }
  );
}
