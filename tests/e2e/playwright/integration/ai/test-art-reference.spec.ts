import test, { expect } from '@playwright/test';
import fs from 'node:fs/promises';
import PNG from 'png-ts';
import { openEditor, waitForEditorReady } from '../../testutils';

test('art reference demo is opt-in', async ({ page }) => {
  await openEditor(page);
  await expect(page.locator('#studio-reference-demo-open')).toHaveCount(0);
});

test('reference preview, downloads and discard leave the real document untouched', async ({ page }) => {
  await page.goto('/?ai-preview=demo&lang=pt-BR');
  await waitForEditorReady(page);
  const snapshot = () => page.evaluate(() => {
    const { piskelController, historyService } = window.pskl.app;
    const doc = piskelController.getPiskel();
    return {
      history: historyService.currentIndex,
      pixels: doc.getLayers().map((layer: any) => layer.getFrames().map((frame: any) => Array.from(frame.pixels))),
    };
  });
  const before = await snapshot();
  const open = page.locator('#studio-reference-demo-open');
  await open.click();
  await expect(page.locator('#reference-demo-title')).toHaveText('Referência artística (demo)');
  await page.locator('#reference-generate').click();
  await expect(page.locator('#reference-demo-status')).toContainText('Descreva');
  await page.locator('#reference-instruction').fill('Pedra cinza 32×32');
  const remote: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    // Closing the modal can load the existing editor cursor.
    if ((url.protocol === 'http:' || url.protocol === 'https:') &&
        !(request.method() === 'GET' && url.origin === new URL(page.url()).origin && url.pathname === '/img/cursors/pen.png')) {
      remote.push(request.url());
    }
  });
  await page.locator('#reference-generate').click();
  await expect(page.locator('#reference-demo-status')).toContainText('Referência pronta');
  expect(await snapshot()).toEqual(before);
  const pngDownload = page.waitForEvent('download');
  await page.locator('#reference-download').click();
  const png = new PNG(await fs.readFile((await (await pngDownload).path())!));
  expect([png.width, png.height]).toEqual([32, 32]);
  expect(png.decodePixels()[3]).toBe(255);
  const infoDownload = page.waitForEvent('download');
  await page.locator('#reference-metadata').click();
  const info = JSON.parse(await fs.readFile((await (await infoDownload).path())!, 'utf8'));
  expect(info).toMatchObject({ providerId: 'local-stone-demo-v1', instruction: 'Pedra cinza 32×32', width: 32, height: 32 });
  await page.locator('#reference-reject').click();
  await expect(page.locator('#reference-download')).toBeDisabled();
  await expect(page.locator('#studio-reference-demo figure')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  expect(remote).toEqual([]);
  expect(await snapshot()).toEqual(before);
});
