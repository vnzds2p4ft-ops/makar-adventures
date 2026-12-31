import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const pub=path.resolve(process.argv[2]||'public'),root=path.join(pub,'adventure-crafted/home-v3');
const {layout,dockFractions}=await import(pathToFileURL(path.join(root,'layout.mjs')));
const {dockC0401Layout,dockC0401Metrics}=await import(pathToFileURL(path.join(root,'dock-c0401.mjs')));
const {hudLayoutV4}=await import(pathToFileURL(path.join(root,'hud-v4.mjs')));
const {homeC03Layout}=await import(pathToFileURL(path.join(root,'reference-home.mjs')));
const css=fs.readFileSync(path.join(pub,'adventure-crafted/dock-c0401/dock.css'),'utf8');
const rt=fs.readFileSync(path.join(root,'runtime.mjs'),'utf8');
assert(css.includes('env(safe-area-inset-bottom,0px)'));
assert(css.includes('--ux32-blue-rail:linear-gradient')&&!css.includes('data-ux32-selected] .ux32-rail'));
assert(css.includes('inset:1px 1px 0')&&css.includes('var(--c0401-caption-inset)'));
assert(rt.includes("dockC0401Layout(baseLayout(...args))")&&rt.includes('if(externalDock)return;'));
assert(rt.includes('homeC03Layout(hudLayoutV4(layout(w,h,safe,world)),!!reference)'));
let cases=0;
for(const [w,h,safe] of [[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[405,880,{top:62,bottom:34}],[420,912,{top:62,bottom:34}],[430,932,{top:59,bottom:34}],[390,645,{top:47,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}],[420,912,{}]]){
 const base=layout(w,h,safe,'jungle'),newL=dockC0401Layout(base),l=homeC03Layout(hudLayoutV4(newL),true),m=dockC0401Metrics(l.u,h,safe.bottom||0);
 assert.deepEqual(l.hud,hudLayoutV4(base).hud);
 assert(m.captionInset>=(safe.bottom||0));
 assert(m.selectedBottom+m.selectedHeight<=m.lensHeight+1e-6);
 assert(m.iconBottom+m.iconHeight<=m.barHeight-m.rail+1e-6);
 assert(m.lift<=l.u*.035+1e-6);
 assert(m.selectedHeight>0&&m.iconHeight>0);
 for(const k of ['tasks','events','play'])assert(l[k][1]+l[k][3]<l.barY,'scene hit overlaps dock '+k);
 for(let i=0;i<5;i++){
  assert.equal(l.tabs[i].box[0],base.tabs[i].box[0]);assert.equal(l.tabs[i].box[2],base.tabs[i].box[2]);
  assert.equal(l.hits.find(t=>t.name===l.tabs[i].name),l.tabs[i]);
  const f=dockFractions(i);assert(Math.abs(f.reduce((acc,b)=>acc+b.width,0)-1)<1e-9);cases++;
 }
}
for(const file of [path.resolve('index.html'),path.join(pub,'campaign.html')].filter(f=>fs.existsSync(f))){
 const html=fs.readFileSync(file,'utf8');assert(html.includes('dock-c0401/dock.css?v=1')&&html.indexOf('dock-c0401/dock.css?v=1')>html.indexOf('dock-b10/dock.css?v=1'));
}
console.log('[Dock C04.01] PASS '+cases+' device/tab checks; safe captions, exclusive dock and scene hits, bounded icon geometry, unchanged HUD.');
