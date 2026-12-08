import test, { expect } from "@playwright/test";
import {
  getPixelColor,
  setPrimaryColor,
  waitForCanvasRelayout
} from "../../testutils";

const ios =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1";

for (const viewport of [
  { width: 390, height: 720 },
  { width: 844, height: 390 }
]) {
  test.describe("iPhone warning at " + viewport.width + "px", () => {
    test.use({ userAgent: ios, viewport, hasTouch: true, isMobile: true });

    test("fits the warning, dismisses it by touch and draws only on the canvas", async ({
      page
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("/?lang=en");
      await expect(
        page.locator("#drawing-canvas-container canvas").first()
      ).toBeVisible();
      const dialog = page.locator("#dialog-container.unsupported-browser");
      await expect(dialog).toBeVisible();
      const bounds = await dialog.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width);
      const close = dialog.getByRole("button", { name: "Close", exact: true });
      await expect(close).toHaveJSProperty("tagName", "BUTTON");
      // A non-canvas touch must not enter the drawing controller. Observe at
      // window after the legacy app's event handlers, including native tap.
      await page.evaluate(() => {
        const state = {
          touchedUi: false,
          enteredDrawing: false,
          uiMovePrevented: false
        };
        Object.assign(window, { iphoneWarningProbe: state });
        window.addEventListener("touchstart", (event) => {
          if (
            event.target instanceof HTMLElement &&
            event.target.closest("#dialog-container")
          ) {
            state.touchedUi = true;
            state.enteredDrawing ||=
              window.pskl.app.drawingController.isClicked;
          }
        });
        window.addEventListener("touchmove", (event) => {
          if (
            event.target instanceof HTMLElement &&
            event.target.closest("#dialog-container")
          ) {
            state.uiMovePrevented ||= event.defaultPrevented;
          }
        });
      });
      await dialog.dispatchEvent("touchmove", {
        bubbles: true,
        cancelable: true
      });
      await close.tap();
      await expect(page.locator("#dialog-container-wrapper")).not.toHaveClass(
        /\bshow\b/
      );
      expect(
        await page.evaluate(() => Reflect.get(window, "iphoneWarningProbe"))
      ).toEqual({
        touchedUi: true,
        enteredDrawing: false,
        uiMovePrevented: false
      });
      expect(await getPixelColor(page, 16, 16)).toBe(0);

      if (viewport.width <= 640) {
        const files = page.locator("#studio-files-toggle");
        const properties = page.locator("#studio-properties-toggle");
        await expect(properties).toHaveAttribute("aria-expanded", "false");
        await files.tap();
        await expect(files).toHaveAttribute("aria-expanded", "true");
        await expect(page.locator("#studio-library-open")).toBeInViewport();
        await properties.tap();
        await expect(properties).toHaveAttribute("aria-expanded", "true");
        await expect(files).toHaveAttribute("aria-expanded", "false");
        await properties.tap();
        await expect(properties).toHaveAttribute("aria-expanded", "false");
      }

      await waitForCanvasRelayout(page);
      await setPrimaryColor(page, "#ff0000");
      const point = await page.evaluate(() =>
        window.pskl.app.drawingController.getScreenCoordinates(16, 16)
      );
      expect(point.x).toBeGreaterThan(0);
      expect(point.x).toBeLessThan(viewport.width);
      expect(point.y).toBeGreaterThan(0);
      expect(point.y).toBeLessThan(viewport.height);
      await page.touchscreen.tap(point.x, point.y);
      await expect.poll(() => getPixelColor(page, 16, 16)).toBe(0xff0000ff);
      expect(errors).toEqual([]);
    });
  });
}
