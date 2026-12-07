import test,{expect,Page} from '@playwright/test';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {openEditor,undo,redo,wait,setPrimaryColor,drawAtPixel,openExportSettingsPanel,downloadPngExport,downloadPiskelFile} from '../../testutils';
import vectors from '../../../../unit-tests/studio/fixtures/procedural-v1.json';
const materials=['sand','stone','soil','grass','wood','leaves'];
async function open(page:Page){await page.locator('#studio-procedural-open').click();await expect(page.locator('#studio-procedural')).toBeVisible();}
async function generate(page:Page,material='sand',seed=123456789,size=16){
 await page.locator('#procedural-material').selectOption(material);await page.locator('#procedural-size').selectOption(String(size));await page.locator('#procedural-seed').fill(String(seed));await page.locator('#procedural-generate').click();await ready(page);
}
async function ready(page:Page){await expect(page.locator('#procedural-message')).toContainText('Preview ready');await expect(page.locator('#procedural-apply')).toBeEnabled();}
async function model(page:Page){return page.evaluate(()=>{const c=window.pskl.app.piskelController,p=c.getPiskel();return {width:p.getWidth(),height:p.getHeight(),fps:p.getFPS(),hidden:p.hiddenFrames,descriptor:p.getDescriptor(),recipes:p.proceduralRecipes,
 layer:c.getCurrentLayerIndex(),frame:c.getCurrentFrameIndex(),layers:p.getLayers().map((l:any)=>({name:l.getName(),opacity:l.getOpacity(),frames:l.getFrames().map((f:any)=>Array.from(f.pixels))}))};});}
