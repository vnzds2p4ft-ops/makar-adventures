import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),marker='AUTHOR_UI_SHOP_43';
function put(p,b){const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Shop43 anchor not unique: '+a.slice(0,100));return s.replace(a,()=>b);}
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
const records=JSON.parse(fs.readFileSync(path.join(here,'shop43-assets.json'),'utf8'));
for(const item of records){
 const bytes=item.parts?Buffer.concat(item.parts.map(p=>fs.readFileSync(path.join(here,'parts',p)))):fs.readFileSync(path.join(here,'art',item.name));
 if(bytes.length!==item.size||createHash('sha256').update(bytes).digest('hex')!==item.sha)throw Error('Shop43 artwork corrupted: '+item.name);
 put('public/premium-shop/ui43/'+item.name,bytes);
}
edit('public/golden-home-polish.css',s=>replace(s,'/* Home only:',fs.readFileSync(path.join(here,'shop-43.css'),'utf8')+'\n'+fs.readFileSync(path.join(here,'shop-43-dock.css'),'utf8')+'\n/* Home only:'));
edit('src/ui/PremiumShop.ts',s=>{
 for(const anchor of ['economy.purchaseStatus(id)','confirm.consume(id,now)','economy.buy(id)','economy.claimDaily()','economy.claimQuest()','economy.claimMilestone(id)','rewardFlight.play(','Оплата реальными деньгами не подключена'])if(!s.includes(anchor))throw Error('Shop economy contract changed: '+anchor);
 s=replace(s,"d.className='makar-category premium-shop harmony41 harmony42'","d.className='makar-category premium-shop harmony41 harmony42 shop43'");
 s=replace(s,"const shopAuthorArt: Record<string,string> = {","const shopAuthorArt: Record<string,string> = {'shop43-chest':'premium-shop/ui43/chest.webp','shop43-coins':'premium-shop/ui43/coins.webp','shop43-crystals':'premium-shop/ui43/crystals.webp',");
 s=replace(s,"const tabButtons=shopTabs.map(([id,title,art])=>{const b=button(nav,'',()=>{if(disposed)return;tab=id;confirm.clear();notice.textContent='';render();},'shop-tab');picture(b,art,'shop-tab-icon');el('span','',b,title);return b;});",`const showTab=(id:ShopTab)=>{if(disposed)return;tab=id;confirm.clear();notice.textContent='';render();d.scrollTop=0;};
    const tabButtons=shopTabs.map(([id,title,art])=>{const b=button(nav,'',()=>showTab(id),'shop-tab');picture(b,art,'shop-tab-icon');el('span','',b,title);return b;});`);
 const start=s.indexOf('    function offers(){'),end=s.indexOf('    function currency(){',start);
 if(start<0||end<=start||s.indexOf('    function offers(){',start+1)>=0)throw Error('Shop offers anchor missing');
 s=s.slice(0,start)+fs.readFileSync(path.join(here,'shop-43-offers.ts.txt'),'utf8')+'\n'+s.slice(end);
 s=replace(s,"()=>{tab='chests';render();},'shop-button shop-buy'","()=>showTab('chests'),'shop-button shop-buy'");
 return s;
});
put('scripts/ui-shop-43-regression.cjs',fs.readFileSync(path.join(here,'shop-43-regression.cjs')));
put('scripts/shop43-assets.json',fs.readFileSync(path.join(here,'shop43-assets.json')));
put('scripts/ui-shop-43-live-output.mjs',fs.readFileSync(path.join(here,'shop-43-live-output.mjs')));
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
pkg.scripts['test:ui-shop-43']='node scripts/ui-shop-43-regression.cjs';
const gate='node scripts/ui-shop-43-regression.cjs && ';if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;
const outputGate='node scripts/ui-shop-43-live-output.mjs';if(!pkg.scripts['test:build-output'].includes(outputGate))pkg.scripts['test:build-output']+=' && '+outputGate;
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Shop Final Polish 4.3: Atlantis treasure scene, real catalog shortcuts, preserved economy and transaction safeguards.');

await import('../ui44-polish/ui-polish-44.mjs');
