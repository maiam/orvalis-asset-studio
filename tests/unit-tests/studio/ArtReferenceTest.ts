import { describe, expect, it } from "vitest";
import {
  ArtReferenceSession,
  demoProvider,
  parseReference
} from "@/studio/ai/ArtReference";
import type { ProposalProvider } from "@/studio/ai/ProposalProvider";

const rgba = Uint8Array.of(1, 2, 3, 255);
const image = () => ({
  version: 1,
  kind: "art-reference",
  width: 1,
  height: 1,
  rgba
});

describe("art references", () => {
  it("keeps the original resolution, bytes and trusted provenance", async () => {
    const draft = await new ArtReferenceSession().generate(" Stone ", 16, 16);
    expect(draft).toMatchObject({
      instruction: "Stone",
      providerId: "local-stone-demo-v1",
      requestedWidth: 16,
      requestedHeight: 16,
      width: 32,
      height: 32
    });
    expect(draft?.rgba).toHaveLength(32 * 32 * 4);
    expect(
      (await new ArtReferenceSession().generate("Stone", 16, 16))?.rgba
    ).toEqual(draft?.rgba);
    const parsed = parseReference(image());
    parsed.rgba[0] = 42;
    expect(rgba[0]).toBe(1);
  });

  it("rejects malformed output and remote calls", async () => {
    for (const result of [
      null,
      { ...image(), width: 1025 },
      { ...image(), height: 2 },
      { ...image(), version: 2 }
    ]) {
      expect(() => parseReference(result)).toThrow();
    }
    const remote: ProposalProvider = {
      capabilities: { ...demoProvider.capabilities, execution: "remote" },
      async propose() {
        throw new Error("Remote provider called");
      }
    };
    await expect(
      new ArtReferenceSession(remote).generate("Stone", 32, 32)
    ).rejects.toThrow("Invalid reference request");
  });

  it("ignores late results from a superseded or cancelled request", async () => {
    const resolutions: Array<(value: unknown) => void> = [];
    const signals: AbortSignal[] = [];
    const provider: ProposalProvider = {
      capabilities: demoProvider.capabilities,
      propose: (_request, signal) => {
        signals.push(signal);
        return new Promise((resolve) => resolutions.push(resolve));
      }
    };
    const session = new ArtReferenceSession(provider);
    const first = session.generate("First", 32, 32);
    const second = session.generate("Second", 32, 32);
    expect(signals[0].aborted).toBe(true);
    resolutions[1](image());
    resolutions[0]({ broken: true });
    expect(await first).toBeUndefined();
    expect(await second).toMatchObject({ instruction: "Second" });
    const cancelled = session.generate("Discard", 32, 32);
    session.cancel();
    expect(signals[2].aborted).toBe(true);
    resolutions[2](image());
    expect(await cancelled).toBeUndefined();
  });
});
