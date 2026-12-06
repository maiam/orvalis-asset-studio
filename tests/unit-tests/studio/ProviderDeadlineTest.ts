import { describe, expect, it } from "vitest";
import { readPrecisionAudit } from "@/studio/ai/PrecisionAudit";
import { requestProposal } from "@/studio/ai/ProviderDeadline";
import type {
  ProposalProvider,
  ProposalRequest
} from "@/studio/ai/ProposalProvider";

const request: ProposalRequest = {
  version: 1,
  kind: "art-reference",
  requestId: "fixture",
  instruction: "Stone",
  size: { width: 16, height: 16 }
};
const demo = (propose: ProposalProvider["propose"]): ProposalProvider => ({
  capabilities: {
    version: 1,
    providerId: "fixture",
    execution: "local",
    kinds: ["art-reference"]
  },
  propose
});
describe("bounded proposal requests", () => {
  it("times out an unresponsive adapter and ignores its late result", async () => {
    let adapter: AbortSignal | undefined;
    let complete: ((value: unknown) => void) | undefined;
    const p = demo((_request, signal) => {
      adapter = signal;
      return new Promise((resolve) => {
        complete = resolve;
      });
    });
    const result = requestProposal(
      p,
      request,
      new AbortController().signal,
      20
    );
    await expect(result).rejects.toMatchObject({ code: "timeout" });
    expect(adapter?.aborted).toBe(true);
    complete?.("late");
    await expect(result).rejects.toMatchObject({ code: "timeout" });
  });

  it("propagates cancellation even if the adapter ignores it", async () => {
    const stop = new AbortController();
    let adapter: AbortSignal | undefined;
    let late: ((error: Error) => void) | undefined;
    const p = demo((_request, signal) => {
      adapter = signal;
      return new Promise((_resolve, reject) => {
        late = reject;
      });
    });
    const result = requestProposal(p, request, stop.signal);
    stop.abort();
    expect(adapter?.aborted).toBe(true);
    late?.(new Error("late error"));
    await expect(result).rejects.toMatchObject({ name: "AbortError" });
  });

  it("does not expose messages from adapter failures", async () => {
    const p = demo(async () => {
      throw new Error("provider-internal-details");
    });
    const result = requestProposal(p, request, new AbortController().signal);
    await expect(result).rejects.toMatchObject({
      code: "provider",
      message: "provider"
    });
  });
});

it("keeps legacy files valid and rejects oversized or untrusted audit data", () => {
  expect(readPrecisionAudit(undefined)).toEqual([]);
  expect(() => readPrecisionAudit(Array(33).fill({}))).toThrow();
  expect(() =>
    readPrecisionAudit([
      {
        version: 1,
        source: "unknown",
        fromRevision: 0,
        toRevision: 1,
        operations: []
      }
    ])
  ).toThrow();
});
