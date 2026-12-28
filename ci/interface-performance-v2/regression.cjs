const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const home=read('src/screens/HomeScreen.ts'),motion=read('src/ui/AdventureCraftedHome.ts');
const dock=read('public/shared-dock.js');assert(dock.includes("tabs[i]+'-smooth.png'")&&!dock.includes('toDataURL(')&&!dock.includes('smoothDockRaster'));
for(const n of ['map','rating','home','team','shop'])assert(fs.statSync('public/adventure-crafted/controls/dock-'+n+'-smooth.png').size>0);
const js=read('public/adventure-crafted/navigation-motion-v1.js'),css=read('public/adventure-crafted/interface-finish-v2.css');
const start=home.indexOf('const coveredByDock ='),end=home.indexOf('this.referenceHome.refresh(',start);
assert(start>=0&&end>start,'covered work block');
const endBrace=home.indexOf('}',home.indexOf(';',end));
const block=home.slice(start,endBrace+1);
assert(block.includes('this.referenceHome.renderable = !coveredByDock'));
class AdventureCraftedHome{
 constructor(){this.renderable=true;this.resizeCount=0;this.refreshCount=0;}
 resize(){this.resizeCount++}
 refresh(){this.refreshCount++}
}
const runner=vm.runInNewContext('(function(){'+block+'})',{AdventureCraftedHome});
const host={selected:2,referenceHome:new AdventureCraftedHome(),sharedDock:()=>({}),chapter:{text:'title'}};
for(let i=0;i<100;i++){
 host.selected=i%5;runner.call(host);
 assert.equal(host.referenceHome.renderable,host.selected===2);
}
assert.equal(host.referenceHome.resizeCount,20,'covered screens do not resize Home');
assert.equal(host.referenceHome.refreshCount,20,'covered screens do not refresh Home');
host.selected=0;host.sharedDock=()=>null;runner.call(host);assert.equal(host.referenceHome.renderable,true,'legacy fallback remains available');
assert.equal(host.referenceHome.resizeCount,21);
assert.match(home,/this\.currentRaise\s*=\s*\[0,\s*1,\s*2,\s*3,\s*4\]\.map\(\s*\(?tab\)?\s*=>\s*\(?tab\s*===\s*this\.selected\s*\?\s*1\s*:\s*0/);
assert.match(home,/makarNavigationMotion\?\.warmShop\?\.\(\)/);
assert.match(motion,/if\s*\(\s*!this\.renderable\s*\)\s*return;/);
assert.ok(!/\b(?:backdrop-filter|filter|will-change|animation):/.test(css),'static UI material');
for(const f of ['index.html','public/campaign.html']){
 const doc=read(f);assert.ok(doc.indexOf('interface-finish-v2.css?v=1')>doc.indexOf('premium-ui-refinement-v1.css?v=1'));
}
(async()=>{
 const timers=[],imgs=[],doc={hidden:false,baseURI:'https://example.test/',documentElement:{classList:{contains:()=>true}}};
 class Img{
  constructor(){imgs.push(this)}
  set src(v){this.url=v;queueMicrotask(()=>this.onload?.())}
  decode(){return Promise.resolve()}
 }
 const win={document:doc,Image:Img,requestIdleCallback:fn=>timers.push(fn),matchMedia:()=>({matches:false})};
 vm.runInNewContext(js,{window:win,URL,Promise,WeakMap});
 const api=win.makarNavigationMotion;
 for(let i=0;i<250;i++)await api.leave({},'category');
 assert.equal(timers.length,0,'250 navigation exits allocate no timers');
 api.warmShop();api.warmShop();assert.equal(timers.length,1,'one initial preload');
 for(let j=0;j<8;j++){
  assert.equal(timers.length,1,'one decode scheduled at a time');timers.shift()();
  for(let i=0;i<6;i++)await Promise.resolve();
 }
 assert.equal(timers.length,0);assert.equal(imgs.length,8);
 for(const img of imgs){assert(img.url.startsWith('https://example.test/')&&(img.url.includes('/shop/')||img.url.includes('/Author_UI_2_1/')));assert.equal(img.fetchPriority,'low');assert.equal(img.decoding,'async');}
 api.warmShop();assert.equal(timers.length,0,'no repeated warming');
 console.log('[Interface Performance 2.0] 100 tab work gates, 250 instant exits, single-flight eight-art preload plus precomputed dock, static UI PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
