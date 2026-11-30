import test,{expect,Page} from '@playwright/test';
import {openEditor,drawAtPixel,setPrimaryColor,undo,redo,wait,downloadPngExport,openExportSettingsPanel,decodePngDataUrl} from '../../testutils';
async function ready(page:Page){await expect(page.locator('#studio-precision')).not.toHaveAttribute('aria-busy','true');}
async function precision(page:Page){await page.locator('#studio-precision-open').click();await expect(page.locator('#studio-precision')).toBeVisible();await ready(page);}
async function project(page:Page,name='Precision'){
 await page.locator('#studio-library-open').click();await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');
 await page.locator('#library-project-name').fill(name);await page.locator('#library-create-project').click();await expect(page.locator('#library-message')).toContainText('Project created');await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');await page.locator('#library-close').click();
}
async function fixture(page:Page,size=16){return page.evaluate(size=>{
 const {Frame,Layer,Piskel}=window.pskl.model,f=new Frame(size,size);
 const colors=[0x33123456,0x80765432,0xff00ff00,0];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)f.setPixel(x,y,colors[(x+y)%4]);
 const p=Piskel.fromLayers([Layer.fromFrames('RGBA',[f])],7,{name:'Precision',description:'fixture'});
 window.pskl.app.piskelController.setPiskel(p);return Array.from(f.pixels);
 },size);}
async function pixels(page:Page){return page.evaluate(()=>{const p=window.pskl.app.piskelController.getPiskel();return {width:p.getWidth(),height:p.getHeight(),pixels:Array.from(p.getLayers()[0].getFrameAt(0).pixels)};});}
async function close(page:Page){await page.locator('#precision-close').click();}
for(const size of [16,32,64,128,256]){
 test(`preset ${size} keeps exact RGBA in explicit resize, undo/redo and native PNG`,async({page})=>{
  await openEditor(page);const original=await fixture(page);await project(page);await precision(page);
  await page.locator('#precision-size').selectOption(String(size));await page.locator('#precision-save-profile').click();await ready(page);
  await page.locator('#precision-resize').click();await ready(page);await close(page);
  const state=await pixels(page);expect(state.width).toBe(size);expect(state.height).toBe(size);
  const expected=Array.from({length:size*size},(_,i)=>original[Math.min(15,Math.floor((Math.floor(i/size)+.5)*16/size))*16+Math.min(15,Math.floor(((i%size)+.5)*16/size))]);
  expect(state.pixels).toEqual(expected);
  if(size!==16){await undo(page);await wait(100);expect((await pixels(page)).pixels).toEqual(original);await redo(page);await wait(100);expect((await pixels(page)).pixels).toEqual(expected);}
  await openExportSettingsPanel(page);const png=await downloadPngExport(page);expect([png.width,png.height]).toEqual([size,size]);
  const actualRgba=Array.from({length:size*size},(_,i)=>png.rgbaAt(i%size,Math.floor(i/size)));
  const expectedRgba=expected.map(n=>[n&255,(n>>>8)&255,(n>>>16)&255,n>>>24]);
  expect(actualRgba).toEqual(expectedRgba);
 });
}
for(const [mode,coords] of [['x',[[2,3],[13,3]]],['y',[[2,3],[2,12]]],['both',[[2,3],[13,3],[2,12],[13,12]]]] as const){
 test(`explicit mirror ${mode} draws expected coordinates and undoes`,async({page})=>{
  await openEditor(page);await page.evaluate(()=>{const {Frame,Layer,Piskel}=window.pskl.model;window.pskl.app.piskelController.setPiskel(Piskel.fromLayers([Layer.fromFrames('Mirror',[new Frame(16,16)])],1,{name:'Mirror',description:''}));});
  await setPrimaryColor(page,'#ff0000');await precision(page);await page.locator('#precision-mirror').selectOption(mode);await page.locator('#precision-use-mirror').click();await drawAtPixel(page,2,3);
  const state=await pixels(page);const expected=Array(256).fill(0);for(const [x,y] of coords)expected[y*16+x]=0xff0000ff;expect(state.pixels).toEqual(expected);
  await undo(page);await wait(100);expect((await pixels(page)).pixels).toEqual(Array(256).fill(0));await redo(page);await wait(100);expect((await pixels(page)).pixels).toEqual(expected);
 });
}
test('project profiles and palettes follow selection, persist and validation never mutates',async({page})=>{
 await openEditor(page);const before=await fixture(page);await project(page,'A');await precision(page);
 await page.locator('#precision-size').selectOption('32');await page.locator('#precision-alpha').selectOption('binary');await page.locator('#precision-palette').fill('#56341233');await page.locator('#precision-save-profile').click();await ready(page);
 await page.locator('#precision-validate').click();await ready(page);const result=await page.locator('#precision-result li[data-rule]').evaluateAll(rows=>rows.map(row=>({...((row as HTMLElement).dataset)})));expect(new Set(result.map(i=>i.rule))).toEqual(new Set(['dimensions','alpha','palette']));expect(result.find(i=>i.rule==='alpha')).toMatchObject({layer:'0',frame:'0',x:'0',y:'0'});expect((await pixels(page)).pixels).toEqual(before);await close(page);
 await expect(page.locator('.palettes-list-select')).toHaveValue(/orvalis-project-/);await expect(page.locator('.palettes-list-colors .palettes-list-color[data-color="#56341233"]')).toBeVisible();
 await project(page,'B');await precision(page);expect(await page.locator('#precision-size').inputValue()).toBe('');expect(await page.locator('#precision-palette').inputValue()).toBe('');await page.locator('#precision-alpha').selectOption('opaque');await page.locator('#precision-palette').fill('#00ff00');await page.locator('#precision-save-profile').click();await ready(page);
 await page.locator('#precision-project').selectOption({label:'A'});await ready(page);expect(await page.locator('#precision-size').inputValue()).toBe('32');expect(await page.locator('#precision-palette').inputValue()).toBe('#56341233');await close(page);
 await page.reload();await precision(page);await page.locator('#precision-project').selectOption({label:'B'});await ready(page);expect(await page.locator('#precision-alpha').inputValue()).toBe('opaque');expect(await page.locator('#precision-palette').inputValue()).toBe('#00ff00ff');
});
test('grid and 3x3 preview preserve size and pixels and update while drawing',async({page})=>{
 await openEditor(page);await fixture(page);const before=await pixels(page);await precision(page);await page.locator('#precision-grid').check();await page.locator('#precision-tile').check();await close(page);expect(await pixels(page)).toEqual(before);
 const preview=page.locator('#animated-preview-container .background-image-frame-container');
 await expect(preview).toHaveCSS('background-repeat','repeat');
 const oldImage=await preview.evaluate(el=>getComputedStyle(el).backgroundImage);
 await page.locator('#drawing-canvas-container').hover();await page.mouse.wheel(0,120);await wait(100);expect(await pixels(page)).toEqual(before);
 await setPrimaryColor(page,'#0000ff');await drawAtPixel(page,1,1);const edited=await pixels(page);expect(edited.width).toBe(16);expect(edited.pixels[17]).toBe(0xffff0000);
 // Preview renderer responds to drawing; all nine copies are rendered, never stored.
 await expect(page.locator('#animated-preview-canvas-container')).toBeVisible();
 await expect.poll(()=>preview.evaluate(el=>getComputedStyle(el).backgroundImage)).not.toBe(oldImage);
 const image=await preview.evaluate(el=>getComputedStyle(el).backgroundImage);
 const decoded=await decodePngDataUrl(page,image.slice(5,-2));
 const scale=decoded.width/16;expect(decoded.pixels[Math.floor(1.5*scale)*decoded.width+Math.floor(1.5*scale)]).toEqual([0,0,255,255]);
 await openExportSettingsPanel(page);const png=await downloadPngExport(page);expect([png.width,png.height]).toEqual([16,16]);expect(png.rgbaAt(1,1)).toEqual([0,0,255,255]);
});
test('profile conflict in a second tab preserves the winning settings',async({page,context})=>{
 await openEditor(page);await project(page,'Shared');await precision(page);
 const second=await context.newPage();await openEditor(second);await precision(second);await second.locator('#precision-project').selectOption({label:'Shared'});await ready(second);
 await page.locator('#precision-size').selectOption('32');await page.locator('#precision-save-profile').click();await ready(page);
 await second.locator('#precision-size').selectOption('64');await second.locator('#precision-save-profile').click();await expect(second.locator('#precision-message')).toContainText('changed in another tab');await ready(second);await close(second);await precision(second);expect(await second.locator('#precision-size').inputValue()).toBe('32');
});
test('Portuguese controls stay reachable at 800x600, Escape returns focus',async({page})=>{
 await page.setViewportSize({width:800,height:600});await page.goto('/?lang=pt-BR');await page.locator('#studio-files-toggle').click();await precision(page);await expect(page.locator('#precision-title')).toHaveText('Editor de precisão');await page.locator('#precision-close').scrollIntoViewIfNeeded();await expect(page.locator('#precision-close')).toBeInViewport();await page.keyboard.press('Escape');await expect(page.locator('#studio-precision')).not.toBeVisible();await expect(page.locator('#studio-precision-open')).toBeFocused();
});

