import { app } from "@/app";
import { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { PiskelController } from "@/controller/piskel/PiskelController";
import { Serializer } from "@/utils/serialization/Serializer";
import { Deserializer } from "@/utils/serialization/Deserializer";
import { describe, it, expect, vi } from "vitest";
import {
  FACES,
  defaultMapping,
  readMapping,
  CORNERS
} from "@/studio/voxel/Mapping";
import { VoxelRenderer } from "@/studio/voxel/Renderer";
import { documentTexture } from "@/studio/voxel/Texture";
import { NativeHistory } from "@/studio/precision/NativeHistory";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
const makeDocument = () =>
  Piskel.fromLayers([Layer.fromFrames("Base", [new Frame(2, 2)])], 12, {
    name: "Voxel",
    description: "fixture"
  });
describe("Voxel mapping and exact source pixels", () => {
  it("validates all six pinned IDs without retaining caller-owned data", () => {
    const m = defaultMapping();
    m.faces.front = {
      kind: "revision",
      assetId: "asset-1",
      revisionId: "revision-2"
    };
    const copy = readMapping(m);
    m.faces.front = { kind: "empty" };
    expect(copy?.faces.front).toEqual({
      kind: "revision",
      assetId: "asset-1",
      revisionId: "revision-2"
    });
    expect(readMapping(undefined)).toBeUndefined();
  });
  it.each([
    { version: 2, faces: {} },
    { version: 1, faces: {} },
    { ...defaultMapping(), extra: true },
    {
      ...defaultMapping(),
      faces: {
        ...defaultMapping().faces,
        front: { kind: "revision", assetId: "bad/id", revisionId: "a" }
      }
    }
  ])("rejects incompatible mappings before mutation", (m) =>
    expect(() => readMapping(m)).toThrow());
  it("preserves visible RGB and partial alpha for a single layer and composes only into a copy", () => {
    const p = makeDocument();
    p.layers[0]
      .getFrameAt(0)
      .setPixels(new Uint32Array([0x80030201, 0x00060504, 0xff090807, 0]));
    const before = p.layers[0].getFrameAt(0).pixels.slice();
    const pixels = documentTexture(p, 0);
    expect([...pixels.rgba.slice(0, 4)]).toEqual([1, 2, 3, 128]);
    expect(p.layers[0].getFrameAt(0).pixels).toEqual(before);
  });
  it("round trips the mapping through native history without touching pixels", () => {
    const p = makeDocument();
    p.voxelPreview = defaultMapping();
    p.voxelPreview.faces.back = {
      kind: "revision",
      assetId: "a",
      revisionId: "r"
    };
    NativeHistory.deserialize(NativeHistory.serialize(p), (copy) => {
      expect(copy.voxelPreview).toEqual(p.voxelPreview);
      expect(copy.layers[0].getFrameAt(0).pixels).toEqual(
        p.layers[0].getFrameAt(0).pixels
      );
    });
  });
  it("defines orthogonal outward-view faces without swapping their corner order", () => {
    expect(CORNERS.top).toEqual([
      [-1, 1, -1],
      [1, 1, -1],
      [1, 1, 1],
      [-1, 1, 1]
    ]);
    expect(CORNERS.bottom).toEqual([
      [-1, -1, 1],
      [1, -1, 1],
      [1, -1, -1],
      [-1, -1, -1]
    ]);
  });
});
it("preserves optional mapping through a real native file decoder and omits it for old files", async () => {
  const p = makeDocument();
  const previous = app.piskelController;
  app.piskelController = new PublicPiskelController(new PiskelController(p));
  try {
    expect(
      JSON.parse(Serializer.serialize(p)).piskel.voxelPreview
    ).toBeUndefined();
    p.voxelPreview = defaultMapping();
    p.voxelPreview.faces.top = {
      kind: "revision",
      assetId: "asset",
      revisionId: "revision"
    };
    const copy = await new Promise<Piskel>((resolve, reject) =>
      Deserializer.deserialize(
        JSON.parse(Serializer.serialize(p)),
        resolve,
        reject
      )
    );
    expect(copy.voxelPreview).toEqual(p.voxelPreview);
  } finally {
    app.piskelController = previous;
  }
});
it("composes layer opacity for preview without quantizing source document bytes", () => {
  const p = makeDocument();
  p.layers[0].getFrameAt(0).setPixels(new Uint32Array(4).fill(0xffff0000));
  const top = Layer.fromFrames("Top", [new Frame(2, 2)]);
  top.getFrameAt(0).setPixels(new Uint32Array(4).fill(0x800000ff));
  p.addLayer(top);
  expect([...documentTexture(p, 0).rgba.slice(0, 4)]).toEqual([
    128, 0, 127, 255
  ]);
  expect(p.layers[1].getFrameAt(0).pixels[0]).toBe(0x800000ff);
});
it("renders partial and zero alpha against an inspection background without writing source bytes", () => {
  const canvas = document.createElement("canvas");
  canvas.width = 100;
  canvas.height = 100;
  const r = new VoxelRenderer(canvas),
    gl = r.gl,
    rgba = new Uint8Array([255, 0, 0, 128, 255, 255, 0, 0]);
  r.setFace("front", { width: 2, height: 1, rgba });
  r.draw(0, 0, 0.6, false, "#0000ff", false);
  const pixel = new Uint8Array(4);
  gl.readPixels(35, 50, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  expect([...pixel]).toEqual([128, 0, 127, 255]);
  gl.readPixels(65, 50, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  expect([...pixel]).toEqual([0, 0, 255, 255]);
  expect([...rgba]).toEqual([255, 0, 0, 128, 255, 255, 0, 0]);
  r.dispose();
});
describe("Real WebGL voxel proof", () => {
  const angles: Record<string, number[]> = {
    front: [0, 0],
    back: [Math.PI, 0],
    right: [Math.PI / 2, 0],
    left: [-Math.PI / 2, 0],
    top: [0, Math.PI / 2],
    bottom: [0, -Math.PI / 2]
  };
  it.each(
    FACES
  )("renders the four asymmetric texels on %s in outside-view order", (face) => {
    const canvas = document.createElement("canvas");
    canvas.width = 100;
    canvas.height = 100;
    const renderer = new VoxelRenderer(canvas),
      gl = renderer.gl;
    for (const [index, f] of FACES.entries()) {
      renderer.setFace(f, {
        width: 2,
        height: 2,
        rgba: new Uint8Array([
          30 + index * 30,
          0,
          0,
          255,
          0,
          30 + index * 30,
          0,
          255,
          0,
          0,
          30 + index * 30,
          255,
          30 + index * 30,
          30 + index * 30,
          0,
          255
        ])
      });
    }
    renderer.draw(
      angles[face][0],
      angles[face][1],
      0.6,
      false,
      "#000000",
      false
    );
    const value = 30 + FACES.indexOf(face) * 30,
      expected = [
        [value, 0, 0, 255],
        [0, value, 0, 255],
        [0, 0, value, 255],
        [value, value, 0, 255]
      ];
    for (const [i, [x, y]] of [
      [35, 65],
      [65, 65],
      [35, 35],
      [65, 35]
    ].entries()) {
      const rgba = new Uint8Array(4);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      expect([...rgba]).toEqual(expected[i]);
    }
    expect(gl.getError()).toBe(gl.NO_ERROR);
    renderer.dispose();
  });
  it("uses NEAREST for NPOT textures, updates one face, and releases resources idempotently", () => {
    const canvas = document.createElement("canvas"),
      r = new VoxelRenderer(canvas),
      gl = r.gl,
      deleted = vi.spyOn(gl, "deleteTexture");
    const buffers = vi.spyOn(gl, "deleteBuffer"),
      programs = vi.spyOn(gl, "deleteProgram");
    const pixels = { width: 3, height: 5, rgba: new Uint8Array(60).fill(255) };
    for (const f of FACES) {
      r.setFace(f, pixels);
    }
    expect(r.resourceCount).toBe(6);
    expect(r.uploads).toBe(6);
    expect(r.setFace("front", { ...pixels, rgba: pixels.rgba.slice() })).toBe(
      false
    );
    expect(gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER)).toBe(
      gl.NEAREST
    );
    expect(gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER)).toBe(
      gl.NEAREST
    );
    const changed = pixels.rgba.slice();
    changed[0] = 0;
    r.setFace("front", { ...pixels, rgba: changed });
    expect(r.uploads).toBe(7);
    r.dispose();
    r.dispose();
    expect(r.resourceCount).toBe(0);
    expect(deleted).toHaveBeenCalledTimes(6);
    expect(buffers).toHaveBeenCalledTimes(1);
    expect(programs).toHaveBeenCalledTimes(1);
    expect(gl.getParameter(gl.CURRENT_PROGRAM)).toBeNull();
    expect(gl.getParameter(gl.ARRAY_BUFFER_BINDING)).toBeNull();
    expect(gl.getParameter(gl.TEXTURE_BINDING_2D)).toBeNull();
  });
});

it("renders a larger distinct three-block composition in the actual framebuffer", () => {
  const canvas = document.createElement("canvas");
  canvas.width = 100;
  canvas.height = 100;
  const r = new VoxelRenderer(canvas),
    gl = r.gl;
  for (const face of FACES) {
    r.setFace(face, {
      width: 1,
      height: 1,
      rgba: new Uint8Array([255, 255, 255, 255])
    });
  }
  const bounds = () => {
    const rgba = new Uint8Array(100 * 100 * 4);
    gl.readPixels(0, 0, 100, 100, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    let count = 0,
      x0 = 100,
      y0 = 100,
      x1 = 0,
      y1 = 0;
    for (let i = 0; i < 10000; i++) {
      if (rgba[i * 4]) {
        count++;
        const x = i % 100,
          y = Math.floor(i / 100);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
    return { count, width: x1 - x0, height: y1 - y0 };
  };
  r.draw(0.6, 0.4, 0.2, false, "#000000", false);
  const one = bounds();
  r.draw(0.6, 0.4, 0.2, true, "#000000", false);
  const three = bounds();
  expect(three.count).toBeGreaterThan(one.count);
  expect(three.width).toBeGreaterThan(one.width);
  expect(three.height).toBeGreaterThan(one.height);
  r.dispose();
});
