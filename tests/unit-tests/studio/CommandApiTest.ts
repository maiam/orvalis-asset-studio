import { Events } from "@/Events";
import { PiskelController } from "@/controller/piskel/PiskelController";
import { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import {
  createCommandApi,
  type CommandOptions
} from "@/studio/commands/CommandApi";
import { decodeDocument } from "@/studio/library/EditorBridge";
import { LibraryRepository } from "@/studio/library/Repository";
import { activateProject } from "@/studio/precision/ProjectContext";
import { generateTexture } from "@/studio/procedural/Engine";
import { defaultRecipe, rgbaDigest } from "@/studio/procedural/Recipe";
import type { Generation } from "@/studio/procedural/GenerationService";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import { describe, expect, it, vi } from "vitest";

type DocumentInfo = {
  documentId: string;
  revision: number;
  width: number;
  height: number;
  layers: { id: string }[];
  frames: { id: string }[];
};
function fixture(replace = true, options: CommandOptions = {}) {
  const original = Piskel.fromLayers(
    [Layer.fromFrames("Initial", [new Frame(2, 2)])],
    12,
    new Descriptor("Fixture", "")
  );
  const controller = new PublicPiskelController(new PiskelController(original));
  const api = createCommandApi(controller, {
    ...options,
    canReplaceDocument: () => replace
  });
  let seq = 0;
  function send(command: string, args: object = {}, version = 1) {
    return api.execute({
      version,
      requestId: "request-" + ++seq,
      command,
      args
    });
  }
  async function data(
    command: string,
    args: object = {}
  ): Promise<DocumentInfo> {
    const response = await send(command, args);
    if (!response.ok) {
      throw new Error(response.error.code);
    }
    const { documentId, revision, width, height, layers, frames } =
      response.result;
    function ids(items: unknown): { id: string }[] {
      if (!Array.isArray(items)) {
        throw new Error("Expected document handles");
      }
      return items.map((item: unknown) => {
        if (
          typeof item !== "object" ||
          item === null ||
          !("id" in item) ||
          typeof item.id !== "string"
        ) {
          throw new Error("Expected an opaque ID");
        }
        return { id: item.id };
      });
    }
    if (
      typeof documentId !== "string" ||
      typeof revision !== "number" ||
      typeof width !== "number" ||
      typeof height !== "number"
    ) {
      throw new Error("Expected document descriptor");
    }
    return {
      documentId,
      revision,
      width,
      height,
      layers: ids(layers),
      frames: ids(frames)
    };
  }
  async function draft(): Promise<DocumentInfo> {
    const current = await data("getDocument");
    return data("createAsset", {
      name: "Tile",
      width: 16,
      height: 16,
      replaceDocument: edit(current)
    });
  }
  return { api, controller, original, send, data, draft };
}
function edit(info: DocumentInfo) {
  return { documentId: info.documentId, expectedRevision: info.revision };
}
function target(info: DocumentInfo, layer = 0, frame = 0) {
  return {
    ...edit(info),
    layerId: info.layers[layer].id,
    frameId: info.frames[frame].id
  };
}

describe("Internal command API", () => {
  it("negotiates versions and advertises only the available commands", async () => {
    const { api, send, controller } = fixture();
    expect(createCommandApi(controller)).toBe(api);
    expect(await send("capabilities", {}, 2)).toMatchObject({
      version: 1,
      ok: true,
      result: {
        versions: [1],
        commands: expect.arrayContaining([
          "createAsset",
          "setPixel",
          "fillRectangle"
        ]),
        library: false,
        worker: true
      }
    });
    expect(await send("getDocument", {}, 2)).toMatchObject({
      ok: false,
      error: { code: "UNSUPPORTED_VERSION" }
    });
    expect(await send("beginBatch")).toMatchObject({
      ok: false,
      error: { code: "UNKNOWN_COMMAND" }
    });
    expect(await api.execute({ command: "getDocument" })).toMatchObject({
      ok: false,
      requestId: null,
      error: { code: "INVALID_REQUEST" }
    });
  });

  it("cannot replace the active document without explicit matching state and host approval", async () => {
    const { original, controller, send, data } = fixture(false);
    const info = await data("getDocument");
    const args = { name: "Tile", width: 16, height: 16 };
    expect(await send("createAsset", args)).toMatchObject({
      ok: false,
      error: { code: "STALE_DOCUMENT" }
    });
    expect(
      await send("createAsset", { ...args, replaceDocument: edit(info) })
    ).toMatchObject({ ok: false, error: { code: "UNAVAILABLE" } });
    expect(await send("createAsset", { ...args, width: 4097 })).toMatchObject({
      ok: false,
      error: { code: "LIMIT_EXCEEDED" }
    });
    expect(controller.getPiskel()).toBe(original);
  });

  it("creates a 16×16 draft and publishes exact RGBA, without a history event for no-op", async () => {
    const { controller, draft, send } = fixture();
    const info = await draft();
    expect(info).toMatchObject({ width: 16, height: 16, revision: 0 });
    expect(info.layers).toHaveLength(1);
    expect(info.frames).toHaveLength(1);
    const publish = vi.spyOn($, "publish");
    const args = { ...target(info), x: 3, y: 5, rgba: [255, 80, 0, 128] };
    expect(await send("setPixel", args)).toMatchObject({
      ok: true,
      result: { changed: true, revision: 1 }
    });
    expect(controller.getCurrentFrame().getPixel(3, 5)).toBe(0x800050ff);
    expect(controller.getCurrentFrame().getPixel(4, 5)).toBe(0);
    expect(
      await send("setPixel", { ...args, expectedRevision: 1 })
    ).toMatchObject({ ok: true, result: { changed: false, revision: 1 } });
    expect(
      publish.mock.calls.filter(([event]) => event === Events.PISKEL_SAVE_STATE)
    ).toHaveLength(1);
  });

  it("preserves stable IDs through appends and keeps frames synchronized across layers", async () => {
    const { controller, draft, send, data } = fixture();
    const initial = await draft();
    expect(await send("createFrame", edit(initial))).toMatchObject({
      ok: true,
      result: { revision: 1 }
    });
    const oneLayer = await data("getDocument");
    expect(
      await send("createLayer", { ...edit(oneLayer), name: "Detail" })
    ).toMatchObject({ ok: true, result: { revision: 2 } });
    const current = await data("getDocument");
    expect(current.layers[0]).toEqual(initial.layers[0]);
    expect(current.frames[0]).toEqual(initial.frames[0]);
    expect(current.frames[1]).toEqual(oneLayer.frames[1]);
    expect(
      controller.getLayers().map((layer) => layer.getFrames().length)
    ).toEqual([2, 2]);
    const rect = { x: 14, y: 14, width: 2, height: 2 };
    expect(
      await send("fillRectangle", {
        ...target(current, 1, 1),
        rect,
        rgba: [1, 2, 3, 128]
      })
    ).toMatchObject({ ok: true, result: { revision: 3 } });
    expect(
      await send("replaceColor", {
        ...target(current, 1, 1),
        expectedRevision: 3,
        from: [1, 2, 3, 128],
        to: [4, 5, 6, 128]
      })
    ).toMatchObject({ ok: true, result: { revision: 4 } });
    expect(
      await send("setAlpha", {
        ...target(current, 1, 1),
        expectedRevision: 4,
        rect,
        alpha: 0
      })
    ).toMatchObject({ ok: true, result: { revision: 5 } });
    const updated = controller.getLayerAt(1).getFrameAt(1);
    expect(updated.getPixel(15, 15)).toBe(0x00060504);
    expect(updated.getPixel(13, 15)).toBe(0);
    expect(controller.getLayerAt(0).getFrameAt(1).getPixel(15, 15)).toBe(0);
  });

  it("rejects invalid, stale or foreign edits without changing bytes or sending history events", async () => {
    const { controller, draft, send, data } = fixture();
    const info = await draft();
    const publish = vi.spyOn($, "publish");
    const before = NativeHistory.serialize(controller.getPiskel());
    const args = { ...target(info), x: 0, y: 0, rgba: [1, 2, 3, 4] };
    expect(await send("setPixel", { ...args, x: -1 })).toMatchObject({
      ok: false,
      error: { code: "OUT_OF_BOUNDS" }
    });
    expect(
      await send("setPixel", { ...args, rgba: [1, 2, 3, 256] })
    ).toMatchObject({ ok: false, error: { code: "INVALID_ARGUMENT" } });
    expect(await send("setPixel", { ...args, bonus: true })).toMatchObject({
      ok: false,
      error: { code: "INVALID_ARGUMENT" }
    });
    expect(await send("setPixel", { ...args, frameId: "wrong" })).toMatchObject(
      { ok: false, error: { code: "NOT_FOUND" } }
    );
    expect(
      await send("fillRectangle", {
        ...target(info),
        rect: { x: 14, y: 14, width: 3, height: 2 },
        rgba: [1, 2, 3, 255]
      })
    ).toMatchObject({ ok: false, error: { code: "OUT_OF_BOUNDS" } });
    expect(NativeHistory.serialize(controller.getPiskel())).toEqual(before);
    expect(
      publish.mock.calls.filter(([event]) => event === Events.PISKEL_SAVE_STATE)
    ).toHaveLength(0);

    // A real tool edit modifies the Frame outside the API.
    controller.getCurrentFrame().setPixel(6, 7, 0xff0000ff);
    expect(await send("setPixel", args)).toMatchObject({
      ok: false,
      error: { code: "STALE_DOCUMENT" }
    });
    expect(controller.getCurrentFrame().getPixel(6, 7)).toBe(0xff0000ff);
    const current = await data("getDocument");
    const request = { ...target(current), x: 0, y: 0, rgba: [1, 2, 3, 4] };
    const [first, stale] = await Promise.all([
      send("setPixel", request),
      send("setPixel", { ...request, x: 1 })
    ]);
    expect(first.ok).toBe(true);
    expect(stale).toMatchObject({
      ok: false,
      error: { code: "STALE_DOCUMENT" }
    });
    expect(controller.getCurrentFrame().getPixel(1, 0)).toBe(0);
  });
});

describe("Command integrations", () => {
  it("applies a real worker recipe using the working palette, validates and exports and saves the same pixels", async () => {
    const repo = new LibraryRepository(
      "orvalis-command-pipeline-" + crypto.randomUUID()
    );
    try {
      const project = await repo.createProject("Pipeline", "orvalis");
      const { controller, draft, send } = fixture(true, { library: repo });
      const info = await draft();
      expect(
        await send("setPalette", {
          ...edit(info),
          palette: [
            [255, 0, 0, 255],
            [0, 255, 0, 255],
            [255, 0, 0, 255]
          ]
        })
      ).toMatchObject({
        ok: true,
        result: { revision: 1, palette: ["#ff0000ff", "#00ff00ff"] }
      });
      expect(
        await send("setPalette", {
          ...edit(info),
          expectedRevision: 1,
          palette: [
            [255, 0, 0, 255],
            [0, 255, 0, 255]
          ]
        })
      ).toMatchObject({ ok: true, result: { revision: 1, changed: false } });
      const recipe = { ...defaultRecipe("stone", 16), palette: [] };
      const generation = await send("generateTexture", {
        ...target(info),
        expectedRevision: 1,
        recipe,
        mode: "replace",
        x: 0,
        y: 0
      });
      const expected = generateTexture({
        ...recipe,
        palette: ["#ff0000ff", "#00ff00ff"]
      });
      expect(generation).toMatchObject({
        ok: true,
        result: {
          revision: 2,
          provenance: {
            rgbaHash: await rgbaDigest(expected.rgba),
            target: {
              layerId: info.layers[0].id,
              frameId: info.frames[0].id,
              x: 0,
              y: 0,
              size: 16
            }
          }
        }
      });
      expect(controller.getPiskel().proceduralRecipes).toHaveLength(1);
      expect(
        await send("validateAsset", { ...edit(info), expectedRevision: 2 })
      ).toMatchObject({ ok: true, result: { valid: true, revision: 2 } });
      const png = await send("exportPNG", {
        ...edit(info),
        expectedRevision: 2,
        frameId: info.frames[0].id
      });
      if (!png.ok || typeof png.result.base64 !== "string") {
        throw new Error("Expected PNG bytes");
      }
      expect(png.result).toMatchObject({
        mimeType: "image/png",
        width: 16,
        height: 16,
        revision: 2
      });
      const file = Uint8Array.from(atob(png.result.base64), (c) =>
        c.charCodeAt(0)
      );
      expect([...file.slice(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      const header = new DataView(file.buffer);
      expect([header.getUint32(16), header.getUint32(20)]).toEqual([16, 16]);
      // The current native encoder emits a single IDAT chunk with filter zero.
      const compressed = file.slice(41, 41 + header.getUint32(33));
      const decoded = new Uint8Array(
        await new Response(
          new Blob([compressed])
            .stream()
            .pipeThrough(new DecompressionStream("deflate"))
        ).arrayBuffer()
      );
      const rgba = new Uint8Array(16 * 16 * 4);
      for (let y = 0; y < 16; y++) {
        expect(decoded[y * 65]).toBe(0);
        rgba.set(decoded.subarray(y * 65 + 1, (y + 1) * 65), y * 64);
      }
      expect(rgba).toEqual(expected.rgba);
      const saved = await send("saveAsset", {
        ...edit(info),
        expectedRevision: 2,
        projectId: project.id,
        destination: { mode: "new", name: "Tile", category: "materials" }
      });
      if (!saved.ok || typeof saved.result.assetId !== "string") {
        throw new Error("Expected a saved procedural asset");
      }
      const [revision] = (await repo.load(saved.result.assetId)).revisions;
      const restored = await decodeDocument(revision.document, revision.pixels);
      const savedPixels = restored.getLayerAt(0).getFrameAt(0).getPixels();
      const savedRgba = Uint8Array.from(
        { length: savedPixels.length * 4 },
        (_, i) => (savedPixels[Math.floor(i / 4)] >>> ((i % 4) * 8)) & 255
      );
      expect(savedRgba).toEqual(rgba);
      expect(restored.proceduralRecipes[0].rgbaHash).toBe(
        await rgbaDigest(rgba)
      );
    } finally {
      await repo.close();
      indexedDB.deleteDatabase(repo.databaseName);
    }
  });

  it("checks profile rules without changing the image, and rejects obsolete worker results", async () => {
    const repo = new LibraryRepository(
      "orvalis-command-profile-test-" + crypto.randomUUID()
    );
    try {
      const project = await repo.createProject("Profile test", "orvalis");
      activateProject({
        ...project,
        profile: { size: 16, alpha: "opaque", palette: ["#000000ff"] }
      });
      let start: (() => void) | undefined;
      const started = new Promise<void>((resolve) => {
        start = resolve;
      });
      let deliver: ((generation: Generation) => void) | undefined;
      const pending = new Promise<Generation>((resolve) => {
        deliver = resolve;
      });
      const { controller, draft, send } = fixture(true, {
        generation: {
          generate: () => {
            start?.();
            return pending;
          }
        }
      });
      const info = await draft();
      expect(
        await send("setPalette", { ...edit(info), palette: [[255, 0, 0, 128]] })
      ).toMatchObject({ ok: false, error: { code: "INVALID_ARGUMENT" } });
      expect(await send("validateAsset", edit(info))).toMatchObject({
        ok: true,
        result: { valid: false, revision: 0 }
      });
      const recipe = { ...defaultRecipe("stone", 16), palette: ["#000000ff"] };
      expect(
        await send("generateTexture", {
          ...target(info),
          mode: "replace",
          recipe,
          x: 1,
          y: 0
        })
      ).toMatchObject({ ok: false, error: { code: "OUT_OF_BOUNDS" } });
      const work = send("generateTexture", {
        ...target(info),
        mode: "replace",
        recipe,
        x: 0,
        y: 0
      });
      await started;
      controller.getCurrentFrame().setPixel(1, 1, 0xff0000ff);
      deliver?.({ ...generateTexture(recipe), elapsed: 0 });
      expect(await work).toMatchObject({
        ok: false,
        error: { code: "STALE_DOCUMENT" }
      });
      expect(controller.getCurrentFrame().getPixel(1, 1)).toBe(0xff0000ff);
      expect(controller.getPiskel().proceduralRecipes).toEqual([]);
    } finally {
      activateProject(undefined);
      await repo.close();
      indexedDB.deleteDatabase(repo.databaseName);
    }
  });

  it("stores exact pixels as draft revisions only in the explicit project and rejects conflicting saves", async () => {
    const repo = new LibraryRepository(
      "orvalis-command-library-test-" + crypto.randomUUID()
    );
    try {
      const one = await repo.createProject("Command fixtures", "orvalis"),
        two = await repo.createProject("Other project", "mundoblocos");
      const { draft, send } = fixture(true, { library: repo });
      expect(await send("capabilities")).toMatchObject({
        ok: true,
        result: {
          library: true,
          commands: expect.arrayContaining(["saveAsset"])
        }
      });
      const info = await draft();
      expect(
        await send("setPixel", {
          ...target(info),
          x: 2,
          y: 3,
          rgba: [7, 8, 9, 11]
        })
      ).toMatchObject({ ok: true });
      const save = await send("saveAsset", {
        ...edit(info),
        expectedRevision: 1,
        projectId: one.id,
        destination: { mode: "new", name: "Tile", category: "test" }
      });
      if (!save.ok || typeof save.result.assetId !== "string") {
        throw new Error("Expected saved asset: " + JSON.stringify(save));
      }
      const assetId = save.result.assetId;
      const first = await repo.load(assetId);
      expect(save.result).toMatchObject({
        assetVersion: 1,
        revisionId: first.revisions[0].id,
        digest: first.revisions[0].digest
      });
      const restored = await decodeDocument(
        first.revisions[0].document,
        first.revisions[0].pixels
      );
      expect(restored.getLayerAt(0).getFrameAt(0).getPixel(2, 3)).toBe(
        0x0b090807
      );
      const destination = {
        mode: "revision",
        assetId,
        expectedAssetVersion: 1
      };
      expect(
        await send("saveAsset", {
          ...edit(info),
          expectedRevision: 1,
          projectId: two.id,
          destination
        })
      ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
      expect(
        await send("saveAsset", {
          ...edit(info),
          expectedRevision: 1,
          projectId: one.id,
          destination
        })
      ).toMatchObject({ ok: true, result: { assetVersion: 2 } });
      expect(
        await send("saveAsset", {
          ...edit(info),
          expectedRevision: 1,
          projectId: one.id,
          destination
        })
      ).toMatchObject({ ok: false, error: { code: "LIBRARY_CONFLICT" } });
      const final = await repo.load(assetId);
      expect(final.asset.approvedRevisionId).toBeNull();
      expect(final.revisions.map((r) => [r.status, r.parentId])).toEqual([
        ["draft", null],
        ["draft", first.revisions[0].id]
      ]);
      expect(await repo.assets(two.id)).toEqual([]);
    } finally {
      await repo.close();
      indexedDB.deleteDatabase(repo.databaseName);
    }
  });
});
