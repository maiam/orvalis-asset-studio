import { expect, it } from "vitest";
import { type Candidate, previewFiles } from "@/studio/storage/LocalPreview";
import { demoScopes, SimulatedAccess } from "@/studio/storage/SimulatedAccess";
import { SimulatedPublication } from "@/studio/storage/SimulatedPublication";

const [drive, github] = demoScopes;
const source = { projectId: "p", assetId: "a", revisionId: "r" };
const files: Candidate[] = ["sprite.piskel", "sprite.png", "manifest.json"].map(
  (path) => ({
    path,
    mediaType: "application/octet-stream",
    bytes: Uint8Array.of(1)
  })
);

it("requires explicit consent for an exact fixture destination", () => {
  const access = new SimulatedAccess();
  expect(access.capture(drive)()).toBe(false);
  const older = access.capture(github);
  expect(access.grant(github)).toBe(true);
  expect(older()).toBe(false);
  expect(access.capture(github)()).toBe(true);
  expect(access.capture(drive)()).toBe(false);
  const main = {
    ...github,
    provider: "github",
    repositoryId: "demo-repository",
    branch: "main",
    directory: "sprites"
  } as const;
  expect(access.grant(main)).toBe(false);
  expect(access.capture(main)()).toBe(false);
  expect(
    access.capture({ provider: "drive", folderId: "another-folder" })()
  ).toBe(false);
});

it("does not revive a captured grant when reauthorizing the same target", () => {
  const access = new SimulatedAccess();
  access.grant(drive);
  const previous = access.capture(drive);
  expect(previous()).toBe(true);
  access.revoke();
  expect(previous()).toBe(false);
  access.grant(drive);
  expect(previous()).toBe(false);
  expect(access.capture(drive)()).toBe(true);
});

it("blocks an interrupted publication after revocation and a late completion after switching targets", async () => {
  const access = new SimulatedAccess();
  access.grant(drive);
  const destination = new Map<string, string>();
  const plan = await previewFiles(files, destination);
  const prior = access.capture(drive);
  const interrupted = new SimulatedPublication(source, plan, destination);
  expect(
    (await interrupted.run(files, destination, prior, "after-first-file")).state
  ).toBe("interrupted");
  access.revoke();
  expect(await interrupted.run(files, destination, prior)).toEqual({
    state: "access-ended"
  });

  access.grant(drive);
  const newRun = new SimulatedPublication(source, plan, destination);
  const pending = newRun.run(files, destination, access.capture(drive));
  access.grant(github);
  expect(await pending).toEqual({ state: "access-ended" });
  expect(destination.size).toBe(0);
});
