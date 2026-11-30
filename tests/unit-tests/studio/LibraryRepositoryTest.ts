import { snapshotDigest } from "@/studio/library/Schema";
import { Deserializer } from "@/utils/serialization/Deserializer";
import type { Piskel } from "@/model/Piskel";
import currentFixture from "./fixtures/project-v1.json";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LibraryRepository } from "@/studio/library/Repository";
import { parseBackup, type Snapshot } from "@/studio/library/Schema";
import oldFixture from "./fixtures/project-v0.json";
import futureFixture from "./fixtures/project-future.json";

let repo: LibraryRepository;
let snapshot: Snapshot;
beforeEach(async () => {
  repo = new LibraryRepository("orvalis-test-" + crypto.randomUUID());
  snapshot = (await parseBackup(oldFixture)).revisions[0];
});
afterEach(async () => {
  vi.restoreAllMocks();
  await repo.close();
  indexedDB.deleteDatabase(repo.databaseName);
});
async function seed() {
  const p = await repo.createProject("Orvalis", "orvalis");
  const a = await repo.createAsset(p.id, "Água", "água", snapshot);
  return { p, a };
}
describe("Library real IndexedDB transactions", () => {
  it("isolates same names across projects and preserves IDs on rename", async () => {
    const { p, a } = await seed();
    const p2 = await repo.createProject("MundoBlocos", "mundoblocos");
    const b = await repo.createAsset(p2.id, "Água", "água", snapshot);
    const renamed = await repo.rename(a.id, 1, "Rio");
    expect(renamed.id).toBe(a.id);
    expect(renamed.headRevisionId).toBe(a.headRevisionId);
    expect((await repo.assets(p.id, "rio", "água"))[0].id).toBe(a.id);
    expect((await repo.assets(p2.id))[0].id).toBe(b.id);
  });
  it("duplicates with independent IDs and draft approval state", async () => {
    const { a } = await seed();
    const approved = await repo.status(a.id, 1, "approved");
    const b = await repo.duplicate(a.id, approved.version, "Cópia");
    const original = await repo.load(a.id),
      copy = await repo.load(b.id);
    expect(b.id).not.toBe(a.id);
    expect(b.headRevisionId).not.toBe(a.headRevisionId);
    expect(copy.revisions[0].status).toBe("draft");
    expect(copy.revisions[0].document).toBe(original.revisions[0].document);
    await repo.rename(b.id, 1, "Outro");
    expect((await repo.load(a.id)).asset.name).toBe("Água");
  });
  it("saves immutable history and preserves approval of the previous revision", async () => {
    const { a } = await seed();
    const reviewed = await repo.status(a.id, 1, "review");
    const approved = await repo.status(a.id, reviewed.version, "approved");
    const saved = await repo.save(a.id, approved.version, "rios", snapshot);
    const loaded = await repo.load(a.id);
    expect(loaded.revisions).toHaveLength(2);
    expect(loaded.revisions[0].status).toBe("approved");
    expect(loaded.revisions[1].status).toBe("draft");
    expect(saved.approvedRevisionId).toBe(a.headRevisionId);
    expect(saved.headRevisionId).not.toBe(a.headRevisionId);
    await repo.close();
    expect((await repo.load(a.id)).asset).toEqual(saved);
  });
  it("detects stale writes from two independent connections", async () => {
    const { a } = await seed();
    const other = new LibraryRepository(repo.databaseName);
    try {
      const [one, two] = await Promise.all([repo.load(a.id), other.load(a.id)]);
      const writes = await Promise.allSettled([
        repo.save(a.id, one.asset.version, "one", snapshot),
        other.save(a.id, two.asset.version, "two", snapshot)
      ]);
      expect(writes.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      const rejected = writes.find(
        (r) => r.status === "rejected"
      ) as PromiseRejectedResult;
      expect(rejected.reason.code).toBe("conflict");
      expect((await repo.load(a.id)).revisions).toHaveLength(2);
    } finally {
      await other.close();
    }
  });
  it("does not publish a partial revision when quota fails", async () => {
    const { a } = await seed();
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function () {
      throw new DOMException("Full", "QuotaExceededError");
    });
    await expect(repo.save(a.id, 1, "changed", snapshot)).rejects.toMatchObject(
      { code: "storage", message: "QuotaExceededError" }
    );
    vi.restoreAllMocks();
    const loaded = await repo.load(a.id);
    expect(loaded.asset).toEqual(a);
    expect(loaded.revisions).toHaveLength(1);
  });
  it("keeps the old head if a transaction aborts while its connection closes", async () => {
    const { a } = await seed();
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey
    ) {
      const request = put.call(this, value, key);
      this.transaction.abort();
      void repo.close();
      return request;
    });
    await expect(repo.save(a.id, 1, "changed", snapshot)).rejects.toMatchObject(
      { code: "storage" }
    );
    vi.restoreAllMocks();
    expect((await repo.load(a.id)).asset).toEqual(a);
    expect((await repo.load(a.id)).revisions).toHaveLength(1);
  });
  it("rejects failed metadata writes without changing the old document", async () => {
    const { a } = await seed();
    await expect(repo.rename(a.id, 0, "Stale")).rejects.toMatchObject({
      code: "conflict"
    });
    expect((await repo.load(a.id)).asset).toEqual(a);
  });
  it("restores every ID/revision/document after deleting only a test database", async () => {
    const { p, a } = await seed();
    const saved = await repo.save(a.id, 1, "água", snapshot);
    await repo.status(a.id, saved.version, "approved");
    const backup = await repo.exportProject(p.id);
    await repo.close();
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(repo.databaseName);
      req.onsuccess = () => resolve();
      req.onerror = reject;
    });
    await repo.importProject(backup);
    expect(await repo.exportProject(p.id)).toEqual(backup);
  });
  it("refuses collision without partial additions and supports explicit copy", async () => {
    const { p } = await seed();
    const backup = await repo.exportProject(p.id);
    await expect(repo.importProject(backup)).rejects.toMatchObject({
      code: "collision"
    });
    expect(await repo.exportProject(p.id)).toEqual(backup);
    const copy = await repo.importProject(backup, true);
    const restored = await repo.exportProject(copy.id);
    expect(copy.id).not.toBe(p.id);
    expect(restored.assets[0].id).not.toBe(backup.assets[0].id);
    expect(restored.revisions[0].document).toBe(backup.revisions[0].document);
  });
  it("migrates v0 by copy and preserves the source fixture", async () => {
    const before = JSON.stringify(oldFixture);
    const p = await repo.importProject(oldFixture);
    const backup = await repo.exportProject(p.id);
    expect(backup).toEqual(currentFixture);
    expect(backup.schemaVersion).toBe(1);
    expect(backup.revisions[0].thumbnail).toBe(oldFixture.revisions[0].png);
    expect(JSON.stringify(oldFixture)).toBe(before);
  });
  it("refuses future backup schema without altering existing data", async () => {
    const { p } = await seed();
    const before = await repo.exportProject(p.id);
    await expect(repo.importProject(futureFixture)).rejects.toMatchObject({
      code: "future"
    });
    expect(await repo.exportProject(p.id)).toEqual(before);
  });
  it("refuses corrupted digest and invalid chunk images before opening a database", async () => {
    const corrupt = structuredClone(oldFixture);
    corrupt.revisions[0].document += " ";
    await expect(repo.importProject(corrupt)).rejects.toMatchObject({
      code: "invalid"
    });
    expect(await repo.projects()).toEqual([]);
  });
  it("does not open or downgrade an IndexedDB schema from the future", async () => {
    await repo.close();
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(repo.databaseName, 99);
      req.onupgradeneeded = () => req.result.createObjectStore("future");
      req.onsuccess = () => resolve(req.result);
      req.onerror = reject;
    });
    db.close();
    await expect(repo.projects()).rejects.toMatchObject({ code: "storage" });
    const check = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open(repo.databaseName);
      req.onsuccess = () => resolve(req.result);
    });
    expect(check.version).toBe(99);
    expect([...check.objectStoreNames]).toEqual(["future"]);
    check.close();
  });
  it("rejects dangling histories and foreign heads without writing projects", async () => {
    const invalid = structuredClone(oldFixture);
    invalid.assets[0].headRevisionId = "missing";
    await expect(repo.importProject(invalid)).rejects.toMatchObject({
      code: "invalid"
    });
    expect(await repo.projects()).toEqual([]);
  });
});

