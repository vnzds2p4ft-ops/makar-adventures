// Economy Balance 1.2: optional coin offers in the real full shop.
// Legacy four-item catalog, small popup, existing prices and save format remain intact.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_ECONOMY_BALANCE_12';
function once(s,a,b,label){
 const n=typeof a==='string'?s.split(a).length-1:[...s.matchAll(new RegExp(a.source,a.flags.replace('g','')+'g'))].length;
 assert.equal(n,1,'Economy Balance 1.2: '+label);
 return s.replace(a,b);
}
export function patchEconomy(s){
 if(s.includes(marker))return s;
 s=once(s,'export type ShopItem = keyof typeof SHOP;',m=>m+`
/** Additional optional offers; the legacy popup still uses its original four items. */
export const COIN_SHOP_OPTIONS = {
    life1: { currency: 'coins', price: 90 },
    unlimited30coins: { currency: 'coins', price: 750 },
} as const;
export const SHOP_OFFERS = {
    life1: COIN_SHOP_OPTIONS.life1,
    refill: SHOP.refill,
    unlimited15: SHOP.unlimited15,
    unlimited30coins: COIN_SHOP_OPTIONS.unlimited30coins,
    unlimited30: SHOP.unlimited30,
    unlimited60: SHOP.unlimited60,
} as const;
export type ShopPurchaseItem = keyof typeof SHOP_OFFERS;
`,'optional offer catalog');
 s=once(s,/const unlimitedMinutes = \{ unlimited15: 15, unlimited30: 30, unlimited60: 60 \} as const;/,
  'const unlimitedMinutes = { unlimited15: 15, unlimited30coins: 30, unlimited30: 30, unlimited60: 60 } as const;','timer durations');
 s=once(s,'private shopStatus(id: ShopItem,','private shopStatus(id: ShopPurchaseItem,','status type');
 s=once(s,'purchaseStatus(id: ShopItem)','purchaseStatus(id: ShopPurchaseItem)','public status');
 s=once(s,'buy(id: ShopItem)','buy(id: ShopPurchaseItem)','wallet purchase type');
 s=once(s,'Object.hasOwn(SHOP, id)','Object.hasOwn(SHOP_OFFERS, id)','validated ID');
 assert.equal(s.split('const item = SHOP[id];').length-1,2,'wallet definition references');
 s=s.replaceAll('const item = SHOP[id];','const item = SHOP_OFFERS[id];');
 s=once(s,"id === 'refill' && s.lives === MAX_LIVES","(id === 'refill' || id === 'life1') && s.lives === MAX_LIVES",'full lives guard');
 s=once(s,"id !== 'refill' && Math.max(now, s.unlimitedUntil)","id !== 'refill' && id !== 'life1' && Math.max(now, s.unlimitedUntil)",'timer limit guard');
 s=once(s,"} else s.unlimitedUntil = Math.max(now, s.unlimitedUntil) + unlimitedMinutes[id] * 60_000;",
  "} else if (id === 'life1') {\n            s.lives++;\n            if (s.lives === MAX_LIVES) s.nextLifeAt = 0;\n        } else s.unlimitedUntil = Math.max(now, s.unlimitedUntil) + unlimitedMinutes[id] * 60_000;",'atomic one-life benefit');
 return marker+'\n'+s;
}
export function patchConfirmation(s){
 if(s.includes(marker))return s;
 assert.equal([...s.matchAll(/\bShopItem\b/g)].length,5,'confirmation item contracts');
 return marker+'\n'+s.replaceAll(/\bShopItem\b/g,'ShopPurchaseItem');
}
export function patchShop(s){
 if(s.includes(marker))return s;
 assert.equal([...s.matchAll(/\bSHOP\b/g)].length,4,'full shop catalog references');
 assert.equal([...s.matchAll(/\bShopItem\b/g)].length,4,'full shop types');
 s=s.replaceAll(/\bSHOP\b/g,'SHOP_OFFERS').replaceAll(/\bShopItem\b/g,'ShopPurchaseItem');
 s=once(s,"refill: 'Пополнить жизни',","life1: 'Одна жизнь',\n    refill: 'Пополнить жизни',",'single life label');
 s=once(s,"unlimited30: 'Безлимит 30 мин',","unlimited30coins: 'Безлимит 30 мин за монеты',\n    unlimited30: 'Безлимит 30 мин',",'coin timer label');
 s=once(s,"id === 'refill' ? 'Восстановление до 5 жизней' : 'Играй без расхода жизней'",
  "id === 'life1' ? 'Восстановление одной жизни' : id === 'refill' ? 'Восстановление до 5 жизней' : 'Играй без расхода жизней'",'accurate descriptions');
 s=once(s,"button(a.info, 'Сундуки и награды', () => showTab('chests'), 'shop-button shop-buy');",m=>m+
  "\n        if (tab === 'coins') button(a.info, 'Жизни за монеты', () => showTab('lives'), 'shop-button shop-buy');",'coin spending shortcut');
 return marker+'\n'+s;
}
export function deriveStress(s,checks){
 const sub=(a,b,label)=>s=once(s,a,b,label);
 sub("process.env.ECON_BALANCE11_CI||path.resolve(__dirname,'../../ci/economy-balance-v11')",
  "process.env.ECON_BALANCE12_CI||path.resolve(__dirname,'../../ci/economy-balance-v12')",'separate report folder');
 sub('const rawCampaign=fs.readFileSync',checks+'\nconst rawCampaign=fs.readFileSync','direct offer checks');
 sub('refills:0,unlimited:0,spent:0','refills:0,unlimited:0,singleLives:0,unlimited30coins:0,spent:0','additional metrics');
 sub("const useUnlimited=sessionEnd-now>=12*MINUTE&&s.coins>=SHOP.unlimited15.price;\n     if(useUnlimited&&debit('lives',()=>e.buy('unlimited15'),SHOP.unlimited15.price))metric.unlimited++;\n     else if(s.coins>=SHOP.refill.price&&debit('lives',()=>e.buy('refill'),SHOP.refill.price))metric.refills++;",
  `const remaining=sessionEnd-now,offers=core.SHOP_OFFERS;
     // Illustrative optional shopping preference. Never a forced or automatic game purchase.
     if(remaining>=20*MINUTE&&s.coins>=offers.unlimited30coins.price&&debit('lives',()=>e.buy('unlimited30coins'),offers.unlimited30coins.price))metric.unlimited30coins++;
     else if(remaining>=12*MINUTE&&s.coins>=SHOP.unlimited15.price&&debit('lives',()=>e.buy('unlimited15'),SHOP.unlimited15.price))metric.unlimited++;
     else if(remaining<=5*MINUTE&&s.coins>=offers.life1.price&&debit('lives',()=>e.buy('life1'),offers.life1.price))metric.singleLives++;
     else if(s.coins>=SHOP.refill.price&&debit('lives',()=>e.buy('refill'),SHOP.refill.price))metric.refills++;
     else if(s.coins>=offers.life1.price&&debit('lives',()=>e.buy('life1'),offers.life1.price))metric.singleLives++;`,'optional flexible spend simulation');
 sub("'refills','unlimited','spent'","'refills','unlimited','singleLives','unlimited30coins','spent'",'summary metrics');
 sub('const output={version:1.1,','const output={version:1.2,','version');
 assert.equal(s.split('process.env.ECON_BALANCE11_OUTPUT').length-1,3,'independent reference');
 s=s.replaceAll('process.env.ECON_BALANCE11_OUTPUT','process.env.ECON_BALANCE12_OUTPUT');
 sub('Economy Balance 1.1 PASS','Economy Balance 1.2 PASS','new stage log');
 return s;
}
const files=[
 ['src/match3/Economy.ts',patchEconomy],
 ['src/match3/ShopConfirmation.ts',patchConfirmation],
 ['src/ui/PremiumShop.ts',patchShop],
].map(([name,fn])=>{const file=path.join(root,name),updated=fn(fs.readFileSync(file,'utf8'));assert.equal(fn(updated),updated,'idempotent '+name);return [file,updated];});
const prior=path.join(root,'scripts/economy-balance-11-regression.cjs'),filename='economy-balance-12-regression.cjs';
const script=deriveStress(fs.readFileSync(prior,'utf8'),fs.readFileSync(path.join(here,'shop-checks.cjs'),'utf8'));
if(!process.env.ECON_BALANCE12_GENERATE)assert.ok(fs.existsSync(path.join(here,'report.json')));
for(const [file,s] of files)fs.writeFileSync(file,s);
fs.writeFileSync(path.join(root,'scripts',filename),script);
const pkg=path.join(root,'package.json'),s=fs.readFileSync(pkg,'utf8'),cmd='node scripts/'+filename+' && ';
if(!JSON.parse(s).scripts.prebuild.includes(cmd))fs.writeFileSync(pkg,once(s,/("prebuild"\s*:\s*")/,'$1'+cmd,'prebuild gate'));
console.log('Economy Balance 1.2 installed: optional single life and coin 30-minute timer, existing full shop confirmation, legacy products and prices unchanged.');
