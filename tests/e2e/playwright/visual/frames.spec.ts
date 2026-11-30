import test, { expect, Page } from "@playwright/test";
import {
  assertFrameCount,
  assertSettingsDrawerOpen,
  expectVisualState,
  getAddFrameButton,
  getFrameTiles,
  moveMouseAway,
  openEditor,
  resizeSprite,
  selectFrame,
  testId,
  toggleFrameVisibility,
} from "../testutils";

const FRAME_COUNT_TO_OVERFLOW = 20;

const addFrames = async (page: Page, frameCount: number) => {
  for (let existing = 1; existing < frameCount; existing++) {
    await getAddFrameButton(page).click();
  }
  await assertFrameCount(page, frameCount);
  // Model updates precede the render loop. Wait for its final selection before
  // manually positioning the scroller, otherwise auto-follow can override it.
  await expect(getFrameTiles(page)).toHaveCount(frameCount);
  await expect(getFrameTiles(page).last()).toHaveClass(/selected/);
};

test.describe("Frames column", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test(
    "offers fewer actions on the only frame",
    { tag: ["@frames.at-least-one", "@frames.tiles"] },
    async ({ page }) => {
      await getFrameTiles(page).first().hover();

      await expectVisualState(testId(page, "frame-list"), "frames--single-hover");
    }
  );

  test(
    "shows all the looks of a tile at once",
    { tag: ["@frames.select", "@frames.tiles", "@frames.visibility"] },
    async ({ page }) => {
      await addFrames(page, 4);

      // The second tile is current, the third is hidden from the preview.
      await selectFrame(page, 1);
      await toggleFrameVisibility(page, 2);

      // Hover the last tile, to reveal its actions.
      await moveMouseAway(page);
      await getFrameTiles(page).nth(3).hover();

      await expectVisualState(testId(page, "frame-list"), "frames--tiles-packed");
    }
  );

  test(
    "shows both overflow hints in the middle of a long list",
    { tag: ["@frames.overflow"] },
    async ({ page }) => {
      await addFrames(page, FRAME_COUNT_TO_OVERFLOW);

      // Keep selection within the target viewport so a late layout notification
      // cannot auto-follow the last tile back to the far end.
      await selectFrame(page, Math.floor(FRAME_COUNT_TO_OVERFLOW / 2));
      await expect(getFrameTiles(page).nth(10)).toHaveClass(/selected/);

      // Scroll to the middle of the list.
      await page.locator("#preview-list-scroller").evaluate((scroller) => {
        scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
      });
      await expect(page.locator(".top-overflow-visible.bottom-overflow-visible")).toBeAttached();
      await moveMouseAway(page);

      await expectVisualState(testId(page, "frame-list"), "frames--overflow-both");
    }
  );

  test(
    "shows the placeholder while dragging a tile",
    { tag: ["@frames.reorder"] },
    async ({ page }) => {
      await addFrames(page, 3);

      // Hold a tile over the next one, without dropping it.
      const handle = getFrameTiles(page).nth(0).locator(".dnd-action");
      await handle.hover();
      const handleBox = (await handle.boundingBox())!;
      const targetBox = (await getFrameTiles(page).nth(1).boundingBox())!;
      await page.mouse.down();
      await page.mouse.move(targetBox.x + targetBox.width / 2, handleBox.y + handleBox.height / 2, { steps: 10 });
      await expect(page.locator(".preview-tile-drop-proxy")).toBeAttached();

      await expectVisualState(testId(page, "frame-list"), "frames--drag-placeholder");
      await page.mouse.up();
    }
  );

  for (const { name, width, height } of [
    { name: "wide", width: 64, height: 16 },
    { name: "tall", width: 16, height: 64 },
  ]) {
    test(
      `centers the thumbnail of a ${name} sprite`,
      { tag: ["@frames.tiles"] },
      async ({ page }) => {
        await resizeSprite(page, width, height);
        await assertSettingsDrawerOpen(page, false);
        await moveMouseAway(page);

        await expectVisualState(testId(page, "frame-list"), `frames--sprite-${name}`);
      }
    );
  }
});
