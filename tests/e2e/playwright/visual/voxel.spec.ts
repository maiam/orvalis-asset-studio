import test,{expect} from '@playwright/test';
import {openEditor,expectVisualState,moveMouseAway} from '../testutils';
// UI is exact-pixel checked; GPU output is checked numerically with asymmetric
// fixtures in VoxelTest and saved as real screenshots in integration evidence.
test('voxel controls expose six sources without blocking 2D editing',async({page})=>{
 await openEditor(page);await page.locator('#studio-voxel-open').click();await expect(page.locator('#studio-voxel')).not.toHaveAttribute('aria-busy','true');await expect(page.locator('#studio-voxel')).toHaveAttribute('data-state','ready');await moveMouseAway(page);await expectVisualState(page.locator('#studio-voxel'),'voxel--sources',{mask:[page.locator('#voxel-canvas')]});
});
test('Portuguese voxel controls fit a small viewport',async({page})=>{
 await page.setViewportSize({width:800,height:600});await page.goto('/?lang=pt-BR');await page.locator('#studio-files-toggle').click();await page.locator('#studio-voxel-open').click();await expect(page.locator('#studio-voxel')).not.toHaveAttribute('aria-busy','true');await moveMouseAway(page);await expectVisualState(page.locator('#studio-voxel'),'voxel--portuguese-small',{mask:[page.locator('#voxel-canvas')]});
});
test('unavailable WebGL explains that 2D editing remains available',async({page})=>{
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type:string,...args:any[]){return type==='webgl'?null:Reflect.apply(original,this,[type,...args]);} as typeof original;});await openEditor(page);await page.locator('#studio-voxel-open').click();await expect(page.locator('#studio-voxel')).toHaveAttribute('data-state','unavailable');await moveMouseAway(page);await expectVisualState(page.locator('#studio-voxel'),'voxel--unavailable');
});
