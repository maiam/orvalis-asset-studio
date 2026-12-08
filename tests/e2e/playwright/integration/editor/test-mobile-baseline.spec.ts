import { devices, expect, test } from "@playwright/test";
import { waitForEditorReady } from "../../testutils";

const iPhone = devices["iPhone 13"];
const android = devices["Pixel 7"];
const cases = [
  {
    name: "iPhone retrato",
    width: 390,
    height: 720,
    profile: iPhone,
    warn: true
  },
  {
    name: "iPhone paisagem",
    width: 844,
    height: 390,
    profile: iPhone,
    warn: true
  },
  {
    name: "Android estreito",
    width: 360,
    height: 640,
    profile: android,
    warn: false
  }
];

for (const { name, width, height, profile, warn } of cases) {
  test.describe("Mobile baseline: " + name, () => {
    test.use({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      userAgent: profile.userAgent
    });

    test("reaches the original sprite and returns from the catalog without editing", async ({
      page
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("/?sprites=demo&lang=pt-BR");
      await waitForEditorReady(page);
      const before = await page.evaluate(() =>
        window.pskl.app.getFirstFrameAsPng()
      );

      const warning = page.locator("#dialog-container.unsupported-browser");
      if (warn) {
        await expect(warning).toBeVisible();
        await warning
          .locator("button")
          .filter({ hasText: "×" })
          .or(warning.getByRole("button", { name: "Fechar", exact: true }))
          .tap();
      }
      await expect(warning).not.toBeVisible();

      const files = page.locator("#studio-files-toggle");
      if ((await files.getAttribute("aria-expanded")) === "false") {
        await files.tap();
      }
      await page.locator("#original-sprites-open").tap();
      const modal = page.locator("#original-sprites-dialog");
      await expect(modal).toBeVisible();
      await expect(modal.locator("[data-sprite-id]")).toHaveCount(6);
      await modal
        .getByRole("searchbox", { name: "Pesquisar sprites" })
        .fill("bau");
      await expect(
        modal.locator("[data-sprite-id=bau-de-ferragens]")
      ).toBeVisible();
      await expect(modal.locator("[data-sprite-id]")).toHaveCount(1);

      await modal.getByRole("button", { name: "Fechar", exact: true }).tap();
      await expect(modal).not.toBeVisible();
      await expect(page.locator("#original-sprites-open")).toBeFocused();
      expect(
        await page.evaluate(() => window.pskl.app.getFirstFrameAsPng())
      ).toBe(before);
      expect(errors).toEqual([]);
    });
  });
}
