import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  drawAtPixel,
  setPrimaryColor,
  waitForEditorReady
} from "../../testutils";

async function library(page: Page) {
  await page.locator("#studio-library-open").click();
  await expect(page.locator("#studio-library")).not.toHaveAttribute(
    "aria-busy",
    "true"
  );
}

async function rgba(page: Page, source: string) {
  return page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return Array.from(ctx.getImageData(0, 0, image.width, image.height).data);
  }, source);
}

test("Tiny Town is opt-in and preserves RGBA and provenance through copy and restore", async ({
  page
}, testInfo) => {
  await page.goto("/?lang=en");
  await waitForEditorReady(page);
  await library(page);
  await expect(page.locator("#library-tiny-town")).toHaveCount(0);

  await page.goto("/?assets=demo&lang=en");
  await waitForEditorReady(page);
  await library(page);
  await page.getByText("Tiny Town collection (demo)", { exact: true }).click();
  const tiles = page.locator(".tiny-town-tile");
  await expect(tiles).toHaveCount(27);
  await expect(page.locator("#library-tiny-town a")).toHaveAttribute(
    "href",
    "https://kenney.nl/assets/tiny-town"
  );
  await page.locator("#tiny-town-category").selectOption("Nature");
  await expect(tiles).toHaveCount(7);
  const tree = tiles.filter({ hasText: "Round tree" });
  const png = (await tree.locator("img").getAttribute("src"))!;
  const original = await rgba(page, png);
  expect(original).toHaveLength(16 * 16 * 4);
  expect(original.filter((_, i) => i % 4 === 3)).toContain(0);
  await tree.click();
  await page.locator("#tiny-town-copy").click();
  await expect(page.locator("#library-message")).toContainText(
    "Create or select a project"
  );
  await expect(page.locator(".library-asset")).toHaveCount(0);

  await page.locator("#library-project-name").fill("Town fixture");
  await page.locator("#library-create-project").click();
  await expect(page.locator("#library-message")).toContainText(
    "Project created"
  );
  await page.locator("#tiny-town-copy").click();
  await expect(page.locator("#studio-library")).not.toBeVisible();
  const editorPng = await page.evaluate(() =>
    window.pskl.app.getFirstFrameAsPng()
  );
  expect(await rgba(page, editorPng)).toEqual(original);

  await page.reload();
  await waitForEditorReady(page);
  await library(page);
  await page
    .locator(".library-asset")
    .filter({ hasText: "Round tree" })
    .click();
  await expect(page.locator("#library-asset-source")).toContainText(
    "Kenney · Tiny Town 1.1 · CC0-1.0 · tile_0005"
  );
  await page.locator("#library-duplicate").click();
  await expect(page.locator(".library-asset")).toHaveCount(2);

  const nextDownload = page.waitForEvent("download");
  await page.locator("#library-export").click();
  const backupPath = testInfo.outputPath("tiny-town.orvalis.json");
  await (await nextDownload).saveAs(backupPath);
  const backup = JSON.parse(await readFile(backupPath, "utf8"));
  expect(backup.assets).toHaveLength(2);
  for (const asset of backup.assets) {
    expect(asset.source).toEqual({
      author: "Kenney",
      pack: "Tiny Town",
      release: "1.1",
      license: "CC0-1.0",
      url: "https://kenney.nl/assets/tiny-town",
      tile: "tile_0005"
    });
  }
  for (const revision of backup.revisions) {
    expect(revision.status).toBe("draft");
    expect(await rgba(page, revision.png)).toEqual(original);
  }
  const altered = structuredClone(backup);
  altered.assets[0].source.url = "https://example.invalid/";
  await page.locator("#library-copy").check();
  await page.locator("#library-restore").setInputFiles({
    name: "invalid.orvalis.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(altered))
  });
  await expect(page.locator("#library-message")).toContainText(
    "Invalid or damaged"
  );
  await page.locator("#library-restore").setInputFiles(backupPath);
  await expect(page.locator("#library-message")).toContainText(
    "Project restored"
  );
  await page
    .locator(".library-asset")
    .filter({ hasText: /^Round tree · Nature$/ })
    .click();
  await expect(page.locator("#library-asset-source")).toContainText(
    "tile_0005"
  );
  await page.locator("#library-open-asset").click();
  await expect(page.locator("#studio-library")).not.toBeVisible();
  expect(
    await rgba(
      page,
      await page.evaluate(() => window.pskl.app.getFirstFrameAsPng())
    )
  ).toEqual(original);

  await setPrimaryColor(page, "#ff00ff");
  await drawAtPixel(page, 0, 0);
  const edited = await rgba(
    page,
    await page.evaluate(() => window.pskl.app.getFirstFrameAsPng())
  );
  expect(edited).not.toEqual(original);
  await library(page);
  const collection = page.locator("#library-tiny-town");
  if (
    !(await collection.evaluate(
      (element) => (element as HTMLDetailsElement).open
    ))
  ) {
    await collection.locator("summary").click();
  }
  await page.locator("#tiny-town-category").selectOption("Nature");
  await tiles.filter({ hasText: "Round tree" }).click();
  const dismiss = page.waitForEvent("dialog").then((event) => event.dismiss());
  await page.locator("#tiny-town-copy").click();
  await dismiss;
  await expect(page.locator("#studio-library")).toBeVisible();
  await expect(page.locator("#studio-library")).not.toHaveAttribute(
    "aria-busy",
    "true"
  );
  await expect(page.locator(".library-asset")).toHaveCount(2);
  expect(
    await rgba(
      page,
      await page.evaluate(() => window.pskl.app.getFirstFrameAsPng())
    )
  ).toEqual(edited);
});
