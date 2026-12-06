import { AI_PROPOSAL_VERSION, type ProposalProvider } from "./ProposalProvider";

export type HandoffSource = "illustrator" | "character-atelier";
const identifiers: Record<HandoffSource, string> = {
  illustrator: "ilustrador-png-local-v1",
  "character-atelier": "atelie-png-local-v1"
};
const signature = [137, 80, 78, 71, 13, 10, 26, 10];
const maxFileBytes = 8 * 1024 * 1024;
const maxSide = 1024;
type DecodedPng = { width: number; height: number; rgba: Uint8Array };

function invalid(): never {
  throw new Error("Invalid PNG handoff");
}

export function readPngSize(bytes: Uint8Array): {
  width: number;
  height: number;
} {
  if (
    bytes.length < 45 ||
    bytes.length > maxFileBytes ||
    !signature.every((value, i) => bytes[i] === value)
  ) {
    return invalid();
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) {
    return invalid();
  }
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  if (!width || !height || width > maxSide || height > maxSide) {
    return invalid();
  }
  // Check complete chunk boundaries and reject animation; this handoff is
  // deliberately a single still image. The browser validates the image data.
  let cursor = 33;
  let data = false;
  while (cursor <= bytes.length - 12) {
    const length = view.getUint32(cursor);
    const kind = view.getUint32(cursor + 4);
    if (
      length > bytes.length - cursor - 12 ||
      kind === 0x6163544c ||
      kind === 0x6663544c ||
      kind === 0x66644154
    ) {
      return invalid();
    }
    cursor += length + 12;
    if (kind === 0x49444154) {
      data = true;
    }
    if (kind === 0x49454e44) {
      if (length !== 0 || cursor !== bytes.length || !data) {
        return invalid();
      }
      return { width, height };
    }
  }
  return invalid();
}

async function decode(blob: Blob, signal: AbortSignal): Promise<DecodedPng> {
  signal.throwIfAborted();
  if (blob.size > maxFileBytes) {
    return invalid();
  }
  const bytes = await blob.arrayBuffer();
  signal.throwIfAborted();
  const size = readPngSize(new Uint8Array(bytes));
  const bitmap = await createImageBitmap(
    new Blob([bytes], { type: "image/png" })
  );
  try {
    signal.throwIfAborted();
    if (bitmap.width !== size.width || bitmap.height !== size.height) {
      return invalid();
    }
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      return invalid();
    }
    ctx.drawImage(bitmap, 0, 0);
    return {
      ...size,
      rgba: new Uint8Array(ctx.getImageData(0, 0, size.width, size.height).data)
    };
  } finally {
    bitmap.close();
  }
}

// These are manual file handoffs. They neither load the plugin nor make a
// request to an external service. Attribution is the user's selection.
export function pngHandoffProvider(
  blob: Blob,
  source: HandoffSource
): ProposalProvider {
  if (source !== "illustrator" && source !== "character-atelier") {
    return invalid();
  }
  return {
    capabilities: {
      version: AI_PROPOSAL_VERSION,
      providerId: identifiers[source],
      execution: "local",
      kinds: ["art-reference"]
    },
    async propose(request, signal) {
      if (request.kind !== "art-reference") {
        return invalid();
      }
      const decoded = await decode(blob, signal);
      return { version: AI_PROPOSAL_VERSION, kind: request.kind, ...decoded };
    }
  };
}
