// These are fixture identifiers, never account IDs or provider credentials.
export type DemoScope = Readonly<
  | { provider: "drive"; folderId: string }
  | {
      provider: "github";
      repositoryId: string;
      branch: string;
      directory: string;
    }
>;

export const demoScopes: readonly DemoScope[] = Object.freeze([
  Object.freeze({ provider: "drive", folderId: "demo-folder" }),
  Object.freeze({
    provider: "github",
    repositoryId: "demo-repository",
    branch: "demo-assets",
    directory: "sprites"
  })
]);

function key(scope: DemoScope): string {
  return JSON.stringify(
    scope.provider === "drive"
      ? ["drive", scope.folderId]
      : ["github", scope.repositoryId, scope.branch, scope.directory]
  );
}

// A single grant lives in memory and is replaced, not resurrected, on re-grant.
export class SimulatedAccess {
  private current?: { scope: string };
  private readonly permittedScopes = new Set(demoScopes.map(key));

  grant(scope: DemoScope): boolean {
    const requested = key(scope);
    if (!this.permittedScopes.has(requested)) {
      return false;
    }
    this.current = { scope: requested };
    return true;
  }

  revoke(): void {
    this.current = undefined;
  }

  capture(scope: DemoScope): () => boolean {
    const captured = this.current;
    const requested = key(scope);
    return () =>
      captured !== undefined &&
      captured === this.current &&
      captured.scope === requested;
  }
}
