import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
import crypto from 'node:crypto';
import {dockFractions} from './geometry.mjs';
const root=path.resolve(process.argv[2]||'public');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const tabs=['map','rating','home','team','shop'],labels=['Карта','Рейтинг','Главная','Команда','Магазин'];
const near=(x,y)=>assert(Math.abs(x-y)<1e-7,x+' != '+y);
const {layout,DOCK_BAR_RATIO,DOCK_LENS_RATIO,dockGrowth,WORLDS,dockFractions:compiled}=await import(pathToFileURL(path.join(root,'adventure-crafted/home-v3/layout.mjs')));
const dock=read('shared-dock.js'),css=read('adventure-crafted/dock-32/dock.css'),runtime=read('adventure-crafted/home-v3/runtime.mjs');
const {bannerSourceCrop,createBannerMotion,BANNER_PANORAMA_WIDTH,BANNER_PANORAMA_HEIGHT}=await import(pathToFileURL(path.join(root,'adventure-crafted/home-v3/banner-motion.mjs')));
const img={width:800,height:250};
const canvasCalls=[],surfaces=[];
const g=new Proxy({}, {get(target,k){if(k==='createRadialGradient'||k==='createLinearGradient')return()=>({addColorStop(){}});return target[k]||((...args)=>{if(k==='roundRect'||k==='ellipse')canvasCalls.push([k,args]);});},set(target,k,v){target[k]=v;return true;}});
const motion=createBannerMotion((width,height)=>{const c={width,height,getContext:()=>g};surfaces.push(c);return c;},{reduceMotion:()=>false,hidden:()=>false});
for(const [i,w] of [390,405,420,430].entries()){
 const l=layout(w,932,{top:62,bottom:34},'jungle'),ratio=l.banner[2]/l.banner[3],crop=bannerSourceCrop(img,ratio);
 assert(crop[0]>=0&&crop[1]>=0&&crop[0]+crop[2]<=img.width+.001&&crop[1]+crop[3]<=img.height+.001);
 near(crop[2]/crop[3],ratio);
 const frame=motion.frame(i*50,true,img,'atlantis',l.banner,l);
 assert.equal(frame.canvas,surfaces[0]);assert.equal(frame.canvas.width,BANNER_PANORAMA_WIDTH);assert.equal(frame.canvas.height,BANNER_PANORAMA_HEIGHT);
}
assert.equal(surfaces.length,5);assert(canvasCalls.some(([k,args])=>k==='roundRect'&&args[0]>0));assert(canvasCalls.some(([k])=>k==='ellipse'));motion.destroy();

