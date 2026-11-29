import test, { expect } from '@playwright/test';
import {
  openEditor, resizeSprite, assertSpriteSize, clickTool, setPrimaryColor,
  drawAtPixel, assertColorRows, undo, redo, getAddLayerButton, getLayerItems,
  getAddFrameButton, assertFrameCount, downloadPiskelFile, importPiskelFile,
  openExportSettingsPanel, downloadPngExport, selectExportTab, testId, wait,
} from '../../testutils';

test('Fase 00: 16x16 drawing, history, layers, frames and file reopening', {
  tag: ['@drawing-tools.undo', '@layers.add', '@save-and-storage.piskel-file', '@export.png-spritesheet'],
}, async ({ page }) => {
  await openEditor(page);
  await resizeSprite(page, 16, 16);
  const empty = Array(16).fill('................');
  const red = ['R...............', ...empty.slice(1)];
  await clickTool(page, 'tool-pen');
  await setPrimaryColor(page, '#FF0000');
  await drawAtPixel(page, 0, 0);
  await assertColorRows(page, red);
  await undo(page);
  await assertColorRows(page, empty);
  // Upstream ignores successive undo/redo shortcuts within 50ms.
  await wait(100);
  await redo(page);
  await assertColorRows(page, red);
  await getAddLayerButton(page).click();
  await expect(getLayerItems(page)).toHaveCount(2);
  await getAddFrameButton(page).click();
  await assertFrameCount(page, 2);
  const saved = await downloadPiskelFile(page);
  await page.reload();
  await importPiskelFile(page, saved);
  await assertSpriteSize(page, 16, 16);
  await expect(getLayerItems(page)).toHaveCount(2);
  await assertFrameCount(page, 2);
  await assertColorRows(page, red, { layerIndex: 0, frameIndex: 0 });
  await assertColorRows(page, empty, { layerIndex: 1, frameIndex: 0 });
  await openExportSettingsPanel(page);
  await selectExportTab(page, 'png');
  await testId(page, 'png-columns-input').fill('2');
  const png = await downloadPngExport(page);
  expect(png.width).toBe(32);
  expect(png.height).toBe(16);
  expect(png.rgbaAt(0, 0)).toEqual([255, 0, 0, 255]);
  expect(png.rgbaAt(1, 0)[3]).toBe(0);
});