function stored(m:Awaited<ReturnType<typeof model>>){const {layer,frame,...document}=m;return document;}
async function fixture(page:Page,size=16){await page.evaluate(size=>{const {Frame,Layer,Piskel}=window.pskl.model;window.pskl.app.piskelController.setPiskel(Piskel.fromLayers([Layer.fromFrames('Original',[new Frame(size,size),new Frame(size,size)])],7,{name:'MVP',description:'fixture'}));},size);}
function bytes(pixels:number[]){return Buffer.from(pixels.flatMap(n=>[n&255,(n>>>8)&255,(n>>>16)&255,n>>>24]));}
const digest=(pixels:number[])=>createHash('sha256').update(bytes(pixels)).digest('hex');
async function library(page:Page){await page.locator('#studio-library-open').click();await libReady(page);}
async function libReady(page:Page){await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');}
async function project(page:Page,name='MVP'){await library(page);await page.locator('#library-project-name').fill(name);await page.locator('#library-create-project').click();await expect(page.locator('#library-message')).toContainText('Project created');await libReady(page);await page.locator('#library-close').click();}
async function save(page:Page,name='Generated'){await library(page);await page.locator('#library-name').fill(name);await page.locator('#library-save-new').click();await expect(page.locator('#library-message')).toContainText('Revision saved');await libReady(page);}
async function openAsset(page:Page){await page.locator('#library-open-asset').click();await expect(page.locator('#studio-library')).not.toBeVisible();}
async function select(page:Page,name='Generated'){await page.locator('.library-asset').filter({hasText:name}).first().click();await libReady(page);await expect(page.locator('#library-open-asset')).toBeVisible();}
for(const material of materials){
 test(`${material}: real worker preview is read-only, apply is one undo step and redo restores provenance`,async({page})=>{
  await openEditor(page);await fixture(page);const before=await model(page),history=await page.evaluate(()=>window.pskl.app.historyService.currentIndex);
  await open(page);await generate(page,material);expect(await model(page)).toEqual(before);expect(await page.evaluate(()=>window.pskl.app.historyService.currentIndex)).toBe(history);
  await page.locator('#procedural-apply').click();await expect(page.locator('#studio-procedural')).not.toBeVisible();const after=await model(page);
  expect(after.layers.length).toBe(2);expect(after.layer).toBe(1);expect(after.frame).toBe(0);expect(after.layers[0]).toEqual(before.layers[0]);expect(after.layers[1].frames[1]).toEqual(before.layers[0].frames[1]);
  const vector=vectors.vectors.find(v=>v.recipe.material===material&&v.recipe.size===16&&v.recipe.seed===123456789)!;expect(digest(after.layers[1].frames[0])).toBe(vector.sha256);expect(after.recipes).toHaveLength(1);expect(after.recipes[0].rgbaHash).toBe(vector.sha256);
  expect(await page.evaluate(()=>window.pskl.app.historyService.currentIndex)).toBe(history+1);
  await undo(page);await wait(100);expect(await model(page)).toEqual(before);await redo(page);await wait(100);expect(await model(page)).toEqual(after);
 });
}
test('replacement respects rectangle, bounds, other frames and exact undo/redo',async({page})=>{
 await openEditor(page);await fixture(page,32);await page.evaluate(()=>{const c=window.pskl.app.piskelController;c.setCurrentFrameIndex(1);c.getCurrentFrame().setPixel(0,0,0x33123456);window.pskl.app.historyService.saveState({type:'SNAPSHOT'});});const before=await model(page);
 await open(page);await generate(page);await page.locator('#procedural-mode').selectOption('replace');await page.locator('#procedural-x').fill('31');await page.locator('#procedural-apply').click();await expect(page.locator('#procedural-message')).toContainText('must fit');expect(await model(page)).toEqual(before);
 await page.locator('#procedural-x').fill('8');await page.locator('#procedural-y').fill('8');await page.locator('#procedural-apply').click();await expect(page.locator('#studio-procedural')).not.toBeVisible();const after=await model(page);expect(after.layers.length).toBe(1);expect(after.layers[0].frames[0]).toEqual(before.layers[0].frames[0]);
 const region:number[]=[];for(let y=0;y<32;y++)for(let x=0;x<32;x++){const pixel=after.layers[0].frames[1][y*32+x];if(x>=8&&x<24&&y>=8&&y<24)region.push(pixel);else expect(pixel).toBe(before.layers[0].frames[1][y*32+x]);}
 expect(digest(region)).toBe(vectors.vectors.find(v=>v.recipe.material==='sand'&&v.recipe.size===16)!.sha256);
 await undo(page);await wait(100);expect(await model(page)).toEqual(before);await redo(page);await wait(100);expect(await model(page)).toEqual(after);
});
test('cancel, close and obsolete messages cannot modify the document or enable stale apply',async({page})=>{
 await page.addInitScript(()=>{const Native=window.Worker;window.Worker=class extends Native{postMessage(data:any,options?:any){if(data?.recipe?.format==='orvalis-procedural'){const handler=this.onmessage;this.onmessage=(event)=>{setTimeout(()=>handler?.call(this,event),data.recipe.seed===2?10:500);};}super.postMessage(data,options);}};});
 await openEditor(page);await fixture(page);const before=await model(page);await open(page);await page.locator('#procedural-size').selectOption('16');await page.locator('#procedural-seed').fill('1');await page.locator('#procedural-generate').click();await expect(page.locator('#studio-procedural')).toHaveAttribute('aria-busy','true');await page.locator('#procedural-cancel').click();await wait(600);await expect(page.locator('#procedural-apply')).toBeDisabled();expect(await model(page)).toEqual(before);
 await page.locator('#procedural-generate').click();await page.locator('#procedural-seed').fill('2');await page.locator('#procedural-generate').click();await ready(page);await wait(600);await ready(page);await page.locator('#procedural-apply').click();await expect(page.locator('#studio-procedural')).not.toBeVisible();expect((await model(page)).recipes[0].recipe.seed).toBe(2);expect((await model(page)).recipes[0].rgbaHash).toBe(vectors.vectors.find(v=>v.recipe.material==='sand'&&v.recipe.size===16&&v.recipe.seed===2)!.sha256);
 await open(page);const applied=await model(page);await page.locator('#procedural-seed').fill('1');await page.locator('#procedural-generate').click();await page.keyboard.press('Escape');await wait(600);expect(await model(page)).toEqual(applied);await expect(page.locator('#studio-procedural-open')).toBeFocused();
});
test('a document edit during generation invalidates the response and preserves the new edit',async({page})=>{
 await page.addInitScript(()=>{const Native=window.Worker;window.Worker=class extends Native{postMessage(data:any,options?:any){if(data?.recipe?.format==='orvalis-procedural'){const handler=this.onmessage;this.onmessage=event=>setTimeout(()=>handler?.call(this,event),300);}super.postMessage(data,options);}};});
 await openEditor(page);await fixture(page);await open(page);await page.locator('#procedural-size').selectOption('256');await page.locator('#procedural-generate').click();await page.evaluate(()=>window.pskl.app.piskelController.getCurrentFrame().setPixel(0,0,0xff0000ff));await expect(page.locator('#procedural-message')).toContainText('document changed');await expect(page.locator('#procedural-apply')).toBeDisabled();expect((await model(page)).layers[0].frames[0][0]).toBe(0xff0000ff);
});
test('worker failure is recoverable and invalid parameters never modify pixels',async({page})=>{
 await openEditor(page);await fixture(page);const before=await model(page);await open(page);await page.locator('#procedural-size').selectOption('16');await page.locator('#procedural-seed').fill('-1');await page.locator('#procedural-generate').click();await expect(page.locator('#procedural-message')).toContainText('numeric values');expect(await model(page)).toEqual(before);
 await page.locator('#procedural-seed').fill('1');await page.evaluate(()=>{(window as any).nativeWorker=window.Worker;window.Worker=new Proxy(window.Worker,{construct(){throw new Error('blocked');}});});await page.locator('#procedural-generate').click();await expect(page.locator('#procedural-message')).toContainText('Could not generate');expect(await model(page)).toEqual(before);
 await page.evaluate(()=>{window.Worker=(window as any).nativeWorker;});await page.locator('#procedural-generate').click();await ready(page);expect(await model(page)).toEqual(before);
});
test('saved recipes survive library reload, portable backup, native file and unknown versions',async({page},testInfo)=>{
 await openEditor(page);await fixture(page);await open(page);await generate(page);await page.locator('#procedural-apply').click();await expect(page.locator('#studio-procedural')).not.toBeVisible();const generated=await model(page),expectedSaved={...generated,descriptor:{...generated.descriptor,name:"Generated"}};await project(page);await save(page);const dl=page.waitForEvent('download');await page.locator('#library-export').click();const backup=JSON.parse(await fs.readFile((await(await dl).path())!,'utf8'));await libReady(page);
 await page.reload();await library(page);await select(page);await openAsset(page);expect(stored(await model(page))).toEqual(stored(expectedSaved));await open(page);await page.locator('#procedural-recipes').selectOption({index:1});await page.locator('#procedural-regenerate').click();await ready(page);const restoredPreview=await page.locator('#procedural-preview').evaluate((c:HTMLCanvasElement)=>Array.from(c.getContext('2d')!.getImageData(0,0,c.width,c.height).data));expect(createHash('sha256').update(Buffer.from(restoredPreview)).digest('hex')).toBe(generated.recipes[0].rgbaHash);expect(stored(await model(page))).toEqual(stored(expectedSaved));await page.locator('#procedural-close').click();
 const future=structuredClone(backup);for(const revision of future.revisions){const doc=JSON.parse(revision.document);doc.piskel.proceduralRecipes[0].recipe.algorithmVersion=99;doc.piskel.proceduralRecipes[0].recipe.future={kept:true};revision.document=JSON.stringify(doc);revision.digest=createHash('sha256').update(revision.document+'\n'+revision.png+'\n'+JSON.stringify(revision.pixels)).digest('hex');}
 await library(page);await page.locator('#library-copy').check();await page.locator('#library-restore').setInputFiles({name:'future.orvalis.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(future))});await expect(page.locator('#library-message')).toContainText('Project restored');await libReady(page);await select(page);await openAsset(page);const unknown=await model(page);expect(unknown.layers).toEqual(generated.layers);expect(unknown.recipes[0].recipe.algorithmVersion).toBe(99);
 await open(page);await page.locator('#procedural-recipes').selectOption({index:1});await page.locator('#procedural-regenerate').click();await expect(page.locator('#procedural-message')).toContainText('unsupported algorithm');await expect(page.locator('#procedural-apply')).toBeDisabled();expect(await model(page)).toEqual(unknown);await page.locator('#procedural-close').click();
 const path=await downloadPiskelFile(page);await page.locator('[data-setting="save"]').click();await library(page);await page.locator('#library-name').fill('Native file');await page.locator('#library-import').setInputFiles(path);await expect(page.locator('#library-message')).toContainText('Asset imported');await libReady(page);await openAsset(page);expect((await model(page)).recipes).toEqual(unknown.recipes);expect((await model(page)).layers).toEqual(unknown.layers);
});
test('offline MVP: project, generation, edit, validation, approval, PNG and backup restoration',async({page,context})=>{
 await openEditor(page);await project(page,'Offline MVP');await page.locator('#studio-precision-open').click();await expect(page.locator('#studio-precision')).not.toHaveAttribute('aria-busy','true');await page.locator('#precision-size').selectOption('16');await page.locator('#precision-alpha').selectOption('binary');await page.locator('#precision-palette').fill('#23452cff,#38623aff,#5e8c45ff,#a2b65dff');await page.locator('#precision-save-profile').click();await expect(page.locator('#precision-message')).toContainText('profile saved');await expect(page.locator('#studio-precision')).not.toHaveAttribute('aria-busy','true');await page.locator('#precision-resize').click();await expect(page.locator('#studio-precision')).not.toHaveAttribute('aria-busy','true');await page.locator('#precision-close').click();
 await context.setOffline(true);await open(page);await generate(page,'grass',42);await page.locator('#procedural-apply').click();await expect(page.locator('#studio-procedural')).not.toBeVisible();const initial=await model(page);const color=initial.layers[initial.layer].frames[0][0]===0xff2c4523?'#38623a':'#23452c';await setPrimaryColor(page,color);await drawAtPixel(page,0,0);const edited=await model(page);expect(edited.layers).not.toEqual(initial.layers);
 await page.locator('#studio-precision-open').click();await expect(page.locator('#studio-precision')).not.toHaveAttribute('aria-busy','true');await page.locator('#precision-validate').click();await expect(page.locator('#precision-message')).toHaveText('No rule violations.');await page.locator('#precision-close').click();
 await save(page,'Grass MVP');await page.locator('#library-status-review').click();await libReady(page);await page.locator('#library-status-approved').click();await libReady(page);await expect(page.locator('#library-details')).toContainText('approved');const dl=page.waitForEvent('download');await page.locator('#library-export').click();const backup=await fs.readFile((await(await dl).path())!);await libReady(page);await page.locator('#library-close').click();
 await openExportSettingsPanel(page);const png=await downloadPngExport(page);expect([png.width,png.height]).toEqual([16,16]);const expected=edited.layers[edited.layer].frames[0].map(n=>[n&255,(n>>>8)&255,(n>>>16)&255,n>>>24]);expect(Array.from({length:256},(_,i)=>png.rgbaAt(i%16,Math.floor(i/16)))).toEqual(expected);
 await library(page);await page.locator('#library-copy').check();await page.locator('#library-restore').setInputFiles({name:'offline.orvalis.json',mimeType:'application/json',buffer:backup});await expect(page.locator('#library-message')).toContainText('Project restored');await libReady(page);await select(page,'Grass MVP');await openAsset(page);expect((await model(page)).layers).toEqual(edited.layers);expect((await model(page)).recipes).toEqual(edited.recipes);
 await open(page);await page.locator('#procedural-recipes').selectOption({index:1});await page.locator('#procedural-regenerate').click();await ready(page);await page.locator('#procedural-close').click();expect((await model(page)).layers).toEqual(edited.layers);
});
test('Portuguese generator is reachable at 800x600 and Escape returns focus',async({page})=>{
 await page.setViewportSize({width:800,height:600});await page.goto('/?lang=pt-BR');await page.locator('#studio-files-toggle').click();await open(page);await expect(page.locator('#procedural-title')).toHaveText('Texturas procedurais');await page.locator('#procedural-close').scrollIntoViewIfNeeded();await expect(page.locator('#procedural-close')).toBeInViewport();await page.keyboard.press('Escape');await expect(page.locator('#studio-procedural')).not.toBeVisible();await expect(page.locator('#studio-procedural-open')).toBeFocused();
});

async function delayApplyDigest(page:Page){await page.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);crypto.subtle.digest=((...args:Parameters<typeof digest>)=>new Promise((resolve,reject)=>setTimeout(()=>digest(...args).then(resolve,reject),300))) as typeof digest;});}
test('closing while apply waits for its digest cancels without writing or adding history',async({page})=>{
 await openEditor(page);await fixture(page);const before=await model(page),history=await page.evaluate(()=>window.pskl.app.historyService.currentIndex);await open(page);await generate(page);await delayApplyDigest(page);await page.locator('#procedural-apply').click();await page.locator('#procedural-close').click();await wait(450);expect(await model(page)).toEqual(before);expect(await page.evaluate(()=>window.pskl.app.historyService.currentIndex)).toBe(history);
});
test('an edit while apply waits for its digest prevents overwriting the new state',async({page})=>{
 await openEditor(page);await fixture(page);await open(page);await generate(page);await delayApplyDigest(page);await page.locator('#procedural-apply').click();await page.evaluate(()=>window.pskl.app.piskelController.getCurrentFrame().setPixel(0,0,0xff0000ff));await expect(page.locator('#procedural-message')).toContainText('document changed');const current=await model(page);expect(current.layers.length).toBe(1);expect(current.layers[0].frames[0][0]).toBe(0xff0000ff);expect(current.recipes).toEqual([]);
});

