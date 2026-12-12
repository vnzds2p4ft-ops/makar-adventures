// BETA 10.3.1.1 — keep map inside the running game; no boot splash on category changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/match3/Economy.ts','src/match3/Campaign.ts','public/campaign-regions.mjs','src/ui/PremiumShop.ts',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')];
const hash=f=>createHash('sha256').update(fs.readFileSync(root+f)).digest('hex'),before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Navigation patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const dock='public/shared-dock.js';
edit(dock," const mapPage=document.body.classList.contains('premium-map-page');"," const mapPage=document.body.classList.contains('premium-map-page');\n const embedded=mapPage&&window.parent!==window&&new URLSearchParams(location.search).get('embedded')==='1';");
edit(dock," function create(){"," function select(i){if(!valid(i)||pending||active===i)return;if(onSelect)onSelect(i);else go(i);}\n function create(){");
edit(dock,"b.onclick=()=>{if(pending||active===i)return;if(onSelect)onSelect(i);else go(i);};","b.onclick=()=>select(i);");
edit(dock," window.makarDock={mount,hide,setActive,go,currentTab};\n if(mapPage)mount(0);"," window.makarDock={mount,hide,setActive,go,currentTab,select};\n if(embedded){\n   document.body.classList.add('makar-map-embedded');\n   document.addEventListener('click',event=>{\n     if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;\n     const target=event.target&&event.target.closest?event.target.closest('a[href]'):null;\n     if(!target)return;\n     const url=new URL(target.href,location.href);\n     if(url.origin!==location.origin)return;\n     const here=new URL(location.href),folder=new URL('./',here);\n     if(url.pathname===here.pathname)return; // keep map anchors and jump controls inside the map\n     const appEntry=url.pathname===folder.pathname||url.pathname===folder.pathname+'index.html';\n     event.preventDefault();\n     if(appEntry&&!url.search&&!url.hash){window.parent.makarDock.select(2);return;}\n     // Level starts, reward shortcuts and diary remain explicit navigations, not main-tab switches.\n     window.parent.location.assign(url.href);\n   });\n }else if(mapPage)mount(0);");
const home='src/screens/HomeScreen.ts';
edit(home,'    private dockSwitching=false;','    private dockSwitching=false;\n    private initialDockTabRead=false;');
edit(home,"return (i===1||i===3||i===4)?document.getElementById(i===1?'makar-premium-rankings':i===3?'makar-premium-teams':'makar-premium-shop') as HTMLDialogElement|null:null;","return (i===0||i===1||i===3||i===4)?document.getElementById(i===0?'makar-premium-map':i===1?'makar-premium-rankings':i===3?'makar-premium-teams':'makar-premium-shop') as HTMLDialogElement|null:null;");
edit(home,'else if((this.selected===1||this.selected===3)&&!this.categoryDialog(this.selected)?.open)this.selectTab(2);','else if((this.selected===0||this.selected===1||this.selected===3)&&!this.categoryDialog(this.selected)?.open)this.selectTab(2);');
edit(home,'            if(i===0){dock.go(0);return;}\n            this.selectTab(i);dock.setActive(i);','            this.selectTab(i);dock.setActive(i);\n            if(i===0){this.openEmbeddedMap();return;}');
edit(home,'    private async openDockTab(i:number){',"    private openEmbeddedMap(){\n        if(document.getElementById('makar-premium-map'))return;\n        const d=document.createElement('dialog');d.id='makar-premium-map';d.className='makar-category';\n        d.setAttribute('aria-label','Карта приключений');\n        const frame=document.createElement('iframe');frame.title='Карта приключений';\n        frame.src=new URL('campaign.html?embedded=1',document.baseURI).href;\n        d.append(frame);document.body.append(d);d.show();\n        d.addEventListener('close',()=>d.remove(),{once:true});\n    }\n    private async openDockTab(i:number){");
edit(home,'private openInitialDockTab(){const dock=this.sharedDock();if(!dock||!this.referenceHome)return;this.syncSharedDock();const i=dock.currentTab();if(i!==2)void this.openDockTab(i);}','private openInitialDockTab(){const dock=this.sharedDock();if(!dock||!this.referenceHome)return;this.syncSharedDock();if(this.initialDockTabRead)return;this.initialDockTabRead=true;const i=dock.currentTab();if(i!==2)void this.openDockTab(i);}');
edit(home,'public async hide(){this.sharedDock()?.hide();this.ready=false;this.interactiveChildren=false;}','public async hide(){const dock=this.sharedDock();if(dock){dock.hide();const map=this.categoryDialog(0);if(map?.open){map.close();map.remove();}}this.ready=false;this.interactiveChildren=false;}');
fs.appendFileSync(root+'public/shared-dock.css',"\n/* Map is a same-origin category surface over the existing game; dock stays in the parent. */\n#makar-premium-map.makar-category{position:fixed;inset:env(safe-area-inset-top,0px) 0 calc(clamp(58px,16.1vw,86px) + env(safe-area-inset-bottom,0px));width:auto;height:auto;max-width:none;max-height:none;box-sizing:border-box;margin:0;padding:0;border:0;border-radius:0;background:#102452;color:white;overflow:hidden;z-index:700}\n#makar-premium-map iframe{display:block;width:100%;height:100%;border:0;background:#102452}\nbody.premium-map-page.makar-map-embedded main{padding-bottom:24px!important}\nbody.premium-map-page.makar-map-embedded #makar-shared-dock{display:none!important}\n");
// Execute the production dock in DOM doubles, checking embedded and standalone entry paths.
class Element{
 constructor(isMap=false){this.children=[];this.dataset={};this.style={};this.attrs={};this.classes=new Set(isMap?['premium-map-page']:[]);this.classList={contains:x=>this.classes.has(x),add:x=>this.classes.add(x)};}
 append(...x){this.children.push(...x);}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
}
function boot(isMap,embedded){
 const body=new Element(isMap),urls=[],selected=[],events={},listeners={};
 const url=new URL('https://game.example/'+(isMap?'campaign.html'+(embedded?'?embedded=1':''):''));
 const location={href:url.href,origin:url.origin,search:url.search,assign:u=>urls.push(u)};
 const window={matchMedia:()=>({matches:true}),addEventListener:(k,f)=>listeners[k]=f};
 window.parent=embedded?{makarDock:{select:i=>selected.push(i)},location:{assign:u=>urls.push(u)}}:window;
 vm.runInNewContext(fs.readFileSync(root+'public/shared-dock.js','utf8'),{window,location,URL,URLSearchParams,document:{body,createElement:()=>new Element(),addEventListener:(k,f)=>events[k]=f},setTimeout:f=>f()});
 return {body,urls,selected,events,dock:window.makarDock};
}
const app=boot(false,false);
app.dock.mount(2,i=>{app.selected.push(i);app.dock.setActive(i);});
for(const i of [0,3,1,4,2]){app.dock.select(i);assert.equal(app.body.children[0].dataset.active,String(i));}
assert.deepEqual(app.selected,[0,3,1,4,2]);assert.deepEqual(app.urls,[]);
const frame=boot(true,true);assert.equal(frame.body.children.length,0);assert.ok(frame.body.classes.has('makar-map-embedded'));
function click(path){let stopped=false;frame.events.click({button:0,target:{closest:()=>({href:'https://game.example/'+path})},preventDefault(){stopped=true;}});return stopped;}
assert.equal(click(''),true);assert.deepEqual(frame.selected,[2]);
assert.equal(click('campaign.html#routes'),false);assert.equal(click('?game=1&level=19'),true);
assert.deepEqual(frame.urls,['https://game.example/?game=1&level=19']);
const standalone=boot(true,false);assert.equal(standalone.body.children[0].dataset.active,'0');standalone.dock.select(3);assert.deepEqual(standalone.urls,['./?tab=team']);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unrelated file changed '+frozen[i]);
console.log('BETA 10.3.1.1 main-tab transitions, embedded map links, standalone fallback and frozen gameplay assertions passed (DOM doubles).');