assert(dock.includes('UX32_EXPANDING_DOCK')&&dock.includes("if(onSelect)onSelect(i);else if(active!==i)go(i)")&&dock.includes('controller.acquireV3HomeDock'));
assert(!dock.includes('className=\'v3-lens\'')&&!dock.includes('smoothDockRaster')&&!dock.includes('toDataURL('));
assert(css.includes('transition:left var(--ux32-duration) var(--ux32-ease),width var(--ux32-duration) var(--ux32-ease)'));
assert(css.includes('border-radius:0!important;overflow:hidden;z-index:1')&&css.includes('prefers-reduced-motion:reduce'));
assert(!/\b(?:backdrop-filter|will-change|animation):/.test(css));
assert(css.includes('UX32_RAIL_UNIFORM')&&!css.includes('--ux32-teal-rail')&&!css.includes('.ux32-rail::before'));
assert(css.includes('height:var(--ux32-rail-height);background:transparent!important;'));
assert(css.includes('inset:0 0 auto;height:var(--ux32-rail-height);border-radius:0!important;background:var(--ux32-blue-rail)'));
assert(css.includes('--ux32-tile-top:calc(var(--ac-dock-lift) + var(--ux32-rail-height))'));
assert(runtime.includes('bannerSourceCrop(img,w/h)')&&runtime.includes('banner-motion.mjs?v=5'));
assert(css.includes('UX32_ADAPTIVE_HEIGHT')&&css.includes('--ac-dock-height:calc(var(--ac-dock-width)*.238 + var(--ux32-dock-extra))')&&css.includes('--ac-dock-bar-height:calc(var(--ac-dock-width)*.185 + var(--ux32-dock-extra))'));
assert(runtime.includes('UX32_RIM_POLISH')&&runtime.includes('rail(0,l.w);')&&!runtime.includes('rail(x,w,selected)'));
assert(runtime.includes('bannerBox(){return l?.banner;}')&&runtime.includes('if(externalDock)return;')&&runtime.includes('only used if the shared dock cannot mount')&&runtime.includes('layout.mjs?v=16'));
for(const name of tabs){
 const b=fs.readFileSync(path.join(root,'adventure-crafted/dock-32',name+'.webp'));
 assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');assert(b.length<40000);
 const registry=JSON.parse(fs.readFileSync(new URL(name+'.json',import.meta.url),'utf8'));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),registry.sha256);
}
for(const f of ['campaign.html',fs.existsSync(path.join(root,'index.html'))?'index.html':null].filter(Boolean)){
 const h=read(f);assert(h.includes('shared-dock.js?v=3')&&h.includes('dock-32/dock.css?v=3')&&h.indexOf('dock-32/dock.css')>h.indexOf('ui-experience-31n-r2.css'));
}
const rootIndex=path.resolve('index.html');if(!fs.existsSync(path.join(root,'index.html'))&&fs.existsSync(rootIndex)){const h=fs.readFileSync(rootIndex,'utf8');assert(h.includes('shared-dock.js?v=3')&&h.includes('dock-32/dock.css?v=3'))}
const widths=[[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[393,852,{top:59,bottom:34}],[420,912,{top:62,bottom:34}],[405,912,{top:62,bottom:34}],[390,645,{top:47,bottom:34}],[375,610,{top:47,bottom:34}],[430,932,{top:59,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]];
let geometries=0,frames=0;
for(const [w,h,safe] of widths){
 for(const world of [undefined,...WORLDS]){
  const l=layout(w,h,safe,world);
  near((l.banner[1]-l.shell[1])/l.u,.013);near((l.shell[0]+l.shell[2]-l.banner[0]-l.banner[2])/l.u,.013);near((l.avatarArtwork[0]-l.avatar[0])/l.u,.014);
  const extra=dockGrowth(l.u,l.h);assert(extra>=0&&extra<=.029);if(h/l.u>=2.01)near(extra,.029);if(h/l.u<=1.82)near(extra,0);near(l.shell[0]+l.shell[2],l.x+l.u*.96);near(l.gear[0]+l.gear[2],l.x+l.u*.96);assert(l.banner[0]+l.banner[2]<=l.shell[0]+l.shell[2]-l.u*.0129);near(l.bar[3]/l.u,DOCK_BAR_RATIO+extra);near(l.lens[3]/l.u,DOCK_LENS_RATIO+extra);if(WORLDS.includes(world)&&w<h){assert(l.play[1]+l.play[3]<l.lens[1]);if((w===390&&h===645)||(w===375&&h===610))assert(l.tasks[1]>h*.63&&l.play[1]>h*.71);}near(l.lens[2]/l.u,.32);
  l.tabs.forEach((t,i)=>{const p=dockFractions(2)[i];near((t.box[0]-l.x)/l.u,p.left);near(t.box[2]/l.u,p.width);assert(l.hits.some(hit=>hit===t));});
  near(l.tabs[0].box[0],l.x);near(l.tabs[4].box[0]+l.tabs[4].box[2],l.x+l.u);
  geometries++;
 }
 for(let a=0;a<5;a++)for(let b=0;b<5;b++){
  const from=dockFractions(a),to=dockFractions(b);assert.deepEqual(compiled(a),from);
  // Both CSS properties use the same timeline. At any point every slot's
  // right edge coincides with the next left edge, including interrupted motion.
  for(let j=0;j<=20;j++){
   const t=j/20,lerp=(v,z)=>v+(z-v)*t,slots=from.map((p,i)=>[lerp(p.left,to[i].left),lerp(p.width,to[i].width)]);
   near(slots[0][0],0);near(slots[4][0]+slots[4][1],1);
   slots.forEach((p,i)=>{assert(p[1]>=.17-1e-9&&p[1]<=.32+1e-9);if(i<4)near(p[0]+p[1],slots[i+1][0])});frames++;
  }
 }
}
// Run the ACTUAL built shared-dock.js in a minimal headless DOM contract
// fixture. This verifies creation, state ownership and routes (not CSS render).
function environment(mapPage=false){
 const observers=[],jobs=[],navigations=[],timers=[],events={};
 const flush=()=>{let n=0;while(jobs.length){assert(n++<2000,'observer loop');jobs.shift()()}};
 const notify=(el,type,attributeName,addedNodes=[])=>{
  for(const {cb,target,opts} of observers)if(target===el&&((type==='attributes'&&opts.attributes&&(!opts.attributeFilter||opts.attributeFilter.includes(attributeName)))||(type==='childList'&&opts.childList)))jobs.push(()=>cb([{type,attributeName,addedNodes}]));
 };
 class El{
  constructor(tag){
   this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.attrs={};this.className='';this.id='';this.parentElement=null;this._hidden=false;
   this.style={setProperty(k,v){this[k]=v}};
   this.dataset=new Proxy({}, {set:(obj,k,v)=>{obj[k]=String(v);notify(this,'attributes','data-'+k);return true}});
   this.classList={contains:n=>this.className.split(/\s+/).includes(n),add:(...ns)=>this.className=[...new Set([...this.className.split(/\s+/).filter(Boolean),...ns])].join(' '),remove:(...ns)=>this.className=this.className.split(/\s+/).filter(n=>!ns.includes(n)).join(' ')};
  }
  get hidden(){return this._hidden}set hidden(v){this._hidden=!!v;notify(this,'attributes','hidden')}
  get offsetWidth(){return 390}
  append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n)}notify(this,'childList',null,nodes)}
  insertBefore(n,ref){const i=this.children.indexOf(ref);assert(i>=0);n.parentElement=this;this.children.splice(i,0,n);notify(this,'childList',null,[n]);}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='data-tab')this.dataset.tab=v;notify(this,'attributes',k)}
  removeAttribute(k){delete this.attrs[k];if(k==='src')this.src='';notify(this,'attributes',k)}
  getAttribute(k){return this.attrs[k]??null}
  toggleAttribute(k,show){if(show)this.setAttribute(k,'');else this.removeAttribute(k)}
  matches(sel){if(sel[0]==='.')return this.classList.contains(sel.slice(1));if(sel[0]==='#')return this.id===sel.slice(1);const m=sel.match(/^button\[data-tab="(.+)"\]$/);return !!m&&this.tagName==='BUTTON'&&this.dataset.tab===m[1];}
  querySelector(sel){for(const child of this.children){if(child.matches(sel))return child;const found=child.querySelector(sel);if(found)return found}return null}
 }
 const document={body:new El('body'),head:new El('head'),documentElement:new El('html'),baseURI:'https://local.test/',createElement:t=>new El(t),getElementById:id=>document.body.querySelector('#'+id)||document.head.querySelector('#'+id),addEventListener(){}};
 if(mapPage)document.body.classList.add('premium-map-page');
 document.documentElement.classList.add('adventure-crafted-preview','adventure-crafted-home');
 const loc={search:'',href:document.baseURI,assign:s=>navigations.push(s)};
 const window={makarAdventureCraftedPreview:true,location:loc,matchMedia:()=>({matches:false}),addEventListener:(name,fn)=>events[name]=fn};window.parent=window;
 const MutationObserver=class{constructor(cb){this.cb=cb}observe(target,opts){observers.push({cb:this.cb,target,opts})}};
 vm.runInNewContext(dock,{window,document,location:loc,MutationObserver,URL,URLSearchParams,setTimeout:fn=>timers.push(fn),console});
 flush();
 return {window,document,flush,navigations,timers,events};
}
const env=environment(),controller=env.window.makarDock;let selected=2,actions=0;
const release=controller.acquireV3HomeDock();controller.mount(2,i=>{selected=i;actions++;controller.setActive(i)},false);env.flush();
const nav=env.document.getElementById('makar-shared-dock'),inner=nav.querySelector('.ac-dock-art'),buttons=tabs.map(t=>nav.querySelector('button[data-tab="'+t+'"]'));
assert(!nav.hidden&&nav.dataset.ux32==='true'&&nav.dataset.ux32Ready==='true');
assert.equal(nav.children.filter(c=>c.className==='ux32-full-bar').length,1);assert(!nav.querySelector('.v3-lens'));
assert.equal(inner.querySelector('.ac-dock-image').src,'');
let clicks=0;
for(let k=0;k<5;k++)for(let from=0;from<5;from++)for(let i=0;i<5;i++)if(i!==from){
 controller.setActive(from);env.flush();
 buttons[i].onclick();env.flush();assert.equal(selected,i);
 const slots=dockFractions(i);
 buttons.forEach((b,n)=>{
  const a=b.getAttribute('aria-current')==='page';assert.equal(a,n===i);assert.equal(b.getAttribute('data-ux32-selected')!==null,n===i);
  near(parseFloat(b.style['--ux32-left'])/100,slots[n].left);near(parseFloat(b.style['--ux32-width'])/100,slots[n].width);
  assert.equal(b.children.length,4);assert(b.querySelector('.ux32-icon').src.endsWith(dock.includes('assets/visual-harmony-c2/dock-')?'/assets/visual-harmony-c2/dock-'+tabs[n]+'.webp?v=1':'/dock-c0401-icons/'+tabs[n]+'.webp?v=1'));
  assert.equal(b.querySelector('.ux32-label').textContent,labels[n]);assert.equal(b.getAttribute('aria-label'),labels[n]);
 });
 clicks++;
}
if(dock.includes('assets/visual-harmony-c2/dock-')){const sprite=buttons[0].querySelector('.ux32-icon');sprite.onerror();assert(sprite.src.endsWith('/dock-c0401-icons/map.webp?v=1'));sprite.onerror();assert(sprite.src.endsWith('/dock-b10/map.webp?v=1'));sprite.onerror();assert(sprite.src.endsWith('/home-v3/assets/icons/map.webp'));}
assert.equal(actions,clicks);assert.equal(inner.querySelector('.ac-dock-image').src,'','legacy dock raster must not reload on tab change');
controller.hide();env.flush();assert(nav.hidden);controller.mount(2,undefined,false);env.flush();assert(!nav.hidden,'owned Home remains visible');
release();controller.mount(2,undefined,false);env.flush();assert(nav.hidden,'released Home can hide');
const map=environment(true),mapDock=map.window.makarDock;
assert.equal(map.document.getElementById('makar-shared-dock').dataset.active,'0');mapDock.select(1);map.flush();map.timers.shift()();assert.equal(map.navigations[0],'./?tab=rating&from=map');map.events.pageshow();map.flush();assert.equal(map.document.getElementById('makar-shared-dock').dataset.active,'0');
console.log('[UI Dock 3.2] PASS '+geometries+' real Home layouts; '+frames+' contiguous interpolated slot frames; '+clicks+' native button route/state transitions; 5 verified sprites; shared dock lifecycle.');

