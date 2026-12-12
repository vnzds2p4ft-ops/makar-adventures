// BETA 10.2.3.3 — shared dock, direct entry, live category routing.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/match3/Campaign.ts','src/match3/Economy.ts','public/premium-home/reference/approved-reference.png','public/premium-home/reference/nav.png','public/premium-map/reference/approved-reference.png'];
const hash=f=>createHash('sha256').update(fs.readFileSync(root+f)).digest('hex'),before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Shared dock patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
for(const [a,b] of [['beta10233-dock.js.txt','public/shared-dock.js'],['beta10233-dock.css.txt','public/shared-dock.css']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(const file of ['index.html','public/campaign.html']){
 edit(file,'</head>','<link rel="stylesheet" href="./shared-dock.css"></head>');
 if(file==='index.html')edit(file,'<script type="module" src="/src/main.ts">','<script src="./shared-dock.js"></script>\n    <script type="module" src="/src/main.ts">');
 else edit(file,'</body>','<script src="./shared-dock.js"></script></body>');
}
const ref='src/ui/ReferenceHome.ts';
edit(ref,' public resize(w:number,h:number,safe:', ' public setDockVisible(visible:boolean){for(const item of this.items)if(item.anchor===734)item.node.visible=visible;this.footerFill.visible=visible;}\n public resize(w:number,h:number,safe:');
const home='src/screens/HomeScreen.ts';
edit(home,'    private referenceHome?:ReferenceHome;','    private dockSwitching=false;\n    private referenceHome?:ReferenceHome;');
edit(home,'        this.referenceHome.visible=active;this.referenceAmbient.visible=active;','        this.referenceHome.visible=active;this.referenceAmbient.visible=active;\n        this.referenceHome.setDockVisible(!this.sharedDock());');
edit(home,'        if(active)for(const item of [this.bannerPlate','        if(this.sharedDock())for(const item of [this.footer,...this.nav,...this.navHits,...this.navLabels,...this.badges,...this.badgeCounts])item.visible=false;\n        if(active)for(const item of [this.bannerPlate');
edit(home,'    private selectTab(i:number){',"    private sharedDock(){\n        if(typeof window==='undefined')return undefined;\n        return (window as Window & {makarDock?:{mount:(i:number,fn:(i:number)=>void)=>void;hide:()=>void;setActive:(i:number)=>void;go:(i:number)=>void;currentTab:()=>number}}).makarDock;\n    }\n    private categoryDialog(i:number){\n        return (i===1||i===3)?document.getElementById(i===1?'makar-premium-rankings':'makar-premium-teams') as HTMLDialogElement|null:null;\n    }\n    private syncSharedDock(){\n        const dock=this.sharedDock();if(!dock||!this.ready||!this.referenceHome)return;\n        const popup=navigation.currentPopup;\n        if(!this.dockSwitching){\n            if(popup instanceof ShopPopup&&this.selected===2)this.selectTab(4);\n            else if(this.selected===4&&!popup)this.selectTab(2);\n            else if((this.selected===1||this.selected===3)&&!this.categoryDialog(this.selected)?.open)this.selectTab(2);\n        }\n        if(popup&&!(popup instanceof ShopPopup)){dock.hide();return;}\n        if(document.getElementById('makar-social-account')){dock.hide();return;}\n        dock.mount(this.selected,i=>void this.openDockTab(i));\n        for(const item of [this.footer,...this.nav,...this.navHits,...this.navLabels,...this.badges,...this.badgeCounts])item.visible=false;\n    }\n    private async openDockTab(i:number){\n        const dock=this.sharedDock();\n        if(!dock||!this.ready||this.launching||this.dockSwitching||this.selected===i||i<0||i>4)return;\n        this.dockSwitching=true;\n        try{\n            const popup=navigation.currentPopup;\n            if(popup){if(!(popup instanceof ShopPopup))return;await navigation.dismissPopup();if(navigation.currentPopup)return;}\n            const dialog=this.categoryDialog(this.selected);\n            if(dialog?.open){dialog.close();dialog.remove();}\n            if(i===0){dock.go(0);return;}\n            this.selectTab(i);dock.setActive(i);\n            if(i===1||i===3)this.openTabAction();\n            if(i===4)await navigation.presentPopup(ShopPopup);\n        }catch(e){console.warn('[Dock] category failed',e);this.selectTab(2);}\n        finally{this.dockSwitching=false;this.syncSharedDock();}\n    }\n    private selectTab(i:number){");
edit(home,'nav:i=>{if(i===0)window.location.href=\'./campaign.html\';else this.selectTab(i);}',"nav:i=>{if(this.sharedDock())void this.openDockTab(i);else if(i===0)window.location.href='./campaign.html';else this.selectTab(i);}");
edit(home,'if(!this.ready)return;const now=performance.now();','if(!this.ready)return;this.syncSharedDock();const now=performance.now();');
edit(home,'    public focus(){','    private openInitialDockTab(){const dock=this.sharedDock();if(!dock||!this.referenceHome)return;this.syncSharedDock();const i=dock.currentTab();if(i!==2)void this.openDockTab(i);}\n    public focus(){');
edit(home,'this.resize(navigation.width,navigation.height);this.interactiveChildren=true;','this.resize(navigation.width,navigation.height);this.interactiveChildren=true;this.openInitialDockTab();');
edit(home,'public async hide(){this.ready=false;this.interactiveChildren=false;}','public async hide(){this.sharedDock()?.hide();this.ready=false;this.interactiveChildren=false;}');
// Keep the approved ranking and team functions and requests. Only their top-level presentation becomes a category.
const social='src/utils/socialAccount.ts';
const p=root+social;let s=fs.readFileSync(p,'utf8');
for(const name of ['openPremiumRankings','openPremiumTeams']){
 const start=s.indexOf('export function '+name+'(');assert.ok(start>=0,name);
 // A later non-exported dialog may share the same opening sequence. Limit to this function's closing line.
 const end=s.indexOf('\n}',start+1);assert.ok(end>start,'Category function end '+name);
 const cut=end+2;let part=s.slice(start,cut);
 const old='document.body.append(d);d.showModal();void refresh();';
 assert.equal(part.split(old).length,2,'Category presentation anchor '+name);
 part=part.replace(old,"document.body.append(d);d.classList.add('makar-category');d.show();void refresh();");
 s=s.slice(0,start)+part+s.slice(cut);
}
fs.writeFileSync(p,s);
// Execute the actual browser controller in a small DOM double (not a visual test).
class Element{
 constructor(){this.children=[];this.dataset={};this.style={};this.attrs={};this.classList={contains:()=>false};}
 append(...x){this.children.push(...x);}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
}
const body=new Element(),urls=[],selected=[],location={search:'?tab=team',assign:u=>urls.push(u)},window={matchMedia:()=>({matches:true}),addEventListener(){}};
vm.runInNewContext(fs.readFileSync(root+'public/shared-dock.js','utf8'),{window,location,URLSearchParams,document:{body,createElement:()=>new Element()},setTimeout:fn=>fn()});
const dock=window.makarDock;assert.equal(dock.currentTab(),3);
dock.mount(2,i=>selected.push(i));const nav=body.children[0],inner=nav.children[0],plate=inner.children[0];
for(let i=0;i<5;i++){dock.setActive(i);assert.equal(nav.dataset.active,String(i));assert.equal(plate.style.transform,'translateX('+(100*i)+'%)');assert.equal(inner.children.slice(1).filter(b=>b.attrs['aria-current']==='page').length,1);}
dock.setActive(2);inner.children[1].onclick();assert.deepEqual(selected,[0]);dock.hide();assert.equal(nav.hidden,true);dock.mount(0);assert.equal(nav.hidden,false);inner.children[3].onclick();assert.deepEqual(urls,['./']);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unrelated file changed '+frozen[i]);
console.log('BETA 10.2.3.3 shared dock state, five tabs, route, hide/show and original asset assertions passed (DOM doubles).');
