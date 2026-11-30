import { test, expect } from '@playwright/test';
import {
  openEditor, waitForEditorReady, setPiskelFromGrid, drawAtPixel,
  getFrameTiles, assertFrameCount, dragFrame, createPngFile, assertWizardStep, clickWizardNext, assertColorRows,
} from '../../testutils';

test('Portuguese default, persistent English preference and credits', async ({ page }) => {
  await page.goto('/');
  await waitForEditorReady(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('heading', { name: 'Linha do tempo' })).toBeVisible();
  await page.locator('#studio-language').selectOption('en');
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();
  await page.reload();
  await waitForEditorReady(page);
  await expect(page.locator('#studio-language')).toHaveValue('en');
  await page.getByRole('button', { name: 'Credits', exact: true }).click();
  await expect(page.locator('.studio-credits-dialog')).toBeVisible();
  await expect(page.locator('.studio-credits-dialog')).toContainText('Piskel');
  await page.keyboard.press('Escape');
  await expect(page.locator('#studio-credits')).toBeFocused();
});

test('language, panel collapse and window resize preserve pixels and document state', async ({ page }) => {
  await openEditor(page);
  await setPiskelFromGrid(page, [['R', 'T'], ['G', 'B']]);
  await drawAtPixel(page, 1, 0);
  const before = await page.evaluate(() => ({
    pixels: window.pskl.app.getFramesheetAsPng(),
    history: window.pskl.app.savedStatusService.isDirty(),
    frame: window.pskl.app.piskelController.getCurrentFrameIndex(),
    layers: window.pskl.app.piskelController.getLayers().length,
  }));
  await page.locator('#studio-language').selectOption('pt-BR');
  await page.locator('#studio-files-toggle').click();
  await page.locator('#studio-properties-toggle').click();
  await page.setViewportSize({ width: 800, height: 600 });
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => ({
    pixels: window.pskl.app.getFramesheetAsPng(),
    history: window.pskl.app.savedStatusService.isDirty(),
    frame: window.pskl.app.piskelController.getCurrentFrameIndex(),
    layers: window.pskl.app.piskelController.getLayers().length,
  }));
  expect(after).toEqual(before);
});

test('twenty-frame timeline scrolls horizontally and follows keyboard selection', async ({ page }) => {
  await openEditor(page);
  await setPiskelFromGrid(page, [['R','T'],['T','T']]);
  for (let n = 2; n <= 20; n++) {
    await page.keyboard.press('n');
    await assertFrameCount(page, n);
  }
  const scroller = page.locator('#preview-list-scroller');
  await expect(getFrameTiles(page).last()).toBeInViewport();
  expect(await scroller.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await scroller.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
  await page.evaluate(() => window.pskl.app.piskelController.setCurrentFrameIndex(0));
  await expect(getFrameTiles(page).first()).toBeInViewport();
  await dragFrame(page, 0, 2);
  await assertFrameCount(page, 20);
  await expect(getFrameTiles(page).nth(2)).toHaveClass(/selected/);
  expect(await page.evaluate(() => window.pskl.app.piskelController.getCurrentFrame().getPixel(0, 0))).toBe(0xff0000ff);
});

for (const size of [{width:1280,height:720},{width:1920,height:1080},{width:800,height:600},{width:1280,height:450}]) {
  test(`essential controls remain reachable at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await openEditor(page);
    await setPiskelFromGrid(page, [['T','T'],['T','T']]);
    await page.locator('[data-tool-id="tool-pen"]').click();
    await drawAtPixel(page, 0, 0);
    // Short windows must expose the color controls by scrolling the tool strip.
    await page.locator('.palette-wrapper .sp-replacer').first().click();
    await expect(page.locator('.sp-container:not(.sp-hidden)')).toBeInViewport({ ratio: 1 });
    await page.locator('.studio-brand').click();
    await page.locator('[data-setting="save"]').focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-test-id="save-file-download-button"]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-test-id="save-file-download-button"]')).toBeInViewport();
    await page.keyboard.press('Escape');
    await page.locator('[data-setting="import"]').click();
    await expect(page.locator('[data-test-id="import-image-button"]')).toBeVisible();
  });
}

test('local file dialog traps focus and restores it on Escape', async ({ page }) => {
  await openEditor(page);
  const trigger = page.locator('[data-studio-dialog="browse-local"]');
  await trigger.click();
  await expect(page.locator('#dialog-container')).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('.dialog-close')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await page.locator('#dialog-container').evaluate(el => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});


test('closing and immediately reopening a dialog cannot reuse stale content', async ({ page }) => {
  await openEditor(page);
  const trigger = page.locator('[data-studio-dialog="browse-local"]');
  for (let i = 0; i < 3; i++) {
    await trigger.click();
    await expect(page.locator('#dialog-container-wrapper')).toHaveClass(/show/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#dialog-container')).toBeEmpty();
    await expect(trigger).toBeFocused();
  }
});


test('file shelf imports a PNG through the existing controller in Portuguese', async ({ page }) => {
  await page.goto('/');
  await waitForEditorReady(page);
  const image = await createPngFile(page, 'cores.png', ['RG', 'B.']);
  const pending = page.waitForEvent('filechooser');
  await page.locator('[data-studio-import="image"]').click();
  const chooser = await pending;
  await chooser.setFiles({ name: image.name, mimeType: image.mimeType, buffer: Buffer.from(image.base64, 'base64') });
  await assertWizardStep(page, 'image import');
  await expect(page.locator('[name="import-type"][value="single"]')).toBeChecked();
  await page.locator('[name="smooth-resize-checkbox"]').uncheck();
  page.once('dialog', async dialog => {
    expect(dialog.message()).toContain('Isso substituirá');
    await dialog.accept();
  });
  await clickWizardNext(page);
  await expect(page.locator('#dialog-container-wrapper')).not.toHaveClass(/show/);
  await assertColorRows(page, ['RG','B.']);
});
