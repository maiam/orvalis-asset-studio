import test, { expect } from '@playwright/test';
import { redo, undo, waitForEditorReady } from '../../testutils';

test('reviews exact operations without editing or making an API call', async ({ page }) => {
  await page.goto('/?ai-preview=demo&lang=pt-BR');
  await waitForEditorReady(page);
  const snap = () => page.evaluate(() => {
    const c = window.pskl.app.piskelController;
    return {
      pixels: Array.from(c.getPiskel().getLayerAt(0).getFrameAt(0).pixels),
      history: window.pskl.app.historyService.currentIndex,
    };
  });
  const before = await snap();
  const launcher = page.locator('#studio-precision-demo-open');
  await launcher.click();
  const input = page.locator('#precision-demo-instruction');
  const check = page.locator('#precision-demo-generate');
  const requests: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    // Closing the modal may lazily request the existing pen cursor from CSS.
    if ((url.protocol === 'http:' || url.protocol === 'https:') &&
        !(request.method() === 'GET' && url.origin === new URL(page.url()).origin && url.pathname === '/img/cursors/pen.png')) {
      requests.push(request.url());
    }
  });
  await input.fill('pixel 2 3 #ff0000\nretângulo 4 5 2 2 #00ff00');
  await check.click();
  await expect(page.locator('#precision-demo-list li')).toHaveText([
    'Pixel (2, 3): #ff0000ff', 'Retângulo (4, 5), 2 × 2: #00ff00ff',
  ]);
  expect(await snap()).toEqual(before);
  await input.fill('pixel 100000 3 #ff0000');
  await check.click();
  await expect(page.locator('#precision-demo-status')).toContainText('coordenadas dentro da tela');
  await expect(page.locator('#precision-demo-list li')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
  expect(await snap()).toEqual(before);
  expect(requests).toEqual([]);
});

test('before/after preview can apply a subset as a single undoable edit', async ({ page }) => {
  await page.goto('/?ai-preview=demo&lang=pt-BR');
  await waitForEditorReady(page);
  const read = () => page.evaluate(() => {
    const c = window.pskl.app.piskelController;
    const p = c.getPiskel(), w = p.getWidth();
    const px = p.getLayerAt(0).getFrameAt(0).getPixels();
    return [px[3 * w + 2], px[5 * w + 4], px[6 * w + 5]];
  });
  const initial = await read();
  const audit = () => page.evaluate(() => window.pskl.app.piskelController.getPiskel().precisionAudit);
  const open = page.locator('#studio-precision-demo-open');
  await open.click();
  await page.locator('#precision-demo-instruction').fill('pixel 2 3 #ff0000\nretângulo 4 5 2 2 #00ff00');
  await page.locator('#precision-demo-generate').click();
  await expect(page.locator('#precision-demo-list li')).toHaveCount(2);
  const execute = page.locator('#precision-demo-apply');
  await expect(execute).toBeDisabled();
  await page.locator('#precision-demo-list input').first().uncheck();
  await page.locator('#precision-demo-preview').click();
  await expect(page.locator('#precision-demo-comparison')).toBeVisible();
  const images = await page.locator('#precision-demo-comparison img').evaluateAll(nodes => nodes.map(node => (node as HTMLImageElement).src));
  expect(images[0]).not.toBe(images[1]);
  expect(await read()).toEqual(initial);
  await page.locator('#precision-demo-list input').first().check();
  await expect(execute).toBeDisabled();
  await page.locator('#precision-demo-list input').first().uncheck();
  await page.locator('#precision-demo-preview').click();
  await expect(execute).toBeEnabled();
  await execute.click();
  await expect(page.locator('#precision-demo-status')).toHaveText('Seleção aplicada. Você pode desfazer em um passo.');
  await expect(page.locator('#precision-demo-audit')).toContainText('Última aplicação registrada: 1 comando(s)');
  await page.locator('#precision-demo-close').click();
  expect(await audit()).toHaveLength(1);
  expect(await read()).toEqual([initial[0], 0xff00ff00, 0xff00ff00]);
  await undo(page);
  await expect.poll(read).toEqual(initial);
  expect(await audit()).toHaveLength(0);
  await page.waitForTimeout(100);
  await redo(page);
  await expect.poll(read).toEqual([initial[0], 0xff00ff00, 0xff00ff00]);
  expect(await audit()).toHaveLength(1);
});