test('partial-alpha project palette stays exact through generation, native PNG and saved reopening',async({page})=>{
 await openEditor(page);await fixture(page);await project(page,'RGBA');await page.locator('#studio-precision-open').click();await expect(page.locator('#studio-precision')).not.toHaveAttribute('aria-busy','true');await page.locator('#precision-size').selectOption('16');await page.locator('#precision-palette').fill('#56341233,#32547680');await page.locator('#precision-save-profile').click();await expect(page.locator('#precision-message')).toContainText('profile saved');await expect(page.locator('#studio-precision')).not.toHaveAttribute('aria-busy','true');await page.locator('#precision-close').click();
 await open(page);await generate(page,'sand',7);await page.locator('#procedural-apply').click();await expect(page.locator('#studio-procedural')).not.toBeVisible();const result=await model(page),rgba=result.layers[result.layer].frames[0];expect(digest(rgba)).toBe(vectors.vectors.find(v=>v.recipe.material==='sand'&&v.recipe.seed===7)!.sha256);
 await openExportSettingsPanel(page);const png=await downloadPngExport(page);expect([png.width,png.height]).toEqual([16,32]);expect(Array.from({length:256},(_,i)=>png.rgbaAt(i%16,Math.floor(i/16)))).toEqual(rgba.map(n=>[n&255,(n>>>8)&255,(n>>>16)&255,n>>>24]));
 await save(page,'Partial');await page.locator('#library-close').click();await page.reload();await library(page);await select(page,'Partial');await openAsset(page);expect((await model(page)).layers).toEqual(result.layers);expect((await model(page)).recipes).toEqual(result.recipes);
});

