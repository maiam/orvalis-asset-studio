import { PiskelController } from "@/controller/piskel/PiskelController";
import { PublicPiskelController } from "@/controller/piskel/PublicPiskelController";
import { Frame } from "@/model/Frame";
import { Layer } from "@/model/Layer";
import { Piskel } from "@/model/Piskel";
import { Descriptor } from "@/model/piskel/Descriptor";
import { createCommandApi } from "@/studio/commands/CommandApi";
import { expect, it } from "vitest";
import { commandQuickStart } from "./fixtures/commandQuickStart";

it("runs the documented quick start against a disposable editor and negotiates versions", async () => {
  const doc = Piskel.fromLayers(
    [Layer.fromFrames("Initial", [new Frame(1, 1)])],
    12,
    new Descriptor("Fixture", "")
  );
  const editor = new PublicPiskelController(new PiskelController(doc));
  const api = createCommandApi(editor, { canReplaceDocument: () => true });
  const result = await commandQuickStart(api);
  expect(result.capabilities).toMatchObject({
    version: 1,
    requestId: "cap",
    ok: true,
    result: {
      versions: [1],
      commands: expect.arrayContaining(["createAsset", "setPixel"]),
      library: false,
      history: false
    }
  });
  if (result.capabilities.ok) {
    expect(result.capabilities.result.commands).not.toContain("beginBatch");
    expect(result.capabilities.result.commands).not.toContain("saveAsset");
  }
  expect(result.unsupported).toMatchObject({
    requestId: "unsupported",
    ok: false,
    error: { code: "UNSUPPORTED_VERSION" }
  });
  expect(result.paint).toMatchObject({
    requestId: "paint",
    ok: true,
    result: { revision: 1, changed: true }
  });
  expect(editor.getWidth()).toBe(16);
  expect(editor.getCurrentFrame().getPixel(3, 5)).toBe(0x800050ff);
});