test('native spritesheet and selected-frame download retain frame order and layer opacity',async({page})=>{
 await openEditor(page);await page.evaluate(()=>{
  const {Frame,Layer,Piskel}=window.pskl.model;
  const a=new Frame(16,16),b=new Frame(16,16),top=new Frame(16,16),empty=new Frame(16,16);
  a.setPixel(0,0,0x33123456);b.setPixel(1,1,0xff00ff00);top.setPixel(1,1,0xff0000ff);
  const bottom=Layer.fromFrames('Bottom',[a,b]),upper=Layer.fromFrames('Top',[empty,top]);upper.setOpacity(.5);
  window.pskl.app.piskelController.setPiskel(Piskel.fromLayers([bottom,upper],7,{name:'Frames',description:''}));
 });
 await openExportSettingsPanel(page);await page.locator("#png-export-columns").fill("2");const sheet=await downloadPngExport(page);
 expect([sheet.width,sheet.height]).toEqual([32,16]);expect(sheet.rgbaAt(0,0)).toEqual([86,52,18,51]);expect(sheet.rgbaAt(17,1)).toEqual([128,128,0,255]);
 await page.evaluate(()=>window.pskl.app.piskelController.setCurrentFrameIndex(1));
 const download=page.waitForEvent('download');await page.locator('.selected-frame-download-button').click();const file=await download;
 const fs=await import('node:fs/promises'),{default:PNG}=await import('png-ts');const png=new PNG(await fs.readFile((await file.path())!)),bytes=png.decodePixels();
 expect([png.width,png.height]).toEqual([16,16]);expect(Array.from(bytes.slice(17*4,18*4))).toEqual([128,128,0,255]);expect(file.suggestedFilename()).toBe('Frames-2.png');
});
