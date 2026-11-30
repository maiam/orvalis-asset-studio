import test,{expect,Page} from '@playwright/test';
import fs from 'node:fs/promises';
import {openEditor,setPiskelFromGrid,gridFromColorRows,setPrimaryColor,drawAtPixel,getPixelColor,downloadPiskelFile,undo,redo,wait,resizeSprite} from '../../testutils';
async function library(page:Page){await page.locator('#studio-library-open').click();await expect(page.locator('#studio-library')).toBeVisible();await ready(page);}
async function ready(page:Page){await expect(page.locator('#studio-library')).not.toHaveAttribute('aria-busy','true');}
async function create(page:Page,name='Orvalis'){await page.locator('#library-project-name').fill(name);await page.locator('#library-create-project').click();await expect(page.locator('#library-message')).toContainText('Project created');await ready(page);}
async function saveNew(page:Page,name='Water'){await page.locator('#library-name').fill(name);await page.locator('#library-category').fill('water');await page.locator('#library-save-new').click();await expect(page.locator('#library-message')).toContainText('Revision saved');await ready(page);}
async function select(page:Page,name='Water'){await page.locator('.library-asset').filter({hasText:name}).first().click();await expect(page.locator('#library-details')).toContainText(name);await ready(page);}
async function close(page:Page){await page.locator('#library-close').click();await expect(page.locator('#studio-library')).not.toBeVisible();}
async function contents(page:Page){return page.evaluate(()=>{const p=window.pskl.app.piskelController.getPiskel();return {width:p.getWidth(),height:p.getHeight(),fps:p.getFPS(),hidden:p.hiddenFrames,layers:p.getLayers().map((l:any)=>({name:l.getName(),opacity:l.getOpacity(),frames:l.getFrames().map((f:any)=>Array.from(f.pixels))}))};});}
async function records(page:Page){return page.evaluate(async()=>{const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('orvalis.asset-library',1);r.onsuccess=()=>resolve(r.result);r.onerror=reject;});try{return await new Promise<any>((resolve,reject)=>{const tx=db.transaction(['projects','assets','revisions']);const result:any={};for(const name of ['projects','assets','revisions']){const r=tx.objectStore(name).getAll();r.onsuccess=()=>result[name]=r.result;}tx.oncomplete=()=>resolve(result);tx.onabort=reject;});}finally{db.close();}});}

test('library preserves layered animation, metadata and pixels across reload, approval and historical reopening',async({page})=>{
 await openEditor(page);
 await page.evaluate(()=>{const {Frame,Layer,Piskel}=window.pskl.model;const a=new Frame(2,2);a.setPixel(0,0,'#ff000080');a.setPixel(0,1,'#12345633');const b=new Frame(2,2);b.setPixel(1,1,'#00ff00');const l=Layer.fromFrames('Água',[a,b]);l.setOpacity(0.5);const top=Layer.fromFrames('Espuma',[new Frame(2,2),new Frame(2,2)]);const p=Piskel.fromLayers([l,top],7,{name:'River',description:'alpha'});p.hiddenFrames=[1];window.pskl.app.piskelController.setPiskel(p);});
 const before=await contents(page);await library(page);await create(page);await saveNew(page);
 await page.locator('#library-status-approved').click();await ready(page);await expect(page.locator('#library-details')).toContainText('approved');
 await page.reload();await library(page);await select(page);await page.locator('#library-open-asset').click();await expect(page.locator('#studio-library')).not.toBeVisible();expect(await contents(page)).toEqual(before);
 // Create a real edit through the editor without replacing its asset association.
 await setPrimaryColor(page,'#0000ff');await drawAtPixel(page,1,0);await undo(page);await wait(100);await redo(page);await resizeSprite(page,3,3);await library(page);await expect(page.locator('#library-save')).toBeEnabled();await page.locator('#library-name').fill('River');await page.locator('#library-category').fill('rivers');await page.locator('#library-save').click();await ready(page);await expect(page.locator('#library-history li')).toHaveCount(2);
 const data=await records(page);expect(data.assets[0].name).toBe("River");expect(data.assets[0].category).toBe("rivers");
 // Order stores by UUID is unrelated to revision number.
 const sorted=data.revisions.sort((a:any,b:any)=>a.number-b.number);expect(sorted.map((r:any)=>r.status)).toEqual(['approved','draft']);expect(data.assets[0].approvedRevisionId).toBe(sorted[0].id);
 await page.locator('#library-history li').last().getByRole('button',{name:'Open revision',exact:true}).click();await expect(page.locator('#studio-library')).not.toBeVisible();expect(await contents(page)).toEqual(before);
});

