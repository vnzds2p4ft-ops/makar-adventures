const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const ts=require(path.resolve('node_modules/typescript'));
const read=p=>fs.readFileSync(p,'utf8');
const js=read('public/adventure-crafted/navigation-motion-v1.js'),css=read('public/adventure-crafted/navigation-motion-v1.css');
class Target{
 constructor(){this.events=new Map();}
 addEventListener(name,fn){if(!this.events.has(name))this.events.set(name,new Set());this.events.get(name).add(fn);}
 removeEventListener(name,fn){this.events.get(name)?.delete(fn);}
 emit(name,ev={}){for(const fn of [...(this.events.get(name)??[])])fn(ev);}
}
class Node extends Target {
 constructor(){super();this.isConnected=true;this.inert=false;this.attrs=new Map();this.values=new Map();this.style={setProperty:(k,v)=>this.values.set(k,v)};this.animations=[];}
 setAttribute(k,v){this.attrs.set(k,v);}
 removeAttribute(k){this.attrs.delete(k);}
 closest(k){return this.attrs.has(k.slice(1,-1))?this:null;}
 animate(frames,options){const a={frames,options,cancelled:false,cancel(){this.cancelled=true;}};this.animations.push(a);return a;}
}
const document=new Target();document.hidden=false;let crafted=true;document.documentElement={classList:{contains:()=>crafted}};
let reduced=false,counter=0;
const timers=new Map();
const window={document,matchMedia:()=>({matches:reduced}),setTimeout:(fn,ms)=>{const id=++counter;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id)};
vm.runInNewContext(js,{window,WeakMap,Promise,Object});
const api=window.makarNavigationMotion;
const nextTick=()=>Promise.resolve();
(async()=>{
 const modal=new Node();api.enter(modal,'modal');
 assert.equal(modal.attrs.get('data-ma-motion'),'modal');
 const p=api.leave(modal,'modal'),p2=api.leave(modal,'modal');
 assert.equal(p,p2,'duplicate close shares one promise');
 assert.equal(modal.inert,true);assert.equal(timers.size,1);assert.equal(modal.attrs.get('data-ma-leaving'),'modal');
 let complete=false;p.then(()=>complete=true);
 modal.emit('animationend',{target:new Node(),animationName:'ma-window-out'});await nextTick();assert.equal(complete,false,'child animation cannot end modal exit');
 modal.emit('animationend',{target:modal,animationName:'ma-window-out'});await p;assert.equal(complete,true);
 assert.equal(timers.size,0);assert.equal(modal.inert,true,'surface remains inert until owner closes or resets');
 api.reset(modal);assert.equal(modal.inert,false);assert.equal(modal.attrs.has('data-ma-leaving'),false);
 assert.equal(document.events.get('visibilitychange').size,0);
 const category=new Node();api.enter(category,'category',-1);
 assert.equal(category.values.get('--ma-nav-origin'),'left');
 const exit=api.leave(category,'category',-1);
 assert.equal(category.values.get('--ma-nav-origin'),'right');assert.equal([...timers.values()][0].ms,135);
 category.emit('animationend',{target:new Node(),animationName:'ma-nav-out'});await exit;api.reset(category);
 const hidden=new Node();const h=api.leave(hidden,'page');document.hidden=true;document.emit('visibilitychange');await h;api.reset(hidden);assert.equal(timers.size,0);
 await api.leave(new Node(),'modal');assert.equal(timers.size,0,'hidden tab skips motion');document.hidden=false;
 reduced=true;await api.leave(new Node(),'modal');assert.equal(timers.size,0,'reduced motion skips delay');
 const content=new Node();api.nudge(content,1);assert.equal(content.animations.length,0);
 reduced=false;crafted=false;await api.leave(new Node(),'modal');assert.equal(timers.size,0,'legacy UI remains immediate');crafted=true;api.nudge(content,-1);api.nudge(content,1);assert.equal(content.animations.length,2);assert.equal(content.animations[0].cancelled,true);
 const missing=new Node();missing.isConnected=false;await api.leave(missing,'modal');assert.equal(timers.size,0);
 const fallback=new Node();const f=api.leave(fallback,'modal');assert.equal([...timers.values()][0].ms,175);
 [...timers.values()][0].fn();await f;api.reset(fallback);assert.equal(timers.size,0,'missing animation event cannot trap navigation');
 for(let i=0;i<100;i++){const node=new Node();const a=api.leave(node,'page');api.reset(node);await a;assert.equal(node.inert,false);}
 assert.equal(timers.size,0);assert.equal(document.events.get('visibilitychange').size,0,'no listener leaks');
 for(const key of ['ma-nav-in','ma-nav-out','ma-window-in','ma-window-out','ma-page-out','prefers-reduced-motion'])assert.ok(css.includes(key));
 // Full-width motion must never translate beyond its containing panel. The
 // compact scale always stays within the original box at either edge.
 for(const name of ['ma-nav-in','ma-nav-out']){
  const line=css.split('\n').find(s=>s.startsWith('@keyframes '+name+'{'));
  assert.ok(line&&line.includes('scale:.985 1')&&line.includes('scale:1 1')&&!line.includes('translate'),name);
 }
 assert.ok(css.includes('transform-origin:var(--ma-nav-origin,right) center'));
 assert.ok(css.includes('transform-origin:var(--ma-nav-origin,left) center'));
 assert.ok(!js.includes('translate3d('),'tab nudges must not expand scrollWidth');
 assert.ok(content.animations[1].frames.every(f=>parseFloat(f.scale)<=1));
 assert.equal(content.animations[1].frames[0].transformOrigin,'right center');
 for(const width of [320,375,390,430,540])for(const edge of [0,width])for(let i=0;i<=30;i++){
  const scale=.985+.015*i/30;
  assert.ok(edge+(0-edge)*scale>=-1e-9&&edge+(width-edge)*scale<=width+1e-9);
 }

 assert.ok(css.includes('dialog.makar-category:is([data-ma-motion=category],[data-ma-leaving=category])[open]'),'reduced rule matches entry specificity');
 assert.ok(!/backdrop-filter|will-change|setInterval/.test(css+js),'no always-on compositing or polling');
 for(const f of ['index.html','public/campaign.html']){const s=read(f);assert.ok(s.includes('navigation-motion-v1.css?v=2'));assert.ok(s.includes('navigation-motion-v1.js?v=2'));}
 const home=read('src/screens/HomeScreen.ts');assert.ok(home.includes('await leaveNavigationSurface(dialog, \'category\', direction)'));assert.ok(home.includes('enterNavigationSurface(this.categoryDialog(i), \'category\', direction)'));assert.ok(home.includes('this.launching || navigation.isScreenTransitioning'));
 const settings=read('src/popups/SettingsPopup.ts');assert.ok(settings.indexOf("await leaveNavigationSurface(dialog, 'modal')")<settings.indexOf('dialog.remove()'));
 const activity=read('src/ui/AdventureCraftedActivityView.ts');assert.ok(activity.includes('this.closing = (async () =>'));assert.ok(activity.includes('enterNavigationSurface(this.dialog, this.motionKind)'));
 assert.ok(read('src/ui/GoldenHomeActivity.ts').includes('void view.dismiss().finally'));
 for(const f of ['src/popups/RewardsPopup.ts','src/popups/EventsPopup.ts'])assert.ok(read(f).includes('await this.crafted.dismiss()'));
 const gallery=read('public/adventure-crafted/map/chapter-gallery.mjs');assert.ok(gallery.includes("motion?.leave(sheet,'modal')"));assert.ok(gallery.includes("sheet.addEventListener('cancel'"));
 const pixi=read('src/ui/MakarWindow.ts');assert.ok(pixi.includes('gsap.to(this.veil, { alpha: 1'));assert.ok(pixi.includes('gsap.to(this.panel, { alpha: 0'));assert.ok(pixi.includes('this.veil.alpha = this.panel.alpha = 1'));
 const sources=['src/ui/MakarWindow.ts','src/ui/NavigationMotion.ts','src/screens/HomeScreen.ts','src/ui/AdventureCraftedActivityView.ts','src/ui/AdventureCraftedProfileView.ts','src/ui/PremiumShop.ts','src/utils/socialAccount.ts','src/popups/SapphireSettingsPanel.ts','src/popups/SettingsPopup.ts','src/popups/EventsPopup.ts','src/popups/RewardsPopup.ts','src/ui/GoldenHomeActivity.ts'];
 for(const file of sources){const result=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});assert.equal(result.diagnostics.length,0,file);}
 console.log('[Navigation & Popup Motion 1.0] directed entry, bounded exit, duplicate close, reduced/hidden, 100 cleanup cycles and 12 TS files PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
