import type { ProposalProvider, ProposalRequest } from "./ProposalProvider";

export class ProviderFailure extends Error {
  constructor(readonly code: "timeout" | "provider") {
    super(code);
  }
}

// Abort the adapter and settle even if it ignores the signal. The promise's
// late resolution/rejection is observed but cannot replace the first outcome.
export function requestProposal(
  provider: ProposalProvider,
  request: ProposalRequest,
  signal: AbortSignal,
  deadlineMs = 5000
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const controller = new AbortController();
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    };
    const fail = (reason: unknown, notifyProvider: boolean) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      if (notifyProvider) {
        controller.abort(reason);
      }
      reject(reason);
    };
    const abort = () => fail(signal.reason, true);
    const timer = setTimeout(
      () => fail(new ProviderFailure("timeout"), true),
      deadlineMs
    );
    signal.addEventListener("abort", abort, { once: true });
    try {
      void Promise.resolve(provider.propose(request, controller.signal)).then(
        (value) => {
          if (!settled) {
            settled = true;
            cleanup();
            resolve(value);
          }
        },
        () => fail(new ProviderFailure("provider"), false)
      );
    } catch {
      fail(new ProviderFailure("provider"), false);
    }
  });
}
