import { devices, expect, test } from "@playwright/test";
import {
  setPrimaryColor,
  waitForCanvasRelayout,
  waitForEditorReady
} from "../../testutils";

test.describe("compact touch workspace", () => {
  test.use({
    viewport: { width: 390, height: 720 },
    hasTouch: true,
    isMobile: true
  });

  test("panels do not shrink the drawing area and rotating preserves the current pixels", async ({
    page
  }) => {
    await page.goto("/?lang=en");
    await waitForEditorReady(page);
    const area = page.locator(".main-column");
    const timeline = page.getByRole("button", {
      name: "Timeline",
      exact: true
    });
    const frameList = page.locator("#preview-list-wrapper");
    const files = page.locator("#studio-files-toggle");
    const props = page.locator("#studio-properties-toggle");
    const before = (await area.boundingBox())!;
    expect(before.width).toBeGreaterThan(270);
    await expect(timeline).toHaveAttribute("aria-expanded", "false");
    await expect(frameList).not.toBeVisible();
    for (const button of [files, props, timeline]) {
      const box = (await button.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
    await files.tap();
    await expect(page.locator("#studio-library-open")).toBeInViewport();
    expect((await area.boundingBox())!.width).toBe(before.width);
    await props.tap();
    await expect(files).toHaveAttribute("aria-expanded", "false");
    await expect(props).toHaveAttribute("aria-expanded", "true");
    expect((await area.boundingBox())!.width).toBe(before.width);
    await props.tap();

    await timeline.tap();
    await expect(frameList).toBeVisible();
    expect((await area.boundingBox())!.height).toBeLessThan(before.height);
    await timeline.tap();
    await expect(frameList).not.toBeVisible();
    expect((await area.boundingBox())!.height).toBe(before.height);

    await waitForCanvasRelayout(page);
    await setPrimaryColor(page, "#ee2244");
    const point = await page.evaluate(() =>
      window.pskl.app.drawingController.getScreenCoordinates(16, 16)
    );
    const current = () =>
      page.evaluate(() => window.pskl.app.getFirstFrameAsPng());
    const blank = await current();
    await page.touchscreen.tap(point.x, point.y);
    await expect.poll(current).not.toBe(blank);
    const drawing = await current();
    await page.setViewportSize({ width: 360, height: 640 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
      )
      .toBe(true);
    await expect(page.locator("#studio-credits")).toBeInViewport();
    await page.setViewportSize({ width: 844, height: 390 });
    await waitForCanvasRelayout(page);
    await expect(timeline).toBeVisible();
    await expect(frameList).not.toBeVisible();
    expect(await current()).toBe(drawing);
    expect(
      await page.evaluate(() => window.pskl.app.savedStatusService.isDirty())
    ).toBe(true);
  });
});

test("desktop keeps the original workspace and visible timeline", async ({
  page
}) => {
  const { viewport } = devices["Desktop Chrome"];
  await page.setViewportSize(viewport!);
  await page.goto("/?lang=en");
  await waitForEditorReady(page);
  await expect(
    page.locator("#studio-mobile-timeline-toggle")
  ).not.toBeVisible();
  await expect(page.locator("#preview-list-wrapper")).toBeVisible();
  await expect(page.locator("body")).not.toHaveClass(/studio-compact-touch/);
});
