import { NativeHistory } from "@/studio/precision/NativeHistory";
import { describe, expect, it } from "vitest";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import { FrameUtils } from "@/utils/FrameUtils";
import { ResizeUtils } from "@/utils/ResizeUtils";
import { PRESETS, parseProfile } from "@/studio/precision/Profile";
import { validateDocument } from "@/studio/precision/Validator";
import { encodePng, nativeFrame } from "@/studio/precision/NativePng";
const document = (frame: Frame) =>
  Piskel.fromLayers(
    [Layer.fromFrames("Layer", [frame])],
    7,
    new Descriptor("Tile", "Fixture")
  );
describe("Precision native RGBA", () => {
  it.each(PRESETS)("copies partial alpha exactly for preset %s", (size) => {
    const frame = new Frame(size, size);
    frame.setPixel(0, 0, 0x33123456);
    frame.setPixel(size - 1, size - 1, 0x80765432);
    const resized = FrameUtils.resize(frame, size * 2, size * 2, false);
    for (let y = 0; y < size * 2; y++) {
      for (let x = 0; x < size * 2; x++) {
        expect(resized.pixels[y * size * 2 + x]).toBe(
          frame.pixels[Math.floor(y / 2) * size + Math.floor(x / 2)]
        );
      }
    }
  });
  it("samples pixel centers when reducing and preserves metadata across layers/frames", () => {
    const f = Frame.fromPixelGrid([1, 2, 3, 4, 5, 6], 3, 2);
    expect(Array.from(FrameUtils.resize(f, 2, 1, false).pixels)).toEqual([
      4, 6
    ]);
    const p = document(f);
    p.hiddenFrames = [0];
    p.savePath = "fixture.piskel";
    p.getLayers()[0].setOpacity(0.5);
    const resized = ResizeUtils.resizePiskel(p, {
      width: 6,
      height: 4,
      resizeContent: true,
      origin: "TOPLEFT"
    });
    expect(resized.hiddenFrames).toEqual([0]);
    expect(resized.savePath).toBe("fixture.piskel");
    expect(resized.getFPS()).toBe(7);
    expect(resized.getLayers()[0].getOpacity()).toBe(0.5);
    expect(f.width).toBe(3);
  });
  it("compares exact RGBA and reports locations without changing the document", () => {
    const f = new Frame(2, 2);
    f.setPixel(1, 0, 0x33123456);
    const p = document(f),
      before = Array.from(f.pixels);
    const result = validateDocument(p, {
      size: 16,
      alpha: "binary",
      palette: ["#56341233"]
    });
    expect(result.issues.map((i) => i.rule)).toEqual(["dimensions", "alpha"]);
    expect(result.issues[1].location).toEqual({
      layer: 0,
      frame: 0,
      x: 1,
      y: 0
    });
    expect(
      validateDocument(p, { size: null, alpha: "rgba", palette: ["#563412ff"] })
        .issues[0].rule
    ).toBe("palette");
    expect(
      validateDocument(p, { size: null, alpha: "rgba", palette: ["#56341233"] })
        .valid
    ).toBe(true);
    expect(Array.from(f.pixels)).toEqual(before);
  });
  it("caps details but counts all violations", () => {
    const result = validateDocument(document(new Frame(32, 32)), {
      size: null,
      alpha: "opaque",
      palette: []
    });
    expect(result.total).toBe(1024);
    expect(result.issues.length).toBe(1000);
    expect(result.truncated).toBe(true);
  });
  it("rejects malformed profiles and normalizes palette alpha", () => {
    expect(
      parseProfile({
        size: 16,
        alpha: "rgba",
        palette: ["#FF0000", "#ff0000ff"]
      }).palette
    ).toEqual(["#ff0000ff"]);
    for (const p of [
      { size: 17, alpha: "rgba", palette: [] },
      { size: null, alpha: "unknown", palette: [] },
      { size: null, alpha: "rgba", palette: ["red"] }
    ]) {
      expect(() => parseProfile(p)).toThrow();
    }
  });
  it("exports straight RGBA and composites layer opacity only once", () => {
    const f = new Frame(2, 1);
    f.setPixel(0, 0, 0x33123456);
    const p = document(f);
    expect(Array.from(nativeFrame(p, 0))).toEqual([
      0x56, 0x34, 0x12, 0x33, 0, 0, 0, 0
    ]);
    const top = new Frame(2, 1);
    top.setPixel(0, 0, 0xff0000ff);
    const l = Layer.fromFrames("Top", [top]);
    l.setOpacity(0.5);
    p.addLayer(l);
    expect(Array.from(nativeFrame(p, 0)).slice(0, 4)).toEqual([227, 9, 3, 153]);
  });
  it("encodes multiple deflate blocks including the last and rejects malformed dimensions", async () => {
    const rgba = new Uint8Array(256 * 128 * 4);
    for (let i = 0; i < rgba.length; i++) {
      rgba[i] = (i * 37) & 255;
    }
    const blob = encodePng(256, 128, rgba),
      bytes = new Uint8Array(await blob.arrayBuffer());
    const view = new DataView(bytes.buffer),
      idatOffset = 33;
    const length = view.getUint32(idatOffset);
    const compressed = bytes.slice(idatOffset + 8, idatOffset + 8 + length);
    const stream = new Blob([compressed])
      .stream()
      .pipeThrough(new DecompressionStream("deflate"));
    const decoded = new Uint8Array(await new Response(stream).arrayBuffer());
    for (let y = 0; y < 128; y++) {
      expect(decoded[y * 1025]).toBe(0);
      expect(Array.from(decoded.slice(y * 1025 + 1, (y + 1) * 1025))).toEqual(
        Array.from(rgba.slice(y * 1024, (y + 1) * 1024))
      );
    }
    expect(() => encodePng(0, 1, new Uint8Array())).toThrow();
  });
});

describe("Native history", () => {
  it("round-trips partial alpha, opacity, hidden frames and metadata without shared buffers", () => {
    const f = new Frame(2, 1);
    f.setPixel(0, 0, 0x33123456);
    const p = document(f);
    p.hiddenFrames = [0];
    p.savePath = "Água.piskel";
    p.getLayers()[0].setOpacity(0.123456789);
    const buffer = NativeHistory.serialize(p);
    f.setPixel(0, 0, 0);
    NativeHistory.deserialize(buffer, (loaded) => {
      expect(loaded.getLayers()[0].getFrameAt(0).pixels[0]).toBe(0x33123456);
      expect(loaded.getLayers()[0].getOpacity()).toBe(0.123);
      expect(loaded.hiddenFrames).toEqual([0]);
      expect(loaded.savePath).toBe("Água.piskel");
      expect(loaded.getDescriptor()).toEqual(p.getDescriptor());
    });
  });
});
