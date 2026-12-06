// Provider output is untrusted until parsed by the Studio. A provider does not
// receive the live controller, storage, a command executor or document bytes.
export const AI_PROPOSAL_VERSION = 1;

export type ProposalKind = "art-reference" | "precision";
export type ProposalCapabilities = Readonly<{
  version: typeof AI_PROPOSAL_VERSION;
  providerId: string;
  execution: "local" | "remote";
  kinds: readonly ProposalKind[];
}>;

export type ProposalTarget = Readonly<{
  documentId: string;
  revision: number;
}>;

type ProposalRequestBase = Readonly<{
  version: typeof AI_PROPOSAL_VERSION;
  requestId: string;
  instruction: string;
}>;

// The revision and the request's target are recorded by the host. They are not
// evidence supplied by the model. Dimensions are the intended editor size;
// the art adapter can return a reference at a different original resolution.
export type ProposalRequest = ProposalRequestBase &
  (
    | Readonly<{
        kind: "art-reference";
        size: Readonly<{ width: number; height: number }>;
      }>
    | Readonly<{
        kind: "precision";
        commandApiVersion: 1;
        context: Readonly<{
          width: number;
          height: number;
          layerIds: readonly string[];
          frameIds: readonly string[];
        }>;
      }>
  );

export type ProposalProvider = Readonly<{
  capabilities: ProposalCapabilities;
  propose(request: ProposalRequest, signal: AbortSignal): Promise<unknown>;
}>;

export function supportsProposal(
  provider:
    | { capabilities: { version: number; kinds: readonly ProposalKind[] } }
    | undefined,
  kind: ProposalKind
): boolean {
  return (
    provider?.capabilities.version === AI_PROPOSAL_VERSION &&
    provider.capabilities.kinds.includes(kind)
  );
}
