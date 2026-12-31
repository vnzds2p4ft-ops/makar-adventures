// Release Regression Cleanup 1.0 — reconcile old fixtures with the approved
// current production source. Do not skip tests, alter gameplay or deploy.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.REGRESSION_CLEANUP_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_RELEASE_REGRESSION_CLEANUP_V1';
function edit(name,fn){
 const p=path.join(root,name),s=fs.readFileSync(p,'utf8');
 if(s.includes(mark))return;
 const updated=fn(s);assert.notEqual(updated,s,name+' source changed');
 fs.writeFileSync(p,mark+'\n'+updated);
}
function replace(s,old,next,label){
 const count=typeof old==='string'?s.split(old).length-1:[...s.matchAll(new RegExp(old.source,old.flags.replace('g','')+'g'))].length;
 assert.equal(count,1,'Cleanup source contract: '+label);
 return s.replace(old,()=>next);
}
edit('scripts/gameplay-vfx-23-regression.cjs',s=>replace(s,
 "nav.includes('finally{disposeOverlay();}')",
 "(nav.includes('finally{disposeOverlay();')&&nav.includes('if(existing&&this.currentScreen===existing&&priorVisible!==undefined)existing.visible=priorVisible;'))",
 'require cleanup AND restored old-screen visibility in new finally block'));
fs.copyFileSync(path.join(here,'phoenix-v80-regression.mjs'),path.join(root,'scripts/phoenix-v80-regression.mjs'));

edit('scripts/premium658-regression.cjs',s=>{
 s=replace(s,"emphasized.fill===0x56321b&&emphasized.fontWeight==='900'","emphasized.fill===0xfff0d5&&emphasized.fontWeight==='900'&&emphasized.fontFamily.includes('Makar Sapphire Soft')",'approved light sapphire emphasis');
 s=replace(s,"normal.fill===0x56321b&&normal.fontWeight==='700'","normal.fill===0xfff0d5&&normal.fontWeight==='700'&&normal.fontFamily.includes('Makar Sapphire Soft')",'approved readable body ink');
 s=replace(s,'win.heading.style.stroke.color===0x61391c','win.heading.style.stroke.color===0x193c53','sapphire heading outline');
 return s;
});
edit('scripts/premium649-regression.mjs',s=>{
 s=replace(s,"check(manifest.name==='Makar’s Adventures','name');",`check(manifest.name==="Makar's Adventures"&&manifest.short_name===manifest.name,'approved installed app name');`,'exact installed title');
 s=replace(s,"if(file==='index.html')check(html.includes('rel=\"manifest\"')&&html.includes('./manifest.webmanifest'),'manifest link');",`if(file==='index.html'){
  check(html.includes('rel="manifest"')&&html.includes('./manifest.webmanifest'),'manifest link');
  check(html.includes("<title>Makar's Adventures</title>"),'browser title');
  for(const name of ['apple-mobile-web-app-title','application-name'])
   check(html.includes('<meta name="'+name+'" content="Makar\\'s Adventures">'),name);
 }`,'installed title consistent with document and iOS');
 return s;
});
edit('scripts/adventure-crafted-064-live-regression.mjs',s=>{
 // Native-canvas legacy route assertions stay untouched. The home entry
 // intentionally mounts the current chapter gallery, not the historical road.
 s=replace(s,"const matches=e=>sel.startsWith('.')?","const matches=e=>sel==='[data-current=\"true\"]'?e.dataset.current==='true':sel.startsWith('.')?",'gallery current-card selector');
 s=replace(s," getContext(k){return this.backing?.getContext(k);}",` getContext(k){return this.backing?.getContext(k);}
 get firstElementChild(){return this.children[0];}
 scrollTo(options){this.scrollTop=options.top;}
`,'fixture DOM scrolling');
 s=replace(s,`await waitFor(()=>inlineHost.querySelectorAll('.ac-map-segment').some(e=>e.dataset.render==='ready'));
const settings=inlineHost.querySelectorAll('.ac-map-control').find(e=>e.href.includes('mapPanel=settings'));let prevented=false;
settings.fire('click',{preventDefault(){prevented=true}});assert(prevented);assert.deepEqual(actions,['settings']);
inlineHost.querySelector('.ac-map-title').click();
inlineHost.querySelectorAll('.author-dialog-action').find(e=>e.textContent==='Картины').click();assert.deepEqual(actions,['settings','gallery']);
controller.abort();assert(!inlineHost.querySelector('.ac-map-shell'));assert.equal(writes,0);`,`await waitFor(()=>inlineHost.querySelectorAll('.mc-chapter').length===6);
 assert(inlineHost.querySelector('.mc-gallery'));assert(!inlineHost.querySelector('.ac-map-shell'),'no legacy road in the production home tab');
 const cards=inlineHost.querySelectorAll('.mc-chapter');assert.deepEqual(cards.map(c=>Number(c.dataset.chapter)),[6,5,4,3,2,1]);
 const current=cards.find(c=>c.dataset.current==='true');assert.equal(current.dataset.chapter,'2');
 const future=cards.filter(c=>Number(c.dataset.chapter)>2);assert.equal(future.length,4);\n for(const card of future){assert.equal(card.dataset.state,'locked');assert.equal(card.querySelector('.mc-picture-hit'),null);}
 current.querySelector('.mc-picture-hit').click();assert.equal(inlineHost.querySelector('.mc-continue').href,'./?game=1&level=31');
 const levels=inlineHost.querySelectorAll('.mc-level');assert.equal(levels.length,30);
 assert.equal(levels.find(e=>e.textContent==='31').href,'./?game=1&level=31');
 assert.equal(levels.find(e=>e.textContent==='32').disabled,true);
 inlineHost.querySelector('.mc-sheet').close();
 inlineHost.querySelector('.mc-menu').click();
 inlineHost.querySelectorAll('.mc-action').find(e=>e.textContent==='Награды').click();assert.deepEqual(actions,['rewards']);
 inlineHost.querySelector('.mc-menu').click();
 inlineHost.querySelectorAll('.mc-action').find(e=>e.textContent==='Коллекция картин').click();assert.deepEqual(actions,['rewards','gallery']);
 controller.abort();assert(!inlineHost.querySelector('.mc-gallery'));assert(!inlineHost.querySelector('.ac-map-shell'));assert.equal(writes,0);`,'live home chapter gallery actions, locking and disposal');
 s=replace(s,'local settings/gallery dispatch','local rewards/gallery dispatch','current inline map status');
 return s;
});
console.log('Release Regression Cleanup 1.0 installed: loading cleanup, sapphire typography, native chapter gallery, model fallbacks and installed title consistency.');
