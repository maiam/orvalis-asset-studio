import test, { expect } from '@playwright/test';
import { waitForEditorReady } from '../../testutils';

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
