// Test actual presentation + navigation using a lightweight DOM/Pixi double.
const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
const compile=file=>{
 const t=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 assert.equal(t.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,file);return t.outputText;
};
const requested=[],seen=[],timers=new Map();let id=0,cancelled=0,animationCount=0,reduce=false;
class Node {
 constructor(tag='node'){this.tag=tag;this.children=[];this.style={};this.attributes={};this.interactiveChildren=true;this.destroyed=false;}
 appendChild(x){this.children.push(x);x.parent=this;return x;}
 append(...xs){xs.forEach(x=>this.appendChild(x));}
 addChild(x){return this.appendChild(x);}
 removeChild(x){this.children=this.children.filter(v=>v!==x);x.parent=undefined;}
 remove(){this.parent?.removeChild(this);}
 setAttribute(k,v){this.attributes[k]=v;if(k==='data-sapphire-tips')seen.push(this);}
 set src(v){this._src=v;requested.push(v);}get src(){return this._src;}
 animate(){animationCount++;return {cancel:()=>{cancelled++;}};}
 destroy(){this.destroyed=true;this.remove();}
}
const document={body:new Node('body'),createElement:tag=>new Node(tag),baseURI:'https://example.test/sub/'};
const events=[];
const window={makarAdventureCraftedPreview:false,matchMedia:()=>({matches:reduce}),dispatchEvent:e=>events.push(e.type)};
const loading={};
new Function('exports','document','window',compile('src/ui/AdventureCraftedLoadingTips.ts'))(loading,document,window);
assert.equal(loading.createCraftedLoadingOverlay(0),undefined);
window.makarAdventureCraftedPreview=true;
assert.equal(loading.craftedLoadingTips.length,12);
assert.equal(loading.craftedLoadingTipIndex(12),0);
assert.equal(loading.craftedLoadingTipIndex(-1),11);
assert.equal(loading.craftedLoadingTipIndex(NaN),0);
for(const [w,h] of [[320,568],[375,667],[390,844],[430,932],[844,390],[1024,768]]) {
 const f=loading.craftedLoadingFrame(w,h);assert.ok(Math.abs(f.width/f.height-9/16)<1e-8);assert.ok(f.x>=0&&f.y>=0&&f.width<=w&&f.height<=h+1e-8);
}
const descendants=x=>[x,...x.children.flatMap(descendants)];
const verifyTip=(overlay,i)=>{
 const recipe=loading.sapphireRecipes[i%12],nodes=descendants(overlay);
 assert.equal(overlay.attributes['data-sapphire-tips'],'v1');
 assert.match(overlay.style.cssText,/#19334f/);
 assert.ok(overlay.attributes['aria-label'].includes(recipe.title));
 const icons=nodes.filter(n=>n.attributes['data-tip-art']);
 assert.ok(icons.length>=2);
 for(const icon of icons){
   const art=loading.sapphireTipArt[icon.attributes['data-tip-art']];
   assert.ok(art);assert.ok(icon.style.cssText.includes(art.file));
   if(art.tile)assert.match(icon.style.cssText,/background-position:/);
 }
 assert.ok(nodes.every(n=>!(n.style.cssText||'').includes('author-loading-tips')&&!(n.style.cssText||'').includes('/loading/tip-')));
 assert.ok(nodes.some(n=>n.textContent==='Загрузка…'));
};
const matcher={};
new Function('exports',compile('src/match3/Match3Utility.ts'))(matcher);
for(let i=0;i<12;i++){
 const recipe=loading.sapphireRecipes[i];
 if('rows' in recipe){
   const groups=matcher.match3GetGroups(recipe.rows.map(row=>Array.from(row,Number)),[1]);
   assert.equal(groups.length,1,recipe.title);assert.equal(groups[0].bonus,recipe.engineBonus,recipe.title);
 }
 const a=loading.createCraftedLoadingOverlay(i);assert.ok(a);verifyTip(a.element,i);
 document.body.appendChild(a.element);a.dispose();a.dispose();assert.equal(document.body.children.length,0);
}
// These are exactly the installed field/bonus assets and not legacy tutorial images.
for(const art of Object.values(loading.sapphireTipArt)){
 const b=fs.readFileSync('public/'+art.file);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
}
assert.equal(animationCount,12);assert.equal(cancelled,12);
reduce=true;const reduced=loading.createCraftedLoadingOverlay(0);reduced.dispose();assert.equal(animationCount,12);
reduce=false;requested.length=0;seen.length=0;
const app={stage:new Node(),ticker:{add(){},remove(){}}},exportsNav={};
let fail=false;
const deps={'pixi.js':{Container:Node},'./assets':{areBundlesLoaded:()=>!fail,loadBundles:async()=>{if(fail)throw Error('asset failure');}},'../main':{app},'./pool':{pool:{get:C=>new C()}},'../ui/AdventureCraftedLoadingTips':loading};
new Function('require','exports','document','window','setTimeout','clearTimeout',compile('src/utils/navigation.ts'))(k=>{assert.ok(deps[k],k);return deps[k];},exportsNav,document,window,(f,t)=>{timers.set(++id,{f,t});return id;},i=>timers.delete(i));
const nav=exportsNav.navigation;
let release;
class Screen extends Node{async show(){if(release)await new Promise(r=>release=r);}}
class AnimatedGame extends Node{
 revealDuringShow=true;
 prepare(){this.prepared=true;}
 resize(){this.resized=true;}
 async show(){
  assert.ok(this.prepared&&this.resized);
  assert.equal(document.body.children.length,0,'cover removed before visible entry');
  assert.equal(this.interactiveChildren,false,'entry cannot accept a premature move');
 }
}
class NeedsAssets extends Screen{static assetBundles=['game'];}
async function main(){
 await nav.showScreen(Screen);assert.equal(seen.length,0,'boot unchanged');assert.equal(requested.length,0,'no legacy tip requests');assert.equal(document.body.children.length,0);
 for(let i=0;i<24;i++){
  const before=seen.length;
  const first=nav.showScreen(Screen),second=nav.showScreen(Screen);assert.equal(first,second);
  await first;assert.equal(seen.length,before+1,'one actual overlay per coalesced transition');
  verifyTip(seen.at(-1),i);assert.equal(document.body.children.length,0);
 }
 assert.equal(requested.length,0,'no legacy loading-image requests or wait');
 fail=true;const prior=nav.currentScreen;await assert.rejects(nav.showScreen(NeedsAssets),/asset failure/);assert.equal(nav.currentScreen,prior);assert.equal(prior.interactiveChildren,true);
 assert.equal(document.body.children.length,1,'only recovery, not loading overlay');assert.equal(document.body.children[0].attributes.role,'alert');
 fail=false;await nav.showScreen(Screen);assert.equal(document.body.children.length,0);assert.equal(timers.size,0);assert.equal(cancelled,animationCount);
 await nav.showScreen(AnimatedGame);assert.equal(nav.currentScreen.interactiveChildren,true);
 assert.equal(cancelled,animationCount);
 nav.currentScreen=undefined;await nav.showScreen(AnimatedGame);assert.deepEqual(events,['makar-game-entry-ready']);
 console.log('Sapphire Loading: 12 live tips, 7 engine recipes, 11 current assets, 6 viewport checks, 24 coalesced transitions, first boot, error fallback, reduced motion and disposal.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
