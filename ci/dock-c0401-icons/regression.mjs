import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),pub=path.resolve(process.argv[2]||'public'),home=path.join(pub,'adventure-crafted/home-v3');
const read=p=>fs.readFileSync(p,'utf8'),manifest=JSON.parse(read(path.join(dir,'assets.json')));
const tabs=['map','rating','home','team','shop'];assert.deepEqual(manifest.map(m=>m.name),tabs.map(t=>t+'.webp'));
let bytes=0;
for(const m of manifest){
 const b=fs.readFileSync(path.join(pub,'adventure-crafted/dock-c0401-icons',m.name));bytes+=b.length;
 assert.equal(b.length,m.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
 assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');assert.equal(b.subarray(12,16).toString(),'VP8X');assert(b[20]&0x10,'transparent alpha');
 assert(m.width<=320&&m.height<=320&&m.width>0&&m.height>0);
 const previous=fs.readFileSync(path.join(pub,'adventure-crafted/dock-b10',m.name));assert.notEqual(crypto.createHash('sha256').update(previous).digest('hex'),m.sha256,'must not use old art');
}
assert(bytes<120000,'small asset budget');
const shared=read(path.join(pub,'shared-dock.js')),rt=read(path.join(home,'runtime.mjs'));
assert(shared.includes("const url=name=>new URL('adventure-crafted/dock-c0401-icons/'+name+'.webp?v=1'"));
assert(shared.includes('im.src=legacyUrl(tabs[i])')&&shared.includes('if(onSelect)onSelect(i);else if(active!==i)go(i)'));
assert(rt.includes("dockIconNames[name]?new URL('../dock-c0401-icons/'+dockIconNames[name]+'.webp?v=1'"));
assert(rt.includes('image(legacyDockIconUrl(key)).catch(')&&rt.includes('if(externalDock)return;'));
for(const f of [path.resolve('index.html'),path.join(pub,'campaign.html')].filter(f=>fs.existsSync(f)))assert(read(f).includes('shared-dock.js?v=3&dock=b10&icons=c0401'));
const {layout}=await import(pathToFileURL(path.join(home,'layout.mjs')));
const {dockC0401Metrics}=await import(pathToFileURL(path.join(home,'dock-c0401.mjs')));
let count=0;
for(const [w,h,safe] of [[320,568,0],[375,667,0],[390,844,34],[420,912,34],[430,932,34],[390,645,34],[768,1024,20],[844,390,21]]){
 const l=layout(w,h,{bottom:safe},'jungle'),u=l.u,m=dockC0401Metrics(u,h,safe);
 for(const a of manifest)for(const selected of [false,true]){
  const maxW=u*(selected?.2365:.1492),maxH=selected?m.selectedHeight:m.iconHeight,bottom=selected?m.selectedBottom:m.iconBottom;
  const scale=Math.min(maxW/a.width,maxH/a.height),ih=a.height*scale;
  assert(ih>0&&bottom+ih<=(selected?m.lensHeight:m.barHeight-m.rail)+1e-6);count++;
 }
}
console.log('[Dock C04.01 Icons] PASS '+count+' sprite/device checks, five new alpha art files ('+bytes+' bytes), explicit legacy fallback, preserved routes.');
