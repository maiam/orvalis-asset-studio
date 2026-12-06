import { expect, it } from "vitest";
import type { Asset, ProjectBackup, Revision } from "@/studio/library/Schema";
import {
  backupFiles,
  previewFiles,
  publicationFiles
} from "@/studio/storage/LocalPreview";

const asset: Asset = {
  id: "asset",
  projectId: "project",
  name: "../../user name",
  category: "test",
  headRevisionId: "draft",
  approvedRevisionId: "approved",
  version: 2
};
const approved: Revision = {
  id: "approved",
  assetId: asset.id,
  parentId: null,
  status: "approved",
  number: 1,
  createdAt: 0,
  document: '{"fixture": "á"}',
  png: "data:image/png;base64,AQID",
  thumbnail: "",
  digest: "",
  pixels: [],
  palette: [],
  width: 1,
  height: 1,
  frames: 1,
  layers: 1
};
const draft: Revision = {
  ...approved,
  id: "draft",
  number: 2,
  status: "draft",
  document: "draft only"
};

it("plans bytes from the explicitly approved revision, not the draft head", async () => {
  const files = await publicationFiles("project", asset, approved);
  const { entries } = await previewFiles(files, new Map());
  const manifest = JSON.parse(new TextDecoder().decode(files[2].bytes));
  expect(manifest.revisionId).toBe("approved");
  expect(manifest.files).toEqual(
    entries.slice(0, 2).map(({ action: _action, ...file }) => file)
  );
  expect(entries[1].sha256).toBe(
    "039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81"
  );
  await expect(publicationFiles("project", asset, draft)).rejects.toThrow();
  await expect(publicationFiles("other", asset, approved)).rejects.toThrow();
  await expect(
    publicationFiles("project", asset, { ...approved, assetId: "other" })
  ).rejects.toThrow();
});

it("backs up the portable project without filtering drafts", () => {
  const backup: ProjectBackup = {
    format: "orvalis-project",
    schemaVersion: 1,
    project: { id: "project", name: "Orvalis", kind: "orvalis", createdAt: 0 },
    assets: [asset],
    revisions: [approved, draft]
  };
  expect(
    JSON.parse(new TextDecoder().decode(backupFiles(backup)[0].bytes))
  ).toEqual(backup);
});

it("distinguishes missing, identical and divergent files without mutating the inputs", async () => {
  const files = await publicationFiles("project", asset, approved);
  const empty = await previewFiles(files, new Map());
  expect(empty.entries.map(({ action }) => action)).toEqual([
    "add",
    "add",
    "add"
  ]);
  expect(empty.blocked).toBe(false);
  const baseline = new Map([
    ["unrelated.txt", "preserve"],
    [empty.entries[0].path, empty.entries[0].sha256],
    [empty.entries[1].path, "0".repeat(64)]
  ]);
  const before = [...baseline];
  const compared = await previewFiles(files, baseline);
  expect(compared.entries.map(({ action }) => action)).toEqual([
    "unchanged",
    "conflict",
    "add"
  ]);
  expect(compared.blocked).toBe(true);
  expect([...baseline]).toEqual(before);
  expect(await previewFiles(files, new Map())).toEqual(empty);
});

it("rejects traversal, ambiguous case and duplicate output paths", async () => {
  const files = await publicationFiles("project", asset, approved);
  for (const path of [
    "../asset.png",
    "/asset.png",
    "foo//asset.png",
    "ASSET.PNG"
  ]) {
    await expect(
      previewFiles([...files, { ...files[1], path }], new Map())
    ).rejects.toThrow();
  }
});
