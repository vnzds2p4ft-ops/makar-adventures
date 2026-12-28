const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),ts=require(path.resolve('node_modules/typescript'));
const read=f=>fs.readFileSync(f,'utf8');
const tick=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
function extract(file,name,methods,ctx){
 const source=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,true);
 const klass=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text===name);
 assert.ok(klass,name);
 const code='class Fixture { '+methods.map(n=>{const m=klass.members.find(x=>x.name?.getText(source)===n);assert.ok(m,n);return m.getText(source)}).join('\n')+' }\nmodule.exports=Fixture;';
 vm.runInNewContext(ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,ctx);
 return ctx.module.exports;
}
class Node{
 constructor(tag){this.tag=tag;this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.style={};this.events={};this.open=false;this.scrollTop=0;this.clientHeight=500;this.textContent='';this.classes=new Set();this.classList={add:(...n)=>n.forEach(x=>this.classes.add(x)),remove:(...n)=>n.forEach(x=>this.classes.delete(x))};}
 append(...nodes){for(const n of nodes){n.remove();n.parentNode=this;this.children.push(n);}}
 replaceChildren(...nodes){for(const n of [...this.children])n.remove();this.append(...nodes)}
 remove(){if(this.parentNode){const i=this.parentNode.children.indexOf(this);if(i>=0)this.parentNode.children.splice(i,1);this.parentNode=null}}
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this.attrs[k]}
 addEventListener(k,fn){this.events[k]=fn}
 show(){this.open=true}
 showModal(){this.open=true}
 close(){if(this.open){this.open=false;this.events.close?.({target:this})}}
 focus(){this.focused=true}
 get isConnected(){return this.connectedRoot===true||!!this.parentNode?.isConnected}
 get firstElementChild(){return this.children[0]}
 getBoundingClientRect(){return {top:0,bottom:500,left:0,right:390}}
 scrollTo(v){this.scrollTop=v.top}
 contains(n){return n===this||this.children.some(c=>c.contains(n))}
 click(){if(!this.disabled)this.events.click?.({target:this})}
 querySelector(q){return this.querySelectorAll(q)[0]}
 querySelectorAll(q){const match=n=>q.startsWith('.')?!!n.className?.split(' ').includes(q.slice(1)):q==='[data-current="true"]'?n.dataset.current==='true':q==='dialog[open]'?n.tag==='dialog'&&n.open:n.tag===q;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(q)])}
}
async function dockTest(){
 const body=new Node('body');body.connectedRoot=true;
 const find=id=>body.children.find(n=>n.id===id);
 const doc={body,getElementById:find,createElement:t=>new Node(t),baseURI:'https://example.test/',querySelector:()=>null};
 class AdventureCraftedHome{};class ShopPopup{};class ProfilePopup{};class SettingsPopup{};class ChestsPopup{};class PaintingGalleryPopup{};
 let finishExit,action,signal,releaseCount=0,resolveMap,blocked=false;
 const entries=[],opens=[],presented=[];
 const nav={currentPopup:null,isScreenTransitioning:false,presentPopup:ctor=>presented.push(ctor.name),dismissPopup:async()=>{nav.currentPopup=null}};
 doc.querySelector=()=>blocked?body:null;
 function open(id){assert(!body.children.some(n=>n.open),'two category windows');const d=new Node('dialog');d.id=id;body.append(d);d.show();opens.push(id);}
 const ctx={module:{exports:null},URL,AbortController,document:doc,window:{},console,AdventureCraftedHome,ShopPopup,ProfilePopup,SettingsPopup,ChestsPopup,PaintingGalleryPopup,navigation:nav,playtestActive:()=>false,enterNavigationSurface:(d,kind,dir)=>{if(d){assert(d.open);entries.push(dir)}},leaveNavigationSurface:()=>new Promise(r=>finishExit=r),openPremiumShop:()=>open('makar-premium-shop'),
 require:()=>({mountHomeCraftedMap:async(h,fn,s)=>{action=fn;signal=s;if(resolveMap)await new Promise(r=>resolveMap=r);return ()=>releaseCount++;}})};
 const Fixture=extract('src/screens/HomeScreen.ts','HomeScreen',['categoryDialog','openCraftedMap','openDockTab'],ctx);
 function create(){const host=new Fixture();Object.assign(host,{selected:2,ready:true,dockEpoch:0,dockSwitching:false,referenceHome:new AdventureCraftedHome(),sharedDock:()=>({setActive(){}}),selectTab(i){this.selected=i},syncSharedDock(){},openTabAction(){open(this.selected===1?'makar-premium-rankings':'makar-premium-teams')}});nav.currentScreen=host;return host;}
 const h=create();
 assert.equal(await h.openDockTab(1),true);assert.equal(h.selected,1);
 const first=h.openDockTab(3);assert.equal(await h.openDockTab(4),false);assert.equal(await h.openDockTab(2),false);
 finishExit();assert.equal(await first,false);assert.equal(h.selected,2);assert.equal(body.children.length,0);assert.deepEqual(opens,['makar-premium-rankings'],'skipped intermediates');
 assert.equal(await h.openDockTab(1),true);
 const reverse=h.openDockTab(3);await h.openDockTab(1);finishExit();assert.equal(await reverse,false);assert.equal(h.selected,1);assert.equal(body.children.length,1);
 // Last intent remains authoritative during map menu -> Home -> related popup.
 const toMap=h.openDockTab(0);finishExit();assert.equal(await toMap,true);await tick();assert(action);
 action('settings');await h.openDockTab(4);finishExit();await tick();assert.equal(h.selected,4);assert.equal(presented.length,0,'stale map action must not open popup over shop');assert(signal.aborted);
 const backMap=h.openDockTab(0);finishExit();await backMap;await tick();action('settings');finishExit();await tick();assert.deepEqual(presented,['SettingsPopup']);assert.equal(h.selected,2);
 blocked=true;assert.equal(await h.openDockTab(4),false);assert.equal(h.selected,2);blocked=false;
 // If a screen transition owns the app while an exit is pending, no next
 // category is opened, and old callbacks cannot resurrect the old Home.
 await h.openDockTab(1);const late=h.openDockTab(4);h.dockEpoch++;h.ready=false;nav.currentScreen={};finishExit();assert.equal(await late,false);assert.equal(body.children.length,0);
 // Direct initial deep link still works while the Home entry transition runs.
 const h2=create();nav.isScreenTransitioning=true;assert.equal(await h2.openDockTab(4),false);assert.equal(await h2.openDockTab(4,true),true);nav.isScreenTransitioning=false;
 const done=h2.openDockTab(2);finishExit();await done;
 // Let a map mount resolve after the user has already left it.
 resolveMap=true;await h2.openDockTab(0);await tick();assert.equal(typeof resolveMap,'function');
 const abandoned=h2.openDockTab(2);finishExit();await abandoned;assert(signal.aborted);const previousReleases=releaseCount;resolveMap();resolveMap=undefined;await tick();assert.equal(releaseCount,previousReleases+1);assert.equal(body.children.length,0);
 for(let i=0;i<30;i++){
  await h2.openDockTab(1);const p=h2.openDockTab(3);await h2.openDockTab(4);await h2.openDockTab(2);finishExit();await p;
  assert.equal(h2.selected,2);assert.equal(body.children.length,0);assert.equal(h2.dockSwitching,false);assert.equal(h2.queuedDockTab,undefined);
 }
 const dock=read('public/shared-dock.js');assert.ok(dock.includes('if(onSelect)onSelect(i);else if(active!==i)go(i)'));
}
async function mapTest(){
 const {mountChapterGallery}=await import(pathToFileURL(path.resolve('public/adventure-crafted/map/chapter-gallery.mjs')).href);
 const body=new Node('body'),host=new Node('main'),original=new Node('p');body.connectedRoot=true;body.append(host);host.append(original);
 const listeners=new Map(),add=(k,fn)=>{if(!listeners.has(k))listeners.set(k,new Set());listeners.get(k).add(fn)},remove=(k,fn)=>listeners.get(k)?.delete(fn),emit=(k,event)=>{for(const fn of [...(listeners.get(k)||[])])fn(event)};
 global.document={createElement:t=>new Node(t),querySelector:()=>host,body,activeElement:null,getElementById:()=>null};
 global.window={addEventListener:add,removeEventListener:remove,matchMedia:()=>({matches:true})};global.requestAnimationFrame=()=>1;global.cancelAnimationFrame=()=>{};
 let level=1;const getSnapshot=()=>({progress:{unlocked:level,completed:Array.from({length:level-1},(_,i)=>i+1),finished:false},wallet:{bestStars:{}}});
 assert.equal(mountChapterGallery({getSnapshot,levelFor:(n,p)=>({open:n<=p.unlocked,href:'./?level='+n})}),true);
 const gallery=host.querySelector('.mc-gallery');assert.ok(gallery);const scroll=host.querySelector('.mc-scroll');scroll.scrollTop=71;
 host.querySelectorAll('.mc-chapter').find(x=>x.dataset.current==='true').querySelector('.mc-picture-hit').click();assert.ok(host.querySelector('.mc-sheet').open);
 for(let i=0;i<10;i++){emit('pagehide',{persisted:true});assert.equal(host.querySelector('.mc-sheet').open,false);assert.equal(host.querySelector('.mc-gallery'),gallery);level=31;emit('pageshow',{persisted:true});assert.equal(scroll.scrollTop,71);assert.equal(host.querySelectorAll('.mc-chapter').filter(x=>x.dataset.current==='true').length,1);assert.equal(host.querySelectorAll('.mc-chapter').find(x=>x.dataset.current==='true').dataset.chapter,'2');}
 emit('pagehide',{persisted:false});assert.equal(host.querySelector('.mc-gallery'),undefined);assert.ok(host.contains(original));assert.equal(listeners.get('pagehide').size,0);assert.equal(listeners.get('pageshow').size,0);assert.equal(listeners.get('storage').size,0);
 const ac=new AbortController();const stop=mountChapterGallery({providedHost:host,getSnapshot,signal:ac.signal,levelFor:()=>({open:false})});assert.equal(typeof stop,'function');ac.abort();assert.equal(host.querySelector('.mc-gallery'),undefined);assert.equal(listeners.get('pagehide').size,0);
 const fallback=read('public/adventure-crafted/map/live-map.mjs');assert.ok(fallback.includes("if(event.persisted){if(dialog.open)dialog.close();return;}destroy()"));assert.ok(fallback.includes("window.removeEventListener('pageshow',onPageShow)"));
}
async function activityTest(){
 const body=new Node('body'),head=new Node('head');body.connectedRoot=head.connectedRoot=true;
 const document={body,head,activeElement:null,createElement:t=>new Node(t)};
 const timers=new Map();let timerID=0,closed=0,refreshes=0;
 const window={setTimeout:fn=>{timers.set(++timerID,fn);return timerID},clearTimeout:id=>timers.delete(id),setInterval:fn=>{timers.set(++timerID,fn);return timerID},clearInterval:id=>timers.delete(id)};
 const el=(tag,cls,text)=>{const n=new Node(tag);n.className=cls;n.textContent=text;return n};
 const ctx={module:{exports:null},document,window,HTMLElement:Node,el,button:(text,fn,cls)=>{const n=el('button',cls,text);n.events.click=fn;return n},url:p=>p,ACTIVITY_TITLES:{tasks:'Задания'},enterNavigationSurface(){},leaveNavigationSurface:async()=>{},console};
 const Fixture=extract('src/ui/AdventureCraftedActivityView.ts','AdventureCraftedActivityView',['mount','dismiss','destroy'],ctx);
 function view(){const v=new Fixture();Object.assign(v,{section:'tasks',dialog:el('dialog'),page:el('div'),body:el('section'),notice:el('div'),progressHistory:new Map(),nextProgress:new Map(),motionKind:'modal',onClose:()=>{closed++;void v.dismiss()},refresh:()=>refreshes++});return v}
 for(let i=0;i<20;i++){
  const v=view();const p=v.mount();assert.equal(body.children.length,1);assert.equal(head.children.length,1);assert.equal(timers.size,1);
  v.dialog.events.cancel({preventDefault(){}});await p;await tick();assert.equal(body.children.length,0);assert.equal(head.children.length,0);assert.equal(timers.size,0);assert.equal(refreshes,0);assert.equal(v.disposed,true);
 }
 assert.equal(closed,20);
 const v=view(),p=v.mount(),stylesheet=head.children[0];stylesheet.onload();await p;assert.equal(refreshes,1);assert.equal(timers.size,1);assert.equal(v.mounted,true);await v.dismiss();assert.equal(timers.size,0);assert.equal(body.children.length,0);
 const failed=view();const pending=failed.mount();head.children[0].onerror();await assert.rejects(pending,/style unavailable/);failed.destroy();assert.equal(timers.size,0);
}
(async()=>{
 await dockTest();await mapTest();await activityTest();
 for(const file of ['src/screens/HomeScreen.ts','src/ui/AdventureCraftedActivityView.ts']){
  const out=ts.transpileModule(read(file),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},reportDiagnostics:true});assert.equal(out.diagnostics.length,0,file);
 }
 console.log('[Interface Integration QA 1.0] 30 rapid dock cycles, route ownership, stale map action, 10 back/forward restores, abort cleanup, 20 cancelled loading dialogs and normal/error CSS lifecycle PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
