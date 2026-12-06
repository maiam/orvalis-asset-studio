import {
  type Candidate,
  type PreviewEntry,
  previewFiles
} from "./LocalPreview";

type ObservedPlan = { entries: readonly PreviewEntry[]; blocked: boolean };
export type PublicationSource = Readonly<{
  projectId: string;
  assetId: string;
  revisionId: string;
}>;
export type SimulatedReceipt = {
  source: PublicationSource;
  destination: "simulated";
  files: readonly Readonly<PreviewEntry>[];
  transferred: number;
  reused: number;
};

export type SimulationResult =
  | { state: "conflict" }
  | { state: "access-ended" }
  | { state: "interrupted"; staged: number; total: number }
  | { state: "unconfirmed" }
  | { state: "complete"; receipt: SimulatedReceipt };

type Failure = "after-first-file" | "after-commit";
const comparePlan = (entries: readonly PreviewEntry[]) =>
  JSON.stringify(
    entries.map(({ path, mediaType, size, sha256, action }) => [
      path,
      mediaType,
      size,
      sha256,
      action
    ])
  );
const compareDestination = (files: ReadonlyMap<string, string>) =>
  JSON.stringify([...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

// Per-preview transaction. Staging and receipts exist only in this simulation.
export class SimulatedPublication {
  private readonly source: PublicationSource;
  private readonly expected: string;
  private readonly baseline: string;
  private readonly approvedFiles: readonly Readonly<PreviewEntry>[];
  private readonly staged = new Map<string, string>();
  private receipt?: SimulatedReceipt;
  private closed = false;

  constructor(
    source: PublicationSource,
    plan: ObservedPlan,
    destination: ReadonlyMap<string, string>
  ) {
    this.source = Object.freeze({ ...source });
    this.expected = comparePlan(plan.entries);
    this.baseline = compareDestination(destination);
    this.approvedFiles = Object.freeze(
      plan.entries.map((file) => Object.freeze({ ...file }))
    );
    this.closed = plan.blocked || plan.entries.length === 0;
  }

  cancel(): void {
    this.closed = true;
    this.staged.clear();
    this.receipt = undefined;
  }

  async run(
    files: readonly Candidate[],
    destination: ReadonlyMap<string, string>,
    allowed: () => boolean,
    failure?: Failure
  ): Promise<SimulationResult> {
    if (!allowed()) {
      this.cancel();
      return { state: "access-ended" };
    }
    // Preview checks the byte hashes again even when resuming. Changes to
    // unrelated destination files also invalidate the confirmed snapshot.
    const current = await previewFiles(files, destination);
    if (!allowed()) {
      this.cancel();
      return { state: "access-ended" };
    }
    if (
      this.closed ||
      current.blocked ||
      comparePlan(current.entries) !== this.expected ||
      compareDestination(destination) !== this.baseline
    ) {
      this.cancel();
      return { state: "conflict" };
    }
    if (this.receipt) {
      // Acknowledgment may have been lost after committing. Return the same
      // immutable receipt, without re-staging any file.
      return { state: "complete", receipt: this.receipt };
    }
    const toSend = this.approvedFiles.filter(({ action }) => action === "add");
    for (const { path, sha256 } of toSend) {
      if (this.staged.has(path)) {
        continue;
      }
      this.staged.set(path, sha256);
      if (failure === "after-first-file" && this.staged.size < toSend.length) {
        return {
          state: "interrupted",
          staged: this.staged.size,
          total: toSend.length
        };
      }
    }
    this.receipt = Object.freeze({
      source: this.source,
      destination: "simulated",
      files: this.approvedFiles,
      transferred: this.staged.size,
      reused: this.approvedFiles.length - toSend.length
    });
    return failure === "after-commit"
      ? { state: "unconfirmed" }
      : { state: "complete", receipt: this.receipt };
  }
}
