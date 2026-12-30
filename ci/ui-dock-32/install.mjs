import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dockFractions} from './geometry.mjs';
import {applyHud32} from './hud.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const names=['map','rating','home','team','shop'];
const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s);
function once(s,a,b,label){
 if(s.includes(b))return s;
 assert.equal(s.split(a).length,2,'UI Dock 3.2 anchor: '+(label||a.slice(0,75)));
 return s.replace(a,b);
}
export function applyDock32(pub,entries){
 // Decode compressed art at build time, never in the player session.
 const assets=path.join(pub,'adventure-crafted/dock-32');fs.mkdirSync(assets,{recursive:true});
 for(const name of names){
  const {sha256,base64}=JSON.parse(read(path.join(dir,name+'.json'))),b=Buffer.from(base64,'base64');
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),sha256);
  assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');assert(b.length<40000);
  fs.writeFileSync(path.join(assets,name+'.webp'),b);
 }
 fs.copyFileSync(path.join(dir,'dock.css'),path.join(assets,'dock.css'));
 const file=path.join(pub,'shared-dock.js');
 let s=read(file);
 if(!s.includes('UX32_EXPANDING_DOCK')){
  // The old raster path stays available to other variants and older tests,
  // but normal V3 navigation does not request a new flattened raster per tap.
  s=once(s,"  if(crafted){\n   const src=new URL('adventure-crafted/controls/dock-'+tabs[i]+'-smooth.png',document.baseURI).href;",
   "  if(crafted){\n   if(!nav.dataset.ux32){\n   const src=new URL('adventure-crafted/controls/dock-'+tabs[i]+'-smooth.png',document.baseURI).href;",'legacy raster start');
  s=once(s,"x+=widths[n];});\n  }else plate.style.transform", "x+=widths[n];});\n   }\n  }else plate.style.transform",'legacy raster end');
  const start=s.indexOf('/* HOME_V3_DOM_DOCK_SKIN */'),end=s.indexOf('\n})();',start);
  assert(start>0&&end>start,'existing single shared visual skin');
  const skin=read(path.join(dir,'skin.js')).replace('/*__DOCK_GEOMETRY__*/',dockFractions.toString());
  s=s.slice(0,start)+skin+s.slice(end+'\n})();'.length);
  write(file,s);
 }
 const home=path.join(pub,'adventure-crafted/home-v3'),layout=path.join(home,'layout.mjs'),runtime=path.join(home,'runtime.mjs');
 s=read(layout);
 s=once(s,'export const DOCK_BAR_RATIO=.185,DOCK_LENS_RATIO=.238,SWITCH_OPACITY=.60;',
  'export const DOCK_BAR_RATIO=.185,DOCK_LENS_RATIO=.238,SWITCH_OPACITY=.60;\nexport const dockGrowth=(u,h)=>Math.min(.029,Math.max(0,(h/u-1.82)*.16));','adaptive dock growth');
 s=once(s,'barH=u*DOCK_BAR_RATIO,lensH=u*DOCK_LENS_RATIO','barH=u*(DOCK_BAR_RATIO+dockGrowth(u,h)),lensH=u*(DOCK_LENS_RATIO+dockGrowth(u,h))','adaptive dock heights');
 s=once(s,'export function layout(w,h,safe={},world){','export '+dockFractions.toString()+'\nexport function layout(w,h,safe={},world){','shared slot geometry');
 s=once(s,"const tabs=TABS.map((name,i)=>({name,box:r(i*.2,i===2?lensY:barY,.2,dockBottom-(i===2?lensY:barY))}));",
  "const tabs=dockFractions(2).map((slot,i)=>({name:TABS[i],box:r(slot.left,slot.selected?lensY:barY,slot.width,dockBottom-(slot.selected?lensY:barY))}));");
 // The legacy name denotes reserved active icon bounds, not a painted lens.
 s=once(s,'lens:r(.3875,lensY,.225,lensH)','lens:tabs[2].box');
 write(layout,s);
 s=read(runtime);
 s=once(s,"'./layout.mjs?v=13'","'./layout.mjs?v=16'","layout cache key");
 s=once(s,"const imageUrl=name=>name==='icons/gem'?", "const dockIconNames=Object.freeze({'icons/map':'map','icons/ranking':'rating','icons/home':'home','icons/team':'team','icons/shop':'shop'});\nconst imageUrl=name=>dockIconNames[name]?new URL('../dock-32/'+dockIconNames[name]+'.webp?v=1',import.meta.url).href:name==='icons/gem'?");
 s=once(s,"list.map(async key=>[key,await image(imageUrl(key))])", "list.map(async key=>[key,await image(imageUrl(key)).catch(error=>{if(dockIconNames[key])return image(new URL('assets/'+key+'.webp',import.meta.url).href);throw error;})])",'fallback icon loading');
 if(!s.includes('only used if the shared dock cannot mount')){
  const start=s.indexOf('function paintDock('),end=s.indexOf('export async function createAdventureCraftedHome',start);
  assert(start>0&&end>start,'canvas fallback anchor');
  s=s.slice(0,start)+read(path.join(dir,'fallback.txt'))+s.slice(end);
 }
 write(runtime,s);
 applyHud32(pub);
 for(const entry of entries){
  s=read(entry);s=once(s,'src="./shared-dock.js?v=2"','src="./shared-dock.js?v=3"','shared dock cache key');
  const tag='<link rel="stylesheet" href="./adventure-crafted/dock-32/dock.css?v=3">';
  if(!s.includes(tag)){assert.equal(s.split('</head>').length,2);s=s.replace('</head>',tag+'</head>');}
  write(entry,s);
 }
}
if(process.argv[2]==='--dist'){
 const root=path.resolve(process.argv[3]);applyDock32(root,[path.join(root,'index.html'),path.join(root,'campaign.html')]);
}else if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=path.resolve(dir,'../../puzzling-potions');
 applyDock32(path.join(root,'public'),[path.join(root,'index.html'),path.join(root,'public/campaign.html')]);
 const home=path.join(root,'src/ui/AdventureCraftedHome.ts');
 write(home,once(read(home),'home-v3/runtime.mjs?v=31','home-v3/runtime.mjs?v=34','Home runtime cache key'));
}