test('search, rename and duplicate preserve identity and isolate projects',async({page})=>{
 await openEditor(page);await setPiskelFromGrid(page,gridFromColorRows(['R.','..']));await library(page);await create(page);await saveNew(page);const initial=await records(page);
 page.once('dialog',d=>d.accept('River renamed'));await page.locator('#library-rename').click();await ready(page);await expect(page.locator('.library-asset')).toContainText('River renamed');expect((await records(page)).assets[0].id).toBe(initial.assets[0].id);
 await page.locator('#library-duplicate').click();await ready(page);await expect(page.locator('.library-asset')).toHaveCount(2);const cloned=await records(page);expect(new Set(cloned.assets.map((a:any)=>a.headRevisionId)).size).toBe(2);
 await page.locator('#library-search').fill('RENAMED');await expect(page.locator('.library-asset')).toHaveCount(2);await page.locator('#library-filter').fill('missing');await expect(page.locator('.library-asset')).toHaveCount(0);await page.locator('#library-filter').fill('water');await expect(page.locator('.library-asset')).toHaveCount(2);
 await create(page,'MundoBlocos');await expect(page.locator('#library-save')).toBeDisabled();await page.locator('#library-search').fill('');await saveNew(page,'Water');await expect(page.locator('.library-asset')).toHaveCount(1);const final=await records(page);expect(final.projects).toHaveLength(2);expect(final.assets).toHaveLength(3);
});

test('imports actual PNG and piskel files and round-trips a project backup',async({page},testInfo)=>{
 await openEditor(page);await setPiskelFromGrid(page,gridFromColorRows(['RG','B.']));
 const png=await page.evaluate(()=>window.pskl.app.getFirstFrameAsPng());const piskelPath=await downloadPiskelFile(page);const files={png,piskel:await fs.readFile(piskelPath,'utf8')};
 await library(page);await create(page);await page.locator('#library-import').setInputFiles({name:'tile.png',mimeType:'image/png',buffer:Buffer.from(files.png.split(',')[1],'base64')});await expect(page.locator('#library-message')).toContainText('Asset imported');await ready(page);
 const edited=JSON.parse(files.piskel);edited.piskel.fps=7;await page.locator('#library-name').fill('Animation');
 await page.locator('#library-import').setInputFiles({name:'tile.piskel',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(edited))});await ready(page);await expect(page.locator('.library-asset')).toHaveCount(2);
 const backupDownload=page.waitForEvent('download');await page.locator('#library-export').click();const download=await backupDownload;const backupPath=testInfo.outputPath('project.json');await download.saveAs(backupPath);const backup=JSON.parse(await fs.readFile(backupPath,'utf8'));expect(backup.assets).toHaveLength(2);await ready(page);
 await page.locator('#library-restore').setInputFiles(backupPath);await expect(page.locator('#library-message')).toContainText('project already exists');await ready(page);expect((await records(page)).assets).toHaveLength(2);
 // Clear only this isolated browser context's test library, then restore through the real UI.
 await page.reload();await page.evaluate(async()=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.deleteDatabase('orvalis.asset-library');r.onsuccess=()=>resolve();r.onerror=reject;});});await library(page);await page.locator('#library-restore').setInputFiles(backupPath);await expect(page.locator('#library-message')).toContainText('Project restored');await ready(page);const restored=await records(page);expect(restored.assets.sort((a:any,b:any)=>a.id.localeCompare(b.id))).toEqual(backup.assets.sort((a:any,b:any)=>a.id.localeCompare(b.id)));expect(restored.revisions.sort((a:any,b:any)=>a.id.localeCompare(b.id))).toEqual(backup.revisions.sort((a:any,b:any)=>a.id.localeCompare(b.id)));
 await select(page,'Animation');await page.locator('#library-open-asset').click();await expect(page.locator('#studio-library')).not.toBeVisible();expect(await page.evaluate(()=>window.pskl.app.piskelController.getPiskel().getFPS())).toBe(7);expect(await getPixelColor(page,0,0)).toBe(0xff0000ff);expect(await getPixelColor(page,1,1)).toBe(0);
});

