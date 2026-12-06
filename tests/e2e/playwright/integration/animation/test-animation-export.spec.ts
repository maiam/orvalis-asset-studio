import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import AdmZip from "adm-zip";
import { PNG } from "pngjs";
import { waitForEditorReady } from "../../testutils";

test("an independent consumer reconstructs ordered poses and timing from the ZIP", async ({ page }) => {
  await page.goto("/?animation=demo&lang=en");
  await waitForEditorReady(page);
  await page.locator("#studio-cycle-open").click();
  await expect(page.locator("#cycle-export")).toBeDisabled();
  await page.locator("#cycle-close").click();

  const source = await page.evaluate(() => {
    const c = window.pskl.app.piskelController;
    c.addFrame();
    c.addFrame();
    const doc = c.getPiskel();
    const layer = doc.getLayerAt(0);
    const pixels = [0x80c5142a, 0xff123456, 0xff52cfef];
    for (const [index, color] of pixels.entries()) {
      const frame = layer.getFrameAt(index);
      frame.setPixels(new Uint32Array(frame.pixels.length));
      frame.setPixel(2 + index, 3 + index, color);
    }
    return { pixels, width: doc.getWidth(), height: doc.getHeight() };
  });
  await page.locator("#studio-cycle-open").click();
  await page.locator("#cycle-name").fill("Andar");
  await page.locator("#cycle-direction").selectOption("e");
  await page.locator("#cycle-pivot-x").fill("12");
  await page.locator("#cycle-pivot-y").fill("26");
  await page.locator("#cycle-frames").fill("3:90, 1:120@4:8, 3:50");
  await page.locator("#cycle-save").click();
  await page.locator("#cycle-select").selectOption({ value: "" });
  await page.locator("#cycle-name").fill("Andar");
  await page.locator("#cycle-direction").selectOption("w");
  await page.locator("#cycle-repeat").selectOption("once");
  await page.locator("#cycle-frames").fill("1:70");
  await page.locator("#cycle-save").click();
  await page.locator("#cycle-name").fill("Unsaved draft");
  const pending = page.waitForEvent("download");
  await page.locator("#cycle-export").click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("orvalis-animation.zip");
  const archive = new AdmZip(await readFile(await download.path()));
  expect(archive.getEntries().map(entry => entry.entryName).sort()).toEqual(["animation.json", "spritesheet.png"]);
  const manifest = JSON.parse(archive.readAsText("animation.json"));
  expect([manifest.format, manifest.version]).toEqual(["orvalis-animation", 1]);
  const image = PNG.sync.read(archive.readFile(manifest.image.file)!);
  expect([image.width, image.height]).toEqual([manifest.image.width, manifest.image.height]);
  expect(manifest.frames.map(frame => frame.sourceFrame)).toEqual([0, 2]);
  expect(manifest.cycles.map(cycle => [cycle.name, cycle.direction, cycle.repeat])).toEqual([
    ["Andar", "e", "loop"], ["Andar", "w", "once"]
  ]);
  // A game-side consumer only needs the two archive files; no Studio code.
  const playAt = (cycle, elapsed: number) => {
    const total = cycle.steps.reduce((sum, step) => sum + step.durationMs, 0);
    let offset = cycle.repeat === "loop" ? elapsed % total : Math.min(total - 1, elapsed);
    const step = cycle.steps.find(item => {
      if (offset < item.durationMs) return true;
      offset -= item.durationMs;
      return false;
    });
    const frame = manifest.frames[step.atlasFrame];
    const { x, y, width, height } = frame.rect;
    const rgba = Buffer.concat(Array.from({ length: height }, (_, row) => {
      const start = ((y + row) * image.width + x) * 4;
      return image.data.subarray(start, start + width * 4);
    }));
    return { frame: frame.sourceFrame, pivot: step.pivot, rgba };
  };
  for (const [elapsed, index, pivot] of [
    [0, 2, { x: 12, y: 26 }], [89, 2, { x: 12, y: 26 }],
    [90, 0, { x: 4, y: 8 }], [209, 0, { x: 4, y: 8 }],
    [210, 2, { x: 12, y: 26 }], [260, 2, { x: 12, y: 26 }]
  ] as const) {
    const actual = playAt(manifest.cycles[0], elapsed);
    const expected = Buffer.alloc(source.width * source.height * 4);
    expected.writeUInt32LE(source.pixels[index], ((3 + index) * source.width + 2 + index) * 4);
    expect(actual).toEqual({ frame: index, pivot, rgba: expected });
  }
  expect(playAt(manifest.cycles[1], 1000).frame).toBe(0);
});
