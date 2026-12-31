import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.argv[2]||'public');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const {layout,dockFractions,dockGrowth}=await import(pathToFileURL(path.join(root,'adventure-crafted/home-v3/layout.mjs')));
const assets=JSON.parse(fs.readFileSync(path.join(dir,'assets.json'),'utf8'));
const tabs=['map','rating','home','team','shop'];
assert.deepEqual(assets.map(m=>m.name),tabs.map(n=>n+'.webp'));
let bytes=0;
for(const m of assets){
 const b=fs.readFileSync(path.join(root,'adventure-crafted/dock-b10',m.name));
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
 assert.equal(b.length,m.bytes);assert.equal(b.subarray(0,4).toString(),'RIFF');
 assert.equal(b.subarray(12,16).toString(),'VP8X');assert(b[20]&0x10,'alpha required');
 assert(m.width<=320&&m.height<=320);bytes+=b.length;
}
assert(bytes<180000,'dock sprite download budget');
const css=read('adventure-crafted/dock-b10/dock.css'),shared=read('shared-dock.js'),runtime=read('adventure-crafted/home-v3/runtime.mjs');
assert(css.includes('border:0!important;border-radius:0!important;box-shadow:none!important'));
assert(css.includes('button:not([data-tab="map"])')&&css.includes('#b293f0')&&css.includes('#8755c9'));
assert(css.includes('background:var(--ux32-blue-rail)!important;')&&css.includes('transition:bottom var(--ux32-duration)'));
assert(css.includes('prefers-reduced-motion:reduce')&&!/\b(?:animation|backdrop-filter|will-change):/.test(css));
assert(shared.includes("adventure-crafted/dock-b10/'+name+'.webp?v=1")&&shared.includes('reduced?0:280'));
assert(shared.includes('if(onSelect)onSelect(i);else if(active!==i)go(i)'));
assert(runtime.includes("dock-b10/'+dockIconNames[name]+'.webp?v=1")&&runtime.includes('if(externalDock)return;'));
assert(runtime.includes('B.01–B.05: planar faces with a single common rail'));
const entries=[path.resolve('index.html'),path.join(root,'campaign.html')].filter(p=>fs.existsSync(p));
for(const f of entries){
 const html=fs.readFileSync(f,'utf8');
 assert(html.includes('shared-dock.js?v=3&dock=b10'));
 assert(html.indexOf('dock-b10/dock.css?v=1')>html.indexOf('hud-v4.css?v=2'));
}
let cases=0,transitions=0;
for(const [w,h,safe] of [[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[405,880,{top:62,bottom:34}],[420,912,{top:62,bottom:34}],[430,932,{top:59,bottom:34}],[390,645,{top:47,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]]){
 const l=layout(w,h,safe,'jungle'),u=l.u,g=dockGrowth(u,h),lens=l.lens[3],rail=u*.018254;
 for(const [i,m] of assets.entries()){
  for(const selected of [false,true]){
   const maxW=u*(selected?.2365:.1492),maxH=u*(selected?.164+g*.98:.131+g*.69);
   const bottom=u*(selected?.045+g*.117:.026+g*.065);
   const s=Math.min(maxW/m.width,maxH/m.height),iw=m.width*s,ih=m.height*s;
   assert(iw<=u*(selected?.32:.17)+1e-6);
   assert(bottom+ih<=lens+1e-6,'no overflow past reserved upper hit area');
   if(selected)assert(bottom+ih>l.bar[3],'selected art must overlap rail');
   else assert(bottom+ih<=l.bar[3]-rail+1e-6,'inactive icon stays below rail');
   cases++;
  }
 }
 for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(a!==b)for(let j=0;j<=10;j++){
  const p=j/10,from=dockFractions(a),to=dockFractions(b);
  const slots=from.map((r,i)=>({left:r.left+(to[i].left-r.left)*p,width:r.width+(to[i].width-r.width)*p}));
  assert(Math.abs(slots[0].left)<1e-9);assert(Math.abs(slots[4].left+slots[4].width-1)<1e-9);
  for(let i=0;i<4;i++)assert(Math.abs(slots[i].left+slots[i].width-slots[i+1].left)<1e-9);
  transitions++;
 }
}
console.log('[Dock B10] PASS '+cases+' icon layout cases, '+transitions+' contiguous frames, 5 RGBA art assets ('+bytes+' bytes), one rail and native routes.');
