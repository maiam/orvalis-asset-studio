import { readTinyTownSource, type TinyTownSource } from "./TinyTownSource";
import { FACES, readMapping } from "@/studio/voxel/Mapping";
import { parseProfile, type ProjectProfile } from "@/studio/precision/Profile";
import {
  type Asset,
  LibraryError,
  nameValue,
  parseBackup,
  type Project,
  type ProjectBackup,
  type ProjectKind,
  type Revision,
  type Snapshot,
  type Status,
  validateSnapshot,
  snapshotDigest
} from "./Schema";
const stores = ["projects", "assets", "revisions"];
export class LibraryRepository {
  private connection: Promise<IDBDatabase> | undefined;
  constructor(readonly databaseName: string = "orvalis.asset-library") {}
  private open(): Promise<IDBDatabase> {
    if (!this.connection) {
      this.connection = new Promise((resolve, reject) => {
        let cancelled = false;
        const request = indexedDB.open(this.databaseName, 1);
        request.onupgradeneeded = () => {
          for (const store of stores) {
            request.result.createObjectStore(store, { keyPath: "id" });
          }
        };
        request.onerror = () => {
          this.connection = undefined;
          reject(new LibraryError("storage", request.error?.name));
        };
        request.onblocked = () => {
          cancelled = true;
          this.connection = undefined;
          reject(new LibraryError("storage", "Database upgrade blocked"));
        };
        request.onsuccess = () => {
          const db = request.result;
          if (cancelled) {
            db.close();
            return;
          }
          db.onversionchange = () => {
            db.close();
            this.connection = undefined;
          };
          resolve(db);
        };
      });
    }
    return this.connection;
  }
  async close(): Promise<void> {
    if (this.connection) {
      (await this.connection).close();
    }
    this.connection = undefined;
  }
  private async transact<T>(
    mode: IDBTransactionMode,
    body: (
      tx: IDBTransaction,
      result: (v: T) => void,
      fail: (e: Error) => void
    ) => void
  ): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let value: T;
      let error: Error | undefined;
      let aborted = false;
      const fail = (e: Error) => {
        if (aborted) {
          return;
        }
        aborted = true;
        error =
          e instanceof LibraryError ? e : new LibraryError("storage", e.name);
        tx.abort();
      };
      tx.oncomplete = () => resolve(value);
      tx.onabort = () =>
        reject(
          error ||
            new LibraryError("storage", tx.error?.name || "Transaction aborted")
        );
      tx.onerror = () => {
        /* onabort determines durable failure, never resolve a request early. */
      };
      try {
        body(
          tx,
          (v) => {
            value = v;
          },
          fail
        );
      } catch (e) {
        fail(e instanceof Error ? e : new LibraryError("storage"));
      }
    });
  }
  async projects(): Promise<Project[]> {
    return this.transact("readonly", (tx, out) => {
      tx.objectStore("projects").getAll().onsuccess = (e) =>
        out((e.target as IDBRequest<Project[]>).result);
    });
  }
  async assets(
    projectId: string,
    query: string = "",
    category: string = ""
  ): Promise<Asset[]> {
    return this.transact("readonly", (tx, out) => {
      tx.objectStore("assets").getAll().onsuccess = (e) =>
        out(
          (e.target as IDBRequest<Asset[]>).result.filter(
            (a) =>
              a.projectId === projectId &&
              a.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) &&
              (!category || a.category === category)
          )
        );
    });
  }
  async load(
    assetId: string
  ): Promise<{ asset: Asset; revisions: Revision[] }> {
    return this.transact("readonly", (tx, out, fail) => {
      const a = tx.objectStore("assets").get(assetId);
      a.onsuccess = () => {
        if (!a.result) {
          fail(new LibraryError("missing"));
          return;
        }
        const r = tx.objectStore("revisions").getAll();
        r.onsuccess = () =>
          out({
            asset: a.result,
            revisions: (r.result as Revision[])
              .filter((v) => v.assetId === assetId)
              .sort((x, y) => x.number - y.number)
          });
      };
    });
  }
  async createProject(name: string, kind: ProjectKind): Promise<Project> {
    if (!["orvalis", "mundoblocos", "free"].includes(kind)) {
      throw new LibraryError("invalid");
    }
    const p: Project = {
      id: crypto.randomUUID(),
      name: nameValue(name),
      kind,
      createdAt: Date.now()
    };
    return this.transact("readwrite", (tx, out) => {
      tx.objectStore("projects").add(p);
      out(p);
    });
  }
  async updateProfile(
    projectId: string,
    expectedVersion: number,
    input: ProjectProfile
  ): Promise<Project> {
    let profile: ProjectProfile;
    try {
      profile = parseProfile(input);
    } catch {
      throw new LibraryError("invalid");
    }
    return this.transact("readwrite", (tx, out, fail) => {
      const store = tx.objectStore("projects"),
        request = store.get(projectId);
      request.onsuccess = () => {
        const project = request.result as Project | undefined;
        if (!project) {
          fail(new LibraryError("missing"));
          return;
        }
        if ((project.profileVersion || 0) !== expectedVersion) {
          fail(new LibraryError("conflict"));
          return;
        }
        const updated = {
          ...project,
          profile,
          profileVersion: expectedVersion + 1
        };
        store.put(updated);
        out(updated);
      };
    });
  }
  private category(value: string): string {
    if (value.length > 120) {
      throw new LibraryError("invalid");
    }
    return value.trim();
  }
  async createAsset(
    projectId: string,
    name: string,
    category: string,
    snapshot: Snapshot,
    source?: TinyTownSource
  ): Promise<Asset> {
    const provenance =
      source === undefined ? undefined : readTinyTownSource(source);
    if (source !== undefined && !provenance) {
      throw new LibraryError("invalid");
    }
    const s = await validateSnapshot(snapshot);
    const assetId = crypto.randomUUID(),
      revisionId = crypto.randomUUID();
    const a: Asset = {
      id: assetId,
      projectId,
      name: nameValue(name),
      category: this.category(category),
      headRevisionId: revisionId,
      approvedRevisionId: null,
      version: 1,
      ...(provenance ? { source: provenance } : {})
    };
    const r: Revision = {
      ...s,
      id: revisionId,
      assetId,
      parentId: null,
      number: 1,
      status: "draft",
      createdAt: Date.now()
    };
    return this.transact("readwrite", (tx, out, fail) => {
      const p = tx.objectStore("projects").get(projectId);
      p.onsuccess = () => {
        if (!p.result) {
          fail(new LibraryError("missing"));
          return;
        }
        tx.objectStore("assets").add(a);
        tx.objectStore("revisions").add(r);
        out(a);
      };
    });
  }
  private async update(
    assetId: string,
    expectedVersion: number,
    change: (a: Asset, tx: IDBTransaction) => void
  ): Promise<Asset> {
    return this.transact("readwrite", (tx, out, fail) => {
      const req = tx.objectStore("assets").get(assetId);
      req.onsuccess = () => {
        const a = req.result as Asset | undefined;
        if (!a) {
          fail(new LibraryError("missing"));
          return;
        }
        if (a.version !== expectedVersion) {
          fail(new LibraryError("conflict"));
          return;
        }
        try {
          change(a, tx);
          a.version++;
          tx.objectStore("assets").put(a);
          out(a);
        } catch (e) {
          fail(e instanceof Error ? e : new LibraryError("storage"));
        }
      };
    });
  }
  async save(
    assetId: string,
    expectedVersion: number,
    category: string,
    snapshot: Snapshot,
    name?: string,
    expectedProjectId?: string
  ): Promise<Asset> {
    const updatedName = name === undefined ? undefined : nameValue(name);
    const s = await validateSnapshot(snapshot),
      cat = this.category(category);
    return this.update(assetId, expectedVersion, (a, tx) => {
      if (
        expectedProjectId !== undefined &&
        a.projectId !== expectedProjectId
      ) {
        throw new LibraryError("missing");
      }
      const req = tx.objectStore("revisions").get(a.headRevisionId);
      req.onsuccess = () => {
        const old = req.result as Revision;
        const r: Revision = {
          ...s,
          id: crypto.randomUUID(),
          assetId,
          parentId: old.id,
          number: old.number + 1,
          status: "draft",
          createdAt: Date.now()
        };
        a.headRevisionId = r.id;
        a.category = cat;
        if (updatedName !== undefined) {
          a.name = updatedName;
        }
        tx.objectStore("revisions").add(r);
        tx.objectStore("assets").put(a);
      };
    });
  }
  async rename(
    assetId: string,
    expectedVersion: number,
    name: string
  ): Promise<Asset> {
    const n = nameValue(name);
    return this.update(assetId, expectedVersion, (a) => {
      a.name = n;
    });
  }
  async status(
    assetId: string,
    expectedVersion: number,
    status: Status
  ): Promise<Asset> {
    if (!["draft", "review", "approved"].includes(status)) {
      throw new LibraryError("invalid");
    }
    return this.update(assetId, expectedVersion, (a, tx) => {
      const req = tx.objectStore("revisions").get(a.headRevisionId);
      req.onsuccess = () => {
        const r = req.result as Revision;
        // Approval remains attached to that historical revision when a later draft is saved.
        if (r.status === "approved" && status !== "approved") {
          tx.abort();
          return;
        }
        r.status = status;
        tx.objectStore("revisions").put(r);
        if (status === "approved") {
          a.approvedRevisionId = r.id;
          tx.objectStore("assets").put(a);
        }
      };
    });
  }
  async duplicate(
    assetId: string,
    expectedVersion: number,
    name: string
  ): Promise<Asset> {
    const original = await this.load(assetId);
    if (original.asset.version !== expectedVersion) {
      throw new LibraryError("conflict");
    }
    const head = original.revisions.find(
      (r) => r.id === original.asset.headRevisionId
    );
    if (!head) {
      throw new LibraryError("missing");
    }
    return this.createAsset(
      original.asset.projectId,
      name,
      original.asset.category,
      head,
      original.asset.source
    );
  }
  async exportProject(projectId: string): Promise<ProjectBackup> {
    return this.transact("readonly", (tx, out, fail) => {
      const p = tx.objectStore("projects").get(projectId);
      p.onsuccess = () => {
        if (!p.result) {
          fail(new LibraryError("missing"));
          return;
        }
        const a = tx.objectStore("assets").getAll();
        a.onsuccess = () => {
          const assets = (a.result as Asset[]).filter(
              (v) => v.projectId === projectId
            ),
            ids = new Set(assets.map((v) => v.id));
          const r = tx.objectStore("revisions").getAll();
          r.onsuccess = () =>
            out({
              format: "orvalis-project",
              schemaVersion: 1,
              project: p.result,
              assets,
              revisions: (r.result as Revision[]).filter((v) =>
                ids.has(v.assetId)
              )
            });
        };
      };
    });
  }
  async importProject(
    input: unknown,
    asCopy: boolean = false
  ): Promise<Project> {
    const backup = await parseBackup(input);
    if (asCopy) {
      const ids = new Map<string, string>();
      for (const id of [
        backup.project.id,
        ...backup.assets.map((a) => a.id),
        ...backup.revisions.map((r) => r.id)
      ]) {
        ids.set(id, crypto.randomUUID());
      }
      const remap = (id: string) => ids.get(id) || id;
      backup.project.id = remap(backup.project.id);
      backup.assets.forEach((a) => {
        a.id = remap(a.id);
        a.projectId = remap(a.projectId);
        a.headRevisionId = remap(a.headRevisionId);
        a.approvedRevisionId = a.approvedRevisionId
          ? remap(a.approvedRevisionId)
          : null;
      });
      for (const r of backup.revisions) {
        r.id = remap(r.id);
        r.assetId = remap(r.assetId);
        r.parentId = r.parentId ? remap(r.parentId) : null;
        const document = JSON.parse(r.document);
        const mapping = readMapping(document.piskel.voxelPreview);
        if (mapping) {
          for (const face of FACES) {
            const source = mapping.faces[face];
            if (source.kind === "revision") {
              source.assetId = remap(source.assetId);
              source.revisionId = remap(source.revisionId);
            }
          }
          document.piskel.voxelPreview = mapping;
          r.document = JSON.stringify(document);
          r.digest = await snapshotDigest(r.document, r.png, r.pixels);
        }
      }
    }
    return this.transact("readwrite", (tx, out, fail) => {
      const rows: [string, { id: string }][] = [
        ["projects", backup.project],
        ...backup.assets.map((a) => ["assets", a] as [string, Asset]),
        ...backup.revisions.map((r) => ["revisions", r] as [string, Revision])
      ];
      let remaining = rows.length;
      for (const [store, row] of rows) {
        const req = tx.objectStore(store).get(row.id);
        req.onsuccess = () => {
          if (req.result) {
            fail(new LibraryError("collision"));
            return;
          }
          if (--remaining === 0) {
            for (const [name, v] of rows) {
              tx.objectStore(name).add(v);
            }
            out(backup.project);
          }
        };
      }
    });
  }
}
