import test, { expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { PNG } from 'pngjs';
import { waitForEditorReady } from '../../testutils';

test('uses a local PNG handoff, preserves original bytes and leaves the canvas untouched', async ({ page }) => {
  await page.goto('/?lang=pt-BR');
  await waitForEditorReady(page);
  await expect(page.locator('#studio-reference-handoff-open')).toHaveCount(0);
  await page.goto('/?ai-preview=demo&lang=pt-BR');
  await waitForEditorReady(page);
  const state = () => page.evaluate(() => {
    const { piskelController, historyService } = window.pskl.app;
    return {
      pixels: Array.from(piskelController.getPiskel().getLayerAt(0).getFrameAt(0).getPixels()),
      index: historyService.currentIndex,
    };
  });
  const before = await state();
  const opener = page.locator('#studio-reference-handoff-open');
  await opener.click();
  await page.locator('#handoff-source').selectOption('character-atelier');
  const fixture = new PNG({ width: 3, height: 2 });
  fixture.data.fill(60);
  const bytes = PNG.sync.write(fixture);
  const external: string[] = [];
  page.on('request', request => {
    const u = new URL(request.url());
    if (/^https?:$/.test(u.protocol) && !(request.method() === 'GET' && u.origin === new URL(page.url()).origin && u.pathname === '/img/cursors/pen.png')) {
      external.push(request.url());
    }
  });
  const picker = page.locator('#handoff-file');
  await picker.setInputFiles({ name: 'reference.png', mimeType: 'image/png', buffer: bytes });
  await page.locator('#handoff-review').click();
  await expect(page.locator('#studio-reference-handoff figcaption')).toHaveText('3 × 2 · Ateliê de Personagem');
  const download = page.waitForEvent('download');
  await page.locator('#handoff-download').click();
  expect(await fs.readFile((await (await download).path())!)).toEqual(bytes);
  const metadata = page.waitForEvent('download');
  await page.locator('#handoff-metadata').click();
  expect(JSON.parse(await fs.readFile((await (await metadata).path())!, 'utf8'))).toMatchObject({
    source: 'character-atelier', attribution: 'user-selected', width: 3, height: 2,
  });
  await picker.setInputFiles({ name: 'invalid.png', mimeType: 'image/png', buffer: Buffer.from('invalid') });
  await expect(page.locator('#handoff-download')).toBeDisabled();
  await page.locator('#handoff-review').click();
  await expect(page.locator('#handoff-status')).toContainText('não é um PNG');
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  expect(await state()).toEqual(before);
  expect(external).toEqual([]);
});
