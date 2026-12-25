// Run actual post-install navigation, not a second implementation.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const timers=new Map();let timerId=0;
const timer=(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId;};
const clear=id=>timers.delete(id);
const fire=ms=>{for(const[id,t]of [...timers])if(t.ms===ms){timers.delete(id);t.fn();}};
class Node {
 constructor(){this.children=[];this.style={};this.attrs={};this.interactiveChildren=true;this.visible=true;this.destroyed=false;}
 addChild(x){x.parent=this;this.children.push(x);return x;}
 appendChild(x){return this.addChild(x);}
 append(...xs){xs.forEach(x=>this.addChild(x));}
 removeChild(x){this.children=this.children.filter(y=>x!==y);x.parent=undefined;}
 remove(){this.parent?.removeChild(this);}
 setAttribute(k,v){this.attrs[k]=v;}
 destroy(){assert(!this.destroyed);this.destroyed=true;this.remove();}
}
const document={body:new Node(),createElement:()=>new Node(),baseURI:'https://example.test/',hidden:false};
const assignments=[];
const window={location:{assign:x=>assignments.push(x)},dispatchEvent(){}};
const tickers=new Set(),app={stage:new Node(),ticker:{add:(f,c)=>tickers.add(c),remove:(f,c)=>tickers.delete(c)}};
let failures=0,requests=0,loaded=false;
const deps={'pixi.js':{Container:Node},'../main':{app},'./pool':{pool:{get:C=>new C()}},
 './assets':{areBundlesLoaded:()=>loaded,loadBundles:async()=>{requests++;if(failures-->0)throw Error('interrupted asset');loaded=true;}},
 '../ui/AdventureCraftedLoadingTips':{createCraftedLoadingOverlay:()=>{const element=new Node();return{element,dispose:()=>element.remove()};}}};
const source=fs.readFileSync('src/utils/navigation.ts','utf8');let code;
try{
 const ts=require('typescript');
 code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
}catch(e){
 if(e.code!=='MODULE_NOT_FOUND')throw e;
 // Local Node 24 fallback (production uses TypeScript from project).
 code=require('node:module').stripTypeScriptTypes(source,{mode:'transform'});
 code=code.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];?/gm,'const {$1}=require("$2");').replace(/^export const navigation =/m,'const navigation = exports.navigation =');
}
const exportsObject={};
new Function('require','exports','document','window','setTimeout','clearTimeout',code)(id=>{assert(deps[id],id);return deps[id];},exportsObject,document,window,timer,clear);
const nav=exportsObject.navigation;
let constructed=0;
class Screen extends Node{constructor(){super();constructed++;}async show(){}async hide(){}update(){}reset(){}}
class AssetsScreen extends Screen{static assetBundles=['game'];}
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{resolve,promise}};
const recovery=()=>document.body.children.find(x=>x.attrs.role==='status'||x.attrs.role==='alert');
(async()=>{
 // Simulate a cold start lasting more than the watchdog: no alert/reload.
 const gate=deferred();class Slow extends Screen{async show(){await gate.promise;}}
 const task=nav.showScreen(Slow);assert.equal(nav.showScreen(Screen),task);
 await Promise.resolve();fire(12000);
 let panel=recovery();assert.equal(panel.attrs.role,'status');assert.match(panel.children[0].textContent,/Продолжаем загрузку/);assert.equal(panel.children[2].hidden,true);
 fire(35000);panel=recovery();assert.equal(panel.attrs.role,'status');assert.equal(panel.children[2].hidden,false);assert.equal(document.body.children.length,1);
 assert.equal(assignments.length,0);gate.resolve();await task;
 assert(!recovery());assert.equal(timers.size,0);assert.equal(nav.currentScreen.interactiveChildren,true);assert.equal(constructed,1);
 // Failed first fetch, successful retry: old screen stays alive until resources ready and a single constructor runs.
 failures=1;loaded=false;const before=nav.currentScreen;await nav.showScreen(AssetsScreen);
 assert.equal(requests,2);assert.equal(constructed,2);assert(before.destroyed);assert(!recovery());
 // Persistent network failure: two attempts only, no screen/life duplication, old screen still interactive.
 failures=2;loaded=false;const old=nav.currentScreen;await assert.rejects(nav.showScreen(AssetsScreen),/interrupted asset/);
 assert.equal(requests,4);assert.equal(constructed,2);assert.equal(nav.currentScreen,old);assert(old.interactiveChildren);assert.equal(old.visible,true);
 panel=recovery();assert.equal(panel.attrs.role,'alert');assert.match(panel.children[0].textContent,/Не удалось загрузить/);assert.equal(panel.children[2].hidden,false);
 assert.equal(assignments.length,0);assert.equal(timers.size,0);
 // Real GPU loss overrides a waiting notification and is cleared on restoration even mid-flight.
 const listeners={};nav.watchRenderer({addEventListener:(key,fn)=>listeners[key]=fn});
 const gate2=deferred();class Slow2 extends Screen{async show(){await gate2.promise;}}
 const current=nav.showScreen(Slow2);for(let i=0;i<6;i++)await Promise.resolve();
 fire(12000);assert.equal(recovery().attrs.role,'status');
 let prevented=false;listeners.webglcontextlost({preventDefault(){prevented=true;}});
 assert(prevented);assert.equal(recovery().attrs.role,'alert');assert.match(recovery().children[0].textContent,/графику/);
 fire(35000);assert.equal(recovery().attrs.role,'alert');
 listeners.webglcontextrestored();assert(!recovery());gate2.resolve();await current;assert.equal(timers.size,0);
 assert.equal(tickers.size,1);assert.equal(nav.container.children.length,1);assert.equal(assignments.length,0);

 // All portrait and toolbar positions refer to the actual current game layout.
 const artSrc=fs.readFileSync('src/ui/SapphireGameplayArt.ts','utf8');
 let art;
 try{const ts=require('typescript');const js=ts.transpileModule(artSrc,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;art=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));}
 catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;art=await import(pathToFileURL(path.resolve('src/ui/SapphireGameplayArt.ts')));}
 const a=art.sapphireGameplay;
 const maskBottom=a.portraitY+(a.portraitClipCenter+a.portraitClipRadius)*a.portraitScale;
 assert(Math.abs(maskBottom-(88+44.75))<.001,'portrait touches the inner lower rim');
 assert(a.gearDiameter<=44&&a.gearDiameter>=40);
 assert(145.4+a.gearDiameter/2<168,'visual gear stays within footer well');
 const matte=fs.readFileSync('src/ui/PremiumMatteGameplay.ts','utf8').replace(/\s+/g,'');
 const hud=fs.readFileSync('src/ui/PremiumHud.ts','utf8').replace(/\s+/g,'');
 assert(matte.includes('.circle(0,sapphireGameplay.portraitClipCenter,sapphireGameplay.portraitClipRadius)'));
 assert(hud.includes('sapphireGameplay.gearDiameter,sapphireGameplay.gearDiameter'));
 // Still retain the 54x54 hit target on small screens.
 assert(hud.includes('newRectangle(-27,-27,54,54)'));
 console.log('Sapphire stability: long cold start, single retry, persistent failure, recovery while loading, no automatic reload, portrait mask and gear hit area passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
