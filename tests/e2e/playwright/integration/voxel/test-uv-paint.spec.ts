import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PNG } from "pngjs";
import { waitForEditorReady } from "../../testutils";

test("UV demo paints the top only, shows the cube update, exports PNG and undoes a stroke", async ({ page }) => {
  await page.goto("/?lang=en");
  await waitForEditorReady(page);
  await expect(page.locator("#studio-uv-open")).toHaveCount(0);
  await page.goto("/?lang=en&uv=demo");
  await waitForEditorReady(page);
  const signature = () => page.evaluate(() => {
    const doc = window.pskl.app.piskelController.getPiskel();
    return {
      pixels: Array.from(doc.getLayerAt(0).getFrameAt(0).pixels),
      mapping: doc.voxelPreview ?? null
    };
  });
  const original = await signature();
  await page.locator("#studio-uv-open").click();
  const cube = page.locator("#uv-cube");
  await expect(cube).toHaveAttribute("data-uploads", "6");
  const images = () => page.locator("canvas[id^='uv-face-']").evaluateAll((els) =>
    els.map((el) => Array.from((el as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, 16, 16).data))
  );
  const before = await images();
  const top = page.locator("#uv-face-top");
  await page.locator("#uv-inspect").click();
  const box = (await top.boundingBox())!;
  await top.click({ position: { x: box.width * 2.5 / 16, y: box.height * 3.5 / 16 } });
  await expect(cube).toHaveAttribute("data-uploads", "7");
  const after = await images();
  const at = (3 * 16 + 2) * 4;
  const expected = structuredClone(before);
  expected[4].splice(at, 4, 243, 207, 82, 255);
  expect(after).toEqual(expected);
  const rendered = await cube.evaluate((c: HTMLCanvasElement) => {
    const gl = c.getContext("webgl")!;
    const pixel = new Uint8Array(4);
    gl.readPixels(108, 172, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return [...pixel];
  });
  expect(rendered).toEqual([243, 207, 82, 255]);
  const pending = page.waitForEvent("download");
  await page.locator("#uv-export").click();
  const dl = await pending;
  expect(dl.suggestedFilename()).toBe("orvalis-uv-top.png");
  const png = PNG.sync.read(await readFile(await dl.path()));
  expect([png.width, png.height]).toEqual([16, 16]);
  expect(Array.from(png.data)).toEqual(after[4]);
  await page.locator("#uv-undo").click();
  expect(await images()).toEqual(before);
  await expect(cube).toHaveAttribute("data-uploads", "8");

  await page.locator("#uv-select-bottom").click();
  await expect(page.locator("#uv-select-bottom")).toHaveAttribute("aria-pressed", "true");
  expect(await images()).toEqual(before);
  const front = page.locator("#uv-face-front");
  await front.focus();
  await front.press("ArrowRight");
  await front.press("Space");
  const keyboard = await images();
  expect(keyboard[0].slice(4, 8)).toEqual([243, 207, 82, 255]);
  expect(keyboard.slice(1)).toEqual(before.slice(1));
  await page.locator("#uv-close").click();
  expect(await signature()).toEqual(original);
});

test("2D face editing still works without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const base = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof base>) {
      return String(args[0]) === "webgl" ? null : Reflect.apply(base, this, args);
    } as typeof base;
  });
  await page.goto("/?lang=en&uv=demo");
  await waitForEditorReady(page);
  await page.locator("#studio-uv-open").click();
  await expect(page.getByText("You can still paint and export faces.", { exact: false })).toBeVisible();
  const top = page.locator("#uv-face-top");
  await top.focus();
  await top.press("Space");
  await expect(page.locator("#uv-undo")).toBeEnabled();
});
