import test from '@playwright/test';
import { waitForEditorReady, waitForCanvasRelayout, moveMouseAway, expectVisualState } from '../testutils';

test('Orvalis shell in Portuguese with current editor controls', async ({ page }) => {
  await page.goto('/');
  await waitForEditorReady(page);
  await waitForCanvasRelayout(page);
  await moveMouseAway(page);
  await expectVisualState(page, 'studio--portuguese');
});

test('Orvalis shell with panels collapsed and English preference', async ({ page }) => {
  await page.goto('/');
  await waitForEditorReady(page);
  await page.locator('#studio-language').selectOption('en');
  await page.locator('#studio-files-toggle').click();
  await page.locator('#studio-properties-toggle').click();
  await waitForCanvasRelayout(page);
  await moveMouseAway(page);
  await expectVisualState(page, 'studio--panels-collapsed');
});
