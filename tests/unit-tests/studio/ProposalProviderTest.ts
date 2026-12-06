import { describe, expect, it } from "vitest";

import {
  AI_PROPOSAL_VERSION,
  type ProposalProvider,
  supportsProposal
} from "@/studio/ai/ProposalProvider";

describe("optional AI proposal capabilities", () => {
  const provider: ProposalProvider = {
    capabilities: {
      version: AI_PROPOSAL_VERSION,
      providerId: "fixture",
      execution: "local",
      kinds: ["art-reference"]
    },
    async propose() {
      throw new Error("Capability discovery must not call the provider");
    }
  };

  it("does not require a provider", () => {
    expect(supportsProposal(undefined, "art-reference")).toBe(false);
    expect(supportsProposal(undefined, "precision")).toBe(false);
  });

  it("only advertises supported kinds without starting inference", () => {
    expect(supportsProposal(provider, "art-reference")).toBe(true);
    expect(supportsProposal(provider, "precision")).toBe(false);
  });

  it("does not treat a future contract as compatible", () => {
    const future = {
      ...provider,
      capabilities: { ...provider.capabilities, version: 2 }
    };
    expect(supportsProposal(future, "art-reference")).toBe(false);
  });
});