test('two tabs detect a stale save and preserve the winning revision',async({page,context})=>{
 await openEditor(page);await setPiskelFromGrid(page,gridFromColorRows(['R.','..']));await library(page);await create(page);await saveNew(page);await close(page);
 const second=await context.newPage();await openEditor(second);await library(second);await select(second);await second.locator('#library-open-asset').click();
 await setPrimaryColor(page,'#00ff00');await drawAtPixel(page,1,0);await library(page);await page.locator('#library-save').click();await ready(page);
 await setPrimaryColor(second,'#0000ff');await drawAtPixel(second,1,0);await library(second);await second.locator('#library-save').click();await expect(second.locator('#library-message')).toContainText('changed in another tab');await ready(second);const data=await records(page);expect(data.revisions).toHaveLength(2);await second.close();
});

test('quota failure leaves previous document readable and displays a storage error',async({page})=>{
 await openEditor(page);await setPiskelFromGrid(page,gridFromColorRows(['R.','..']));await library(page);await create(page);await saveNew(page);const before=await records(page);
 await page.evaluate(()=>{const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args:any[]){if(this.name==='assets')throw new DOMException('Full','QuotaExceededError');return put.apply(this,args as [any]);};});
 await page.locator('#library-save').click();await expect(page.locator('#library-message')).toContainText('last saved revision is preserved');await ready(page);expect(await records(page)).toEqual(before);
});

test('native modal is usable in Portuguese in a small window with focus restoration',async({page})=>{
 await page.setViewportSize({width:800,height:600});await page.goto('/');await page.locator('#studio-files-toggle').click();await library(page);await expect(page.locator('#studio-library h2')).toHaveText('Biblioteca de assets');await page.locator('#library-project-name').fill('Orvalis');await page.locator('#library-create-project').click();await expect(page.locator('#library-message')).toContainText('Projeto criado');await page.keyboard.press('Escape');await expect(page.locator('#studio-library')).not.toBeVisible();await expect(page.locator('#studio-library-open')).toBeFocused();
});

test('closing a tab during a real pending write cannot publish a partial revision',async({page,context})=>{
 await openEditor(page);await setPiskelFromGrid(page,gridFromColorRows(['R.','..']));await library(page);await create(page);await saveNew(page);const before=await records(page);
 await page.evaluate(()=>{const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(value:any,key?:IDBValidKey){const request=put.call(this,value,key);if(this.name==='assets'){
   (window as any).libraryWritePending=true;const store=this;const keepAlive=()=>{const r=store.get(value.id);r.onsuccess=keepAlive;};keepAlive();
 }return request;};});
 await page.locator('#library-save').click();await expect.poll(()=>page.evaluate(()=>(window as any).libraryWritePending)).toBe(true);await page.close();
 const reopened=await context.newPage();await openEditor(reopened);await library(reopened);const after=await records(reopened);expect(after).toEqual(before);await select(reopened);await reopened.locator('#library-open-asset').click();await expect(reopened.locator('#studio-library')).not.toBeVisible();expect(await getPixelColor(reopened,0,0)).toBe(0xff0000ff);
});

test('library imports legacy piskel v0 and v1 through the existing decoders',async({page})=>{
 await openEditor(page);await library(page);await create(page,'Archive');
 const grid=[['#ff000080','TRANSPARENT'],['TRANSPARENT','#00ff00']];
 const files=[ [grid], {modelVersion:1,piskel:{width:2,height:2,layers:[JSON.stringify({name:'Legacy layer',frames:[JSON.stringify(grid)]})]}} ];
 for(let index=0;index<files.length;index++){
   if(index)await library(page);
   await page.locator('#library-name').fill('Legacy '+index);
   await page.locator('#library-import').setInputFiles({name:'legacy-v'+index+'.piskel',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(files[index]))});
   await expect(page.locator('.library-asset')).toHaveCount(index+1);await ready(page);
   await page.locator('#library-open-asset').click();await expect(page.locator('#studio-library')).not.toBeVisible();
   expect(await getPixelColor(page,0,0)).toBe(0x800000ff);expect(await getPixelColor(page,1,1)).toBe(0xff00ff00);
 }
});
