import { devices, expect, test, type Page } from "@playwright/test";
import {
  drawAtPixel,
  setPrimaryColor,
  waitForEditorReady
} from "../../testutils";

const dialogSelector = "#original-sprites-dialog";
const cardSelector = "[data-sprite-id]";

async function openCatalog(page: Page) {
  const toggle = page.locator("#studio-files-toggle");
  if ((await toggle.getAttribute("aria-expanded")) === "false") {
    await toggle.click();
  }
  await page.locator("#original-sprites-open").click();
  await expect(page.locator(dialogSelector)).toBeVisible();
}

async function frame(page: Page, sprite?: string) {
  return page.evaluate(async (url) => {
    const img = new Image();
    img.src = url ?? window.pskl.app.getFirstFrameAsPng();
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(img, 0, 0);
    return Array.from(context.getImageData(0, 0, img.width, img.height).data);
  }, sprite);
}

test("catalog is opt-in, searchable and imports the exact chest pixels offline", async ({
  page,
  context
}) => {
  await page.goto("/?lang=pt-BR");
  await waitForEditorReady(page);
  await expect(page.locator("#original-sprites-open")).toHaveCount(0);
  await page.goto("/?sprites=demo&lang=pt-BR");
  await waitForEditorReady(page);
  await context.setOffline(true);
  await openCatalog(page);

  const cards = page.locator(cardSelector);
  const search = page.getByRole("searchbox", { name: "Pesquisar sprites" });
  await expect(cards).toHaveCount(6);
  await search.fill("quimera");
  await expect(page.getByRole("status")).toContainText("Nenhum sprite encontrado.");
  await search.fill("BAU ferragens");
  await expect(cards).toHaveCount(1);
  const thumb = await cards.locator("img").getAttribute("src");
  const original = await frame(page, thumb!);
  expect(original).toHaveLength(32 * 32 * 4);
  expect(original.filter((_, i) => i % 4 === 3)).toContain(0);
  await cards.getByRole("button", { name: "Abrir no editor Baú de ferragens" }).click();
  await expect(page.locator(dialogSelector)).not.toBeVisible();
  expect(await frame(page)).toEqual(original);
  expect(await page.evaluate(() => window.pskl.app.savedStatusService.isDirty())).toBe(true);
});

test("canceling preserves unsaved pixels; opening a sprite detaches the prior saved revision", async ({
  page
}) => {
  await page.goto("/?sprites=demo&lang=en");
  await waitForEditorReady(page);
  await page.locator("#studio-library-open").click();
  await expect(page.locator("#studio-library")).not.toHaveAttribute("aria-busy", "true");
  await page.locator("#library-project-name").fill("Village test");
  await page.locator("#library-create-project").click();
  await expect(page.locator("#library-message")).toContainText("Project created");
  await page.locator("#library-name").fill("Do not replace");
  await page.locator("#library-save-new").click();
  await expect(page.locator("#library-message")).toContainText("Revision saved");
  await page.locator("#library-close").click();
  await setPrimaryColor(page, "#ed124a");
  await drawAtPixel(page, 0, 0);
  const edited = await frame(page);

  await openCatalog(page);
  const action = page.getByRole("button", { name: "Open in editor Dock lantern" });
  const declined = page.waitForEvent("dialog").then((prompt) => prompt.dismiss());
  await action.click();
  await declined;
  await expect(page.locator(dialogSelector)).not.toHaveAttribute("aria-busy", "true");
  await expect(page.locator(dialogSelector)).toBeVisible();
  expect(await frame(page)).toEqual(edited);

  const accepted = page.waitForEvent("dialog").then((prompt) => prompt.accept());
  await action.click();
  await accepted;
  await expect(page.locator(dialogSelector)).not.toBeVisible();
  await page.locator("#studio-library-open").click();
  await expect(page.locator("#library-save")).toBeDisabled();
  await expect(page.locator(".library-asset")).toHaveCount(1);
  await expect(page.locator(".library-asset")).toContainText("Do not replace");
});

test.describe("touch layout at iPhone viewport (Chromium)", () => {
  const { viewport, isMobile, hasTouch, deviceScaleFactor } = devices["iPhone 13"];
  test.use({ viewport, isMobile, hasTouch, deviceScaleFactor });
  test("all cards fit the scrollable dialog and can be opened by touch", async ({ page }) => {
    await page.goto("/?sprites=demo&lang=pt-BR");
    await waitForEditorReady(page);
    const toggle = page.locator("#studio-files-toggle");
    await toggle.tap();
    await page.locator("#original-sprites-open").tap();
    const modal = page.locator(dialogSelector);
    await expect(modal).toBeVisible();
    await expect(page.locator(cardSelector)).toHaveCount(6);
    expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole("button", { name: "Abrir no editor Framboesas do vale" }).tap();
    await expect(modal).not.toBeVisible();
    expect(await frame(page)).toHaveLength(32 * 32 * 4);
  });
});
