// Evidence of the comparison procedure, run from the temporary review workspace.
// Paths below describe that workspace, not a project build command.
const fs=require('fs'),path=require('path');
const {PNG}=require('./repo/node_modules/pngjs');
const {Resvg}=require('./repo/node_modules/@resvg/resvg-js');
const repo=path.resolve(__dirname,'repo');
const old=path.join(repo,'tests/e2e/playwright/visual/snapshots');
const next=path.resolve(__dirname,'baselines');
const output=path.resolve(__dirname,'review');fs.mkdirSync(output,{recursive:true});
const files=fs.readdirSync(old).filter(f=>f.endsWith('.png')).sort();
const find=(dir,name)=>{for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,ent.name);if(ent.isDirectory()){const v=find(p,name);if(v)return v}else if(ent.name===name)return p}};
const records=[];let tiles=[];
for(const f of files){const a=PNG.sync.read(fs.readFileSync(path.join(old,f)));const p=find(next,f);if(!p)throw Error('Missing '+f);const b=PNG.sync.read(fs.readFileSync(p));if(a.width!==b.width||a.height!==b.height)throw Error('Size changed '+f);let count=0,minX=a.width,minY=a.height,maxX=-1,maxY=-1;const diff=new PNG({width:a.width,height:a.height});
for(let i=0;i<a.width*a.height;i++){let changed=false;for(let c=0;c<4;c++)if(a.data[i*4+c]!==b.data[i*4+c])changed=true;const x=i%a.width,y=Math.floor(i/a.width);if(changed){count++;minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY);diff.data.set([255,210,0,255],i*4)}else{const gray=Math.round((b.data[i*4]+b.data[i*4+1]+b.data[i*4+2])/3*.4);diff.data.set([gray,gray,gray,255],i*4)}}
fs.writeFileSync(path.join(output,f),PNG.sync.write(diff));records.push({file:f,width:a.width,height:a.height,changedPixels:count,bounds:count?[minX,minY,maxX,maxY]:null});
tiles.push({f,p,d:path.join(output,f)});
}
fs.writeFileSync(path.join(output,'review.json'),JSON.stringify(records,null,2));
for(let start=0;start<tiles.length;start+=12){let content='';const group=tiles.slice(start,start+12);group.forEach((t,j)=>{const x=j%3*480,y=Math.floor(j/3)*290;const uri=fs.readFileSync(t.d).toString('base64');content+=`<text x="${x+8}" y="${y+18}" font-size="12" fill="white">${t.f}</text><image x="${x}" y="${y+24}" width="476" height="260" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${uri}"/>`});const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1160"><rect width="100%" height="100%" fill="#151921"/>${content}</svg>`;fs.writeFileSync(path.join(output,`page-${start/12+1}.png`),new Resvg(svg).render().asPng());}
console.log(JSON.stringify({screenshots:records.length,changed:records.filter(r=>r.changedPixels).length,unchanged:records.filter(r=>!r.changedPixels).length,maxChanged:Math.max(...records.map(r=>r.changedPixels))}));
