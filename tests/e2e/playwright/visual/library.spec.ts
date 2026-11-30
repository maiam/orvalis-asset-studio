import test,{expect} from '@playwright/test';
import {expectVisualState,openEditor,setPiskelFromGrid,gridFromColorRows} from '../testutils';

test('shows the empty local library and portable backup controls',async({page})=>{
 await openEditor(page);await page.locator('#studio-library-open').click();await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');
 await expectVisualState(page.locator('#studio-library'),'library--empty');
 await page.locator('.library-backup').scrollIntoViewIfNeeded();await expectVisualState(page.locator('#studio-library'),'library--backup');
});

test('shows a project asset, approval and revision history',async({page})=>{
 await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});await openEditor(page);await setPiskelFromGrid(page,gridFromColorRows(['.BB.','BBBB','BBBB','.BB.']));await page.locator('#studio-library-open').click();await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');
 await page.locator('#library-project-name').fill('Orvalis');await page.locator('#library-create-project').click();await expect(page.locator('#library-message')).toContainText('Project created');
 await page.locator('#library-name').fill('Water tile');await page.locator('#library-category').fill('water');await page.locator('#library-save-new').click();await expect(page.locator('#library-history li')).toHaveCount(1);await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');
 await page.locator('#library-details').scrollIntoViewIfNeeded();await expectVisualState(page.locator('#studio-library'),'library--project');
});

test('shows Portuguese library in a small window',async({page})=>{
 await page.setViewportSize({width:800,height:600});await page.goto('/?lang=pt-BR');await page.locator('#studio-files-toggle').click();await page.locator('#studio-library-open').click();await expect(page.locator('#studio-library h2')).toHaveText('Biblioteca de assets');await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');
 await expectVisualState(page.locator('#studio-library'),'library--portuguese-small');
});
