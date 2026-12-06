import { requestProposal } from "./ProviderDeadline";
import { generateTexture } from "@/studio/procedural/Engine";
import { defaultRecipe } from "@/studio/procedural/Recipe";
import {
  AI_PROPOSAL_VERSION,
  type ProposalProvider,
  supportsProposal
} from "./ProposalProvider";

const maxSide = 1024;
const maxInstruction = 400;
export type ArtReference = Readonly<{
  version: typeof AI_PROPOSAL_VERSION;
  providerId: string;
  instruction: string;
  requestedWidth: number;
  requestedHeight: number;
  width: number;
  height: number;
  rgba: Uint8Array;
}>;

function dimension(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= maxSide
  );
}

export function parseReference(input: unknown): {
  width: number;
  height: number;
  rgba: Uint8Array;
} {
  if (typeof input !== "object" || input === null) {
    throw new Error("Invalid reference");
  }
  const response = input as Record<string, unknown>;
  const { width, height, rgba } = response;
  if (
    response.version !== AI_PROPOSAL_VERSION ||
    response.kind !== "art-reference" ||
    !dimension(width) ||
    !dimension(height) ||
    !(rgba instanceof Uint8Array) ||
    rgba.byteLength !== width * height * 4
  ) {
    throw new Error("Invalid reference");
  }
  return { width, height, rgba: new Uint8Array(rgba) };
}

export const demoProvider: ProposalProvider = {
  capabilities: {
    version: AI_PROPOSAL_VERSION,
    providerId: "local-stone-demo-v1",
    execution: "local",
    kinds: ["art-reference"]
  },
  async propose(request, signal) {
    if (request.kind !== "art-reference") {
      throw new Error("Unsupported proposal");
    }
    signal.throwIfAborted();
    let seed = 2166136261;
    for (let i = 0; i < request.instruction.length; i++) {
      seed =
        Math.imul(seed ^ request.instruction.charCodeAt(i), 16777619) >>> 0;
    }
    const { rgba } = generateTexture({ ...defaultRecipe("stone", 32), seed });
    return {
      version: AI_PROPOSAL_VERSION,
      kind: request.kind,
      width: 32,
      height: 32,
      rgba
    };
  }
};

// Standalone reference: there is intentionally no live document association.
// This service may neither apply art nor call a remote provider in 07.02.
export class ArtReferenceSession {
  private pending: AbortController | undefined;
  private sequence = 0;

  constructor(private readonly provider: ProposalProvider = demoProvider) {}

  cancel(): void {
    this.pending?.abort();
    this.pending = undefined;
  }

  async generate(
    text: string,
    width: number,
    height: number
  ): Promise<ArtReference | undefined> {
    this.cancel();
    const instruction = text.trim();
    if (
      !instruction ||
      instruction.length > maxInstruction ||
      !dimension(width) ||
      !dimension(height) ||
      this.provider.capabilities.execution !== "local" ||
      !supportsProposal(this.provider, "art-reference")
    ) {
      throw new Error("Invalid reference request");
    }
    const requested = { width, height };
    const controller = new AbortController();
    this.pending = controller;
    try {
      const result = await requestProposal(
        this.provider,
        {
          version: AI_PROPOSAL_VERSION,
          requestId: `reference-${++this.sequence}`,
          kind: "art-reference",
          instruction,
          size: requested
        },
        controller.signal
      );
      if (this.pending !== controller) {
        return undefined;
      }
      return {
        version: AI_PROPOSAL_VERSION,
        providerId: this.provider.capabilities.providerId,
        instruction,
        requestedWidth: width,
        requestedHeight: height,
        ...parseReference(result)
      };
    } catch (error) {
      if (this.pending !== controller) {
        return undefined;
      }
      throw error;
    } finally {
      if (this.pending === controller) {
        this.pending = undefined;
      }
    }
  }
}
