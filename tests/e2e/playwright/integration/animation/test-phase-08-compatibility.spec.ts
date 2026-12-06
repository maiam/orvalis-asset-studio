import { readFile, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import AdmZip from "adm-zip";
import { PNG } from "pngjs";
import {
  assertCurrentLayer,
  assertSpriteSize,
  clickTool,
  downloadPiskelFile,
  drawAtPixel,
  getLayerItems,
  getPixelColor,
  importPiskelFile,
  redo,
  selectFrame,
  setPrimaryColor,
  undo,
  waitForEditorReady
} from "../../testutils";

const DEMOS = "/?lang=en&rig=demo&animation=demo";
const BEFORE_RASTER = 0xff6031d7;
const EDITED_PIXEL = 0xffff2100;
const GOLD_GLOVE = 0xff4eceff;

const snapshot = (page: Page) =>
  page.evaluate(() => {
    const doc = window.pskl.app.piskelController.getPiskel();
    return {
      layers: doc.getLayers().map((layer) => ({
        name: layer.getName(),
        frames: layer.getFrames().map((frame) => Array.from(frame.pixels))
      })),
      rig: doc.articulationRig ?? null,
      cycles: doc.animationCycles ?? null
    };
  });

test("original pixels, edited poses and cycle metadata survive undo, .piskel, Library and ZIP", async ({
  page
}) => {
  await page.goto(DEMOS);
  await waitForEditorReady(page);
  await clickTool(page, "tool-pen");
  await setPrimaryColor(page, "#d73160");
  await drawAtPixel(page, 1, 1);
  const original = await snapshot(page);
  expect(original.layers[0].frames[0][33]).toBe(BEFORE_RASTER);

  await page.locator("#studio-rig-open").click();
  await page.locator("#rig-raise-arm").click();
  await page.locator("#rig-bake").click();
  await expect(page.locator("#rig-status")).toContainText("Two frames added");
  await page.locator("#rig-close").click();
  const baked = await snapshot(page);
  expect(baked.layers).toHaveLength(2);
  expect(baked.layers[0].frames[0]).toEqual(original.layers[0].frames[0]);
  expect(baked.layers[1].frames[1][22 * 32 + 20]).toBe(GOLD_GLOVE);
  expect(baked.layers[1].frames[2][13 * 32 + 29]).toBe(GOLD_GLOVE);
  await undo(page);
  await expect.poll(() => snapshot(page)).toEqual(original);
  await page.waitForTimeout(100);
  await redo(page);
  await expect.poll(() => snapshot(page)).toEqual(baked);

  await getLayerItems(page).first().click();
  await assertCurrentLayer(page, 1);
  await selectFrame(page, 2);
  await setPrimaryColor(page, "#0021ff");
  await drawAtPixel(page, 1, 1);
  const edited = await snapshot(page);
  const expected = structuredClone(baked);
  expected.layers[1].frames[2][33] = EDITED_PIXEL;
  expect(edited).toEqual(expected);
  await undo(page);
  await expect.poll(() => snapshot(page)).toEqual(baked);
  await page.waitForTimeout(100);
  await redo(page);
  await expect.poll(() => snapshot(page)).toEqual(edited);

  await page.locator("#studio-cycle-open").click();
  await page.locator("#cycle-name").fill("Wave");
  await page.locator("#cycle-frames").fill("2:250, 3:350@16:30");
  await page.locator("#cycle-save").click();
  await expect(page.locator("#cycle-status")).toContainText("Cycle saved");
  await page.locator("#cycle-close").click();
  const modern = await snapshot(page);
  const file = await downloadPiskelFile(page);
  // Replace with a real upstream file, not a file written by the current serializer.
  await importPiskelFile(
    page,
    "misc/gif-tests/low-colors-with-transparency.piskel"
  );
  await assertSpriteSize(page, 60, 60);
  const legacy = await snapshot(page);
  expect(legacy.layers[0].frames).toHaveLength(2);
  expect(legacy.layers[0].frames.flat().some((p) => p !== 0)).toBe(true);
  expect([legacy.rig, legacy.cycles]).toEqual([null, null]);
  await page.locator("#studio-cycle-open").click();
  await expect(page.locator("#cycle-export")).toBeDisabled();
  await page.locator("#cycle-close").click();

  await importPiskelFile(page, file);
  await expect.poll(() => snapshot(page)).toEqual(modern);
  const library = page.locator("#studio-library");
  await page.locator("#studio-library-open").click();
  await expect(library).not.toHaveAttribute("aria-busy", "true");
  await page.locator("#library-project-name").fill("Phase 08");
  await page.locator("#library-create-project").click();
  await expect(page.locator("#library-message")).toContainText(
    "Project created"
  );
  await page.locator("#library-name").fill("Edited wave");
  await page.locator("#library-save-new").click();
  await expect(page.locator("#library-message")).toContainText(
    "Revision saved"
  );
  await page.reload();
  await waitForEditorReady(page);
  await page.locator("#studio-library-open").click();
  await page
    .locator(".library-asset")
    .filter({ hasText: "Edited wave" })
    .click();
  await page.locator("#library-open-asset").click();
  await expect(library).not.toBeVisible();
  await expect.poll(() => snapshot(page)).toEqual(modern);

  await page.locator("#studio-cycle-open").click();
  const pending = page.waitForEvent("download");
  await page.locator("#cycle-export").click();
  const archive = new AdmZip(await readFile(await (await pending).path()));
  const manifest = JSON.parse(archive.readAsText("animation.json"));
  expect(manifest.frames.map((f) => f.sourceFrame)).toEqual([1, 2]);
  expect(manifest.cycles[0].steps.map((s) => [s.durationMs, s.pivot])).toEqual([
    [250, { x: 16, y: 32 }],
    [350, { x: 16, y: 30 }]
  ]);
  const image = PNG.sync.read(archive.readFile(manifest.image.file)!);
  const pixel = (index: number, x: number, y: number) => {
    const layer = manifest.frames[index].rect;
    return image.data.readUInt32LE(
      ((layer.y + y) * image.width + layer.x + x) * 4
    );
  };
  expect(pixel(0, 1, 1)).toBe(0);
  expect(pixel(1, 1, 1)).toBe(EDITED_PIXEL);
  expect(pixel(1, 29, 13)).toBe(GOLD_GLOVE);
});

const grid = [
  ["#ff0000", "TRANSPARENT"],
  ["TRANSPARENT", "#000000"]
];
for (const version of [0, 1]) {
  test(`legacy .piskel v${version} imports with exact colors and without animation metadata`, async ({
    page
  }, info) => {
    const nativePath = info.outputPath(`legacy-v${version}.piskel`);
    const value =
      version === 0
        ? [grid]
        : {
            modelVersion: 1,
            piskel: {
              width: 2,
              height: 2,
              layers: [
                JSON.stringify({
                  name: "Legacy",
                  frames: [JSON.stringify(grid)]
                })
              ]
            }
          };
    await writeFile(nativePath, JSON.stringify(value));
    await page.goto(DEMOS);
    await waitForEditorReady(page);
    await importPiskelFile(page, nativePath);
    await assertSpriteSize(page, 2, 2);
    expect(await getPixelColor(page, 0, 0)).toBe(0xff0000ff);
    expect(await getPixelColor(page, 0, 1)).toBe(0);
    expect(await getPixelColor(page, 1, 1)).toBe(0xff000000);
    const legacy = await snapshot(page);
    expect([legacy.rig, legacy.cycles]).toEqual([null, null]);
  });
}
