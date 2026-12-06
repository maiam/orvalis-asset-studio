import { ArtReferenceSession } from "@/studio/ai/ArtReference";
import { pngHandoffProvider, readPngSize } from "@/studio/ai/PngHandoff";
import { encodePng } from "@/studio/precision/NativePng";
import { describe, expect, it } from "vitest";

describe("bounded local PNG handoffs", () => {
  async function sample(): Promise<Blob> {
    return encodePng(2, 1, Uint8Array.of(255, 40, 5, 255, 0, 0, 0, 0));
  }

  it("labels each manual source and previews without changing resolution", async () => {
    const png = await sample();
    for (const [source, expected] of [
      ["illustrator", "ilustrador-png-local-v1"],
      ["character-atelier", "atelie-png-local-v1"]
    ] as const) {
      const session = new ArtReferenceSession(pngHandoffProvider(png, source));
      const result = await session.generate("Local PNG handoff", 32, 32);
      expect(result).toMatchObject({
        width: 2,
        height: 1,
        providerId: expected
      });
      expect(Array.from(result?.rgba ?? [])).toEqual([
        255, 40, 5, 255, 0, 0, 0, 0
      ]);
    }
  });

  it("rejects malformed chunks, oversized dimensions and animation before decoding", async () => {
    const bytes = new Uint8Array(await (await sample()).arrayBuffer());
    expect(readPngSize(bytes)).toEqual({ width: 2, height: 1 });
    expect(() => readPngSize(bytes.slice(0, -1))).toThrow();
    const oversized = bytes.slice();
    new DataView(oversized.buffer).setUint32(16, 1025);
    expect(() => readPngSize(oversized)).toThrow();
    const animation = bytes.slice();
    new DataView(animation.buffer).setUint32(37, 0x6163544c);
    expect(() => readPngSize(animation)).toThrow();
    const fake = new Blob(["not an image"], { type: "image/png" });
    await expect(
      new ArtReferenceSession(pngHandoffProvider(fake, "illustrator")).generate(
        "Local",
        32,
        32
      )
    ).rejects.toMatchObject({ code: "provider" });
  });
});