it("standard piskel decoding preserves partial alpha", async () => {
  const piskel = await new Promise<Piskel>((resolve, reject) =>
    Deserializer.deserialize(
      JSON.parse(currentFixture.revisions[0].document),
      resolve,
      reject
    )
  );
  expect(piskel.getLayers()[0].getFrameAt(0).getPixel(0, 0)).toBe(0x800000ff);
});

it("commits edited name/category with the new document head", async () => {
  const { a } = await seed();
  const saved = await repo.save(a.id, 1, "forest", snapshot, "River");
  expect(saved.id).toBe(a.id);
  expect(saved.name).toBe("River");
  expect(saved.category).toBe("forest");
  const loaded = await repo.load(a.id);
  expect(loaded.asset).toEqual(saved);
  expect(loaded.revisions).toHaveLength(2);
});

it("refuses ragged chunk layouts before storing an unreadable document", async () => {
  const backup = structuredClone(currentFixture),
    revision = backup.revisions[0];
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas unavailable");
  }
  context.fillRect(0, 0, 2, 2);
  const doc = JSON.parse(revision.document),
    layer = JSON.parse(doc.piskel.layers[0]);
  layer.frameCount = 3;
  layer.chunks = [{ layout: [[0], [1, 2]], base64PNG: canvas.toDataURL() }];
  doc.piskel.layers = [JSON.stringify(layer)];
  revision.document = JSON.stringify(doc);
  revision.frames = 3;
  revision.pixels = [
    [revision.pixels[0][0], revision.pixels[0][0], revision.pixels[0][0]]
  ];
  revision.digest = await snapshotDigest(
    revision.document,
    revision.png,
    revision.pixels
  );
  await expect(repo.importProject(backup)).rejects.toMatchObject({
    code: "invalid"
  });
  expect(await repo.projects()).toEqual([]);
});

