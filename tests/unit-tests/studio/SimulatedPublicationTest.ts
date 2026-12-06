import { expect, it } from "vitest";
import { type Candidate, previewFiles } from "@/studio/storage/LocalPreview";
import { SimulatedPublication } from "@/studio/storage/SimulatedPublication";

const allowed = () => true;
const source = { projectId: "p", assetId: "a", revisionId: "v1" };
const files: Candidate[] = ["asset.piskel", "asset.png", "manifest.json"].map(
  (path, index) => ({
    path,
    mediaType: "application/octet-stream",
    bytes: Uint8Array.of(index)
  })
);
async function prepare(destination = new Map<string, string>()) {
  const plan = await previewFiles(files, destination);
  return new SimulatedPublication(source, plan, destination);
}

it("resumes after one prepared file without duplicating it or issuing an early receipt", async () => {
  const destination = new Map<string, string>();
  const simulation = await prepare(destination);
  expect(
    await simulation.run(files, destination, allowed, "after-first-file")
  ).toEqual({
    state: "interrupted",
    staged: 1,
    total: 3
  });
  const result = await simulation.run(files, destination, allowed);
  expect(result).toMatchObject({
    state: "complete",
    receipt: { source, destination: "simulated", transferred: 3, reused: 0 }
  });
  if (result.state !== "complete") {
    throw new Error("Receipt missing");
  }
  expect(new Set(result.receipt.files.map(({ path }) => path)).size).toBe(3);
  expect(destination.size).toBe(0);
  expect(await simulation.run(files, destination, allowed)).toEqual(result);
});

it("reconciles a lost final receipt without a second transfer", async () => {
  const destination = new Map<string, string>();
  const simulation = await prepare(destination);
  expect(
    await simulation.run(files, destination, allowed, "after-commit")
  ).toEqual({
    state: "unconfirmed"
  });
  const retry = await simulation.run(files, destination, allowed);
  const repeated = await simulation.run(files, destination, allowed);
  if (retry.state !== "complete" || repeated.state !== "complete") {
    throw new Error("Receipt missing");
  }
  expect(retry.receipt.transferred).toBe(3);
  expect(repeated.receipt).toBe(retry.receipt);
});

it("reuses exactly matching files and refuses an initially blocked plan", async () => {
  const entries = (await previewFiles(files, new Map())).entries;
  const same = new Map(entries.map(({ path, sha256 }) => [path, sha256]));
  expect(
    await (await prepare(same)).run(files, same, allowed, "after-first-file")
  ).toMatchObject({
    state: "complete",
    receipt: { transferred: 0, reused: 3 }
  });
  const blocked = new Map([[files[0].path, "different"]]);
  expect(await (await prepare(blocked)).run(files, blocked, allowed)).toEqual({
    state: "conflict"
  });
});

it("stops rather than committing changed bytes, an updated destination, or a canceled run", async () => {
  const empty = new Map<string, string>();
  for (const failure of ["bytes", "destination", "cancel"]) {
    const destination = new Map<string, string>();
    const simulation = await prepare(destination);
    expect(
      (await simulation.run(files, destination, allowed, "after-first-file"))
        .state
    ).toBe("interrupted");
    const input =
      failure === "bytes"
        ? [{ ...files[0], bytes: Uint8Array.of(9) }, ...files.slice(1)]
        : files;
    if (failure === "destination") {
      destination.set("unrelated.txt", "new");
    }
    if (failure === "cancel") {
      simulation.cancel();
    }
    expect(await simulation.run(input, destination, allowed)).toEqual({
      state: "conflict"
    });
    expect(await simulation.run(files, empty, allowed)).toEqual({
      state: "conflict"
    });
  }
});
