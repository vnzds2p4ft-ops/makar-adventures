// BETA 10.3.4 — no new main-page navigations or economy changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/PremiumShop.ts','src/utils/socialAccount.ts','src/match3/Economy.ts','src/match3/Campaign.ts','public/campaign-regions.mjs',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Smooth navigation anchor '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const dock='public/shared-dock.js';
edit(dock,"if(nav.dataset.active!==String(i)){nav.dataset.active=String(i);plate.style.transform='translateX('+(i*100)+'%)';}\n  buttons.forEach((b,n)=>{if(n===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});","if(nav.dataset.active===String(i))return;\n  nav.dataset.active=String(i);plate.style.transform='translateX('+(i*100)+'%)';\n  buttons.forEach((b,n)=>{if(n===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});");
edit(dock,"plate.setAttribute('aria-hidden','true');inner.append(plate);","plate.setAttribute('aria-hidden','true');plate.style.transform='translateX('+(active*100)+'%)';inner.append(plate);");
edit('src/screens/HomeScreen.ts',"        frame.src=new URL('campaign.html?embedded=1',document.baseURI).href;\n        d.append(frame);document.body.append(d);d.show();\n        d.addEventListener('close',()=>d.remove(),{once:true});","        const loading=document.createElement('div');loading.className='map-loading';\n        loading.setAttribute('role','status');loading.textContent='Открываем карту…';\n        let loaded=false;\n        const ready=()=>{if(!d.isConnected||!d.open)return;loaded=true;d.dataset.mapReady='true';loading.hidden=true;};\n        frame.addEventListener('load',ready);\n        const failed=()=>{if(loaded||!d.isConnected||!d.open)return;loading.textContent='Карта пока не загрузилась. Можно вернуться на другую вкладку или попробовать ещё раз.';const retry=document.createElement('button');retry.type='button';retry.textContent='Повторить';retry.onclick=()=>{loading.textContent='Открываем карту…';frame.src=new URL('campaign.html?embedded=1',document.baseURI).href;};loading.append(retry);};\n        frame.addEventListener('error',failed);\n        d.append(frame,loading);document.body.append(d);d.show();\n        frame.src=new URL('campaign.html?embedded=1',document.baseURI).href;\n        d.addEventListener('close',()=>{frame.removeEventListener('load',ready);frame.removeEventListener('error',failed);d.remove();},{once:true});");
const style=fs.readFileSync(new URL('./beta1034-smooth.css.txt',import.meta.url),'utf8');
fs.writeFileSync(root+'public/premium-smooth.css',style);
for(const p of ['index.html','public/campaign.html'])edit(p,'<link rel="stylesheet" href="./premium-mobile.css">','<link rel="stylesheet" href="./premium-mobile.css"><link rel="stylesheet" href="./premium-smooth.css">');
// Production dock controller: repeated per-frame mounts do not mutate ARIA state.
class E{
 constructor(){this.children=[];this.dataset={};this.style={};this.attrs={};this.writes=0;this.classList={contains:()=>false};}
 append(...x){this.children.push(...x);}setAttribute(k,v){this.attrs[k]=v;this.writes++;}removeAttribute(k){delete this.attrs[k];this.writes++;}
}
const body=new E(),selected=[],urls=[],location={search:'',assign:u=>urls.push(u)},window={matchMedia:()=>({matches:true}),addEventListener(){}};window.parent=window;
vm.runInNewContext(fs.readFileSync(root+dock,'utf8'),{window,location,URL,URLSearchParams,document:{body,createElement:()=>new E()},setTimeout:f=>f()});
const controller=window.makarDock;const cb=i=>{selected.push(i);controller.setActive(i);};controller.mount(2,cb);
const nav=body.children[0],inner=nav.children[0],plate=inner.children[0],tabs=inner.children.slice(1),writes=()=>tabs.reduce((n,b)=>n+b.writes,0);
let count=0;const eq=(a,b)=>{assert.deepEqual(a,b);count++;};
const initial=writes();for(let i=0;i<120;i++)controller.mount(2,cb);eq(writes(),initial);eq(plate.style.transform,'translateX(200%)');
for(const i of [0,3,1,4,2]){controller.select(i);eq(nav.dataset.active,String(i));eq(plate.style.transform,'translateX('+(100*i)+'%)');eq(tabs.filter(b=>b.attrs['aria-current']==='page').length,1);const n=writes();controller.mount(i,cb);controller.select(i);eq(writes(),n);}
eq(selected,[0,3,1,4,2]);eq(urls,[]);controller.hide();eq(nav.hidden,true);controller.mount(2,cb);eq(nav.hidden,false);
for(let i=0;i<frozen.length;i++)eq(hash(frozen[i]),before[i]);
console.log('BETA 10.3.4 '+count+' dock state, repeated mount, navigation and frozen-file assertions passed (DOM doubles, not device rendering).');