it("reads both legacy piskel file formats before normalization", async () => {
  const { importDocument } = await import("@/studio/library/EditorBridge");
  const grid = [
    ["#ff000080", "TRANSPARENT"],
    ["TRANSPARENT", "#00ff00"]
  ];
  const values = [
    [grid],
    {
      modelVersion: 1,
      piskel: {
        width: 2,
        height: 2,
        layers: [
          JSON.stringify({ name: "Legacy", frames: [JSON.stringify(grid)] })
        ]
      }
    }
  ];
  for (const value of values) {
    const piskel = await importDocument(
      new File([JSON.stringify(value)], "legacy.piskel")
    );
    expect(piskel.getLayerAt(0).getFrameAt(0).getPixel(0, 0)).toBe(0x800000ff);
  }
});

describe("Project precision profiles", () => {
  it("persists independent profiles, detects stale writes and round-trips backups", async () => {
    const { p } = await seed(),
      other = await repo.createProject("Other", "free");
    const profile = {
      size: 16 as const,
      alpha: "binary" as const,
      palette: ["#ff000080"]
    };
    const updated = await repo.updateProfile(p.id, 0, profile);
    expect(updated.profileVersion).toBe(1);
    await expect(
      repo.updateProfile(p.id, 0, { ...profile, size: 32 })
    ).rejects.toMatchObject({ code: "conflict" });
    const projects = await repo.projects();
    expect(projects.find((v) => v.id === p.id)?.profile).toEqual(profile);
    expect(projects.find((v) => v.id === other.id)?.profile).toBeUndefined();
    const backup = await repo.exportProject(p.id);
    const parsed = await parseBackup(backup);
    expect(parsed.project.profile).toEqual(profile);
    const restored = await repo.importProject(backup, true);
    expect(restored.profile).toEqual(profile);
    expect(restored.id).not.toBe(p.id);
    await expect(
      repo.updateProfile(p.id, 1, { ...profile, palette: ["bad"] })
    ).rejects.toMatchObject({ code: "invalid" });
    expect((await repo.exportProject(p.id)).project.profileVersion).toBe(1);
    const malformed = structuredClone(backup);
    malformed.project.profileVersion = -1;
    await expect(repo.importProject(malformed, true)).rejects.toMatchObject({
      code: "invalid"
    });
  });
});