test('offline normal map exports two aligned native PNGs without changing the document', async ({page,context}) => {
  await openEditor(page); await fixture(page);
  const before = await model(page);
  await context.setOffline(true);
  await open(page);
  await page.locator('#procedural-normal-enabled').check();
  await generate(page, 'stone');
  const normalPreview = page.locator('#procedural-normal-preview');
  await expect(normalPreview).toBeVisible();
  const capture = async (id: string, filename: string) => {
    const pending = page.waitForEvent('download');
    await page.locator(id).click();
    const dl = await pending;
    expect(dl.suggestedFilename()).toBe(filename);
    return fs.readFile((await dl.path())!);
  };
  const color = await capture('#procedural-download-color', 'stone-16-123456789.png');
  const normal = await capture('#procedural-download-normal', 'stone-16-123456789_normal.png');
  const raw = (png: Buffer, format: number, stride: number) => {
    expect([png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]]).toEqual([16,16,8,format]);
    expect(png.toString('ascii',37,41)).toBe('IDAT');
    const rows = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
    const step = 1 + 16 * stride;
    return Buffer.concat(Array.from({length:16}, (_, y) => rows.subarray(y*step+1,(y+1)*step)));
  };
  const rgb = raw(normal, 2, 3);
  expect(createHash('sha256').update(rgb).digest('hex')).toBe('9e1ec65810c19ff14727bdddb81cfd0c0ec9c600c5530ba5bc65c4493931d241');
  expect(createHash('sha256').update(raw(color, 6, 4)).digest('hex')).toBe(vectors.vectors.find(v=>v.recipe.material==='stone'&&v.recipe.size===16&&v.recipe.seed===123456789)!.sha256);
  expect(await model(page)).toEqual(before);
  await page.locator('#procedural-normal-strength').fill('0');
  await expect(normalPreview).not.toBeVisible();
  await expect(page.locator('#procedural-download-normal')).not.toBeVisible();
  await expect(page.locator('#procedural-apply')).toBeDisabled();
  await page.locator('#procedural-generate').click();
  await ready(page);
  expect(await normalPreview.evaluate((c: HTMLCanvasElement)=>Array.from(c.getContext('2d')!.getImageData(0,0,1,1).data))).toEqual([128,128,255,255]);
  await generate(page, 'wood');
  await expect(page.locator('#procedural-normal-enabled')).not.toBeVisible();
  await expect(normalPreview).not.toBeVisible();
  expect(await model(page)).toEqual(before);
});
