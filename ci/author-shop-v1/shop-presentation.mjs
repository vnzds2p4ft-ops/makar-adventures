import assert from 'node:assert/strict';
// All artwork URLs are existing static files. No wallet or service code is touched.
const shopBase='premium-shop/author-v1/ui/',homeBase='atlantis-j-review/assets/Author_UI_2_1/';
export const SHOP_ART=Object.freeze({
 hero:shopBase+'title-plaque.webp',
 chest:shopBase+'standard-chest.webp',
 'featured-chest':shopBase+'featured-chest.webp',
 super:shopBase+'super-chest.webp',
 epic:shopBase+'epic-chest.webp',
 legendary:shopBase+'legendary-chest.webp',
 gift:shopBase+'gift.webp',
 'coin-stack':shopBase+'coin-stack.webp',
 'crystal-cluster':shopBase+'crystal-cluster.webp',
 'category-chest':shopBase+'category-chest.webp',
 'chest-icon':shopBase+'category-chest.webp',
 coin:homeBase+'J1_A10_coin_M.webp',
 gem:homeBase+'J1_A12_purple_diamond.webp',
 heart:homeBase+'J1_A11_heart_empty.webp',
 star:homeBase+'B05_progress_gold_star.webp',
});
export function patchShopPresentation(code){
 const marker='Author Shop 1.0 artwork';
 if(code.includes(marker))return code;
 assert.ok(code.includes('openPremiumShop')&&code.includes('shop-featured')&&code.includes('shop-resource-icon'),'existing PremiumShop source');
 const before=code;
 function edit(pattern,to,label){
   const matches=[...code.matchAll(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'))];
   assert.equal(matches.length,1,'Shop presentation anchor: '+label+' ('+matches.length+')');
   code=code.replace(pattern,to);
 }
 edit(/export\s+function\s+openPremiumShop\s*\(\s*\)\s*\{/,
   '// '+marker+' — presentation only.\nconst shopAuthorArt: Record<string,string> = '+JSON.stringify(SHOP_ART)+';\nexport function openPremiumShop(){','asset mapping');
 edit(/new\s+URL\(\s*['"]premium-shop\/['"]\s*\+\s*([A-Za-z_$][\w$]*)\s*\+\s*['"]\.webp['"]\s*,\s*document\.baseURI\s*\)\.href/,
   (_,name)=>'new URL(shopAuthorArt['+name+'] ?? (\'premium-shop/\'+'+name+'+\'.webp\'),document.baseURI).href','image lookup');
 const tabs=[
  [/\[\s*['"]offers['"]\s*,\s*['"]Акции['"]\s*,\s*['"](?:chest|chest-icon)['"]\s*\]/,"['offers','Акции','gift']"],
  [/\[\s*['"]coins['"]\s*,\s*['"]Монеты['"]\s*,\s*['"]coin['"]\s*\]/,"['coins','Монеты','coin-stack']"],
  [/\[\s*['"]crystals['"]\s*,\s*['"]Кристаллы['"]\s*,\s*['"]gem['"]\s*\]/,"['crystals','Кристаллы','crystal-cluster']"],
  [/\[\s*['"]chests['"]\s*,\s*['"]Сундуки['"]\s*,\s*['"](?:chest|chest-icon)['"]\s*\]/,"['chests','Сундуки','category-chest']"],
 ];
 for(const [a,b] of tabs)edit(a,b,'category decoration');
 edit(/picture\(\s*featured\s*,\s*['"]chest['"]\s*\)/,"picture(featured,'featured-chest')",'featured image');
 edit(/card\(\s*['"]Ежедневный подарок['"]\s*,\s*['"]chest['"]\s*\)/,"card('Ежедневный подарок','gift')",'daily gift art');
 edit(/card\(\s*['"]Ежедневное задание['"]\s*,\s*['"]coin['"]\s*\)/,"card('Ежедневное задание','coin-stack')",'daily quest art');
 edit(/card\(\s*['"]Покупки пока недоступны['"]\s*,\s*tab\s*===\s*['"]coins['"]\s*\?\s*['"]coin['"]\s*:\s*['"]gem['"]\s*\)/,
  "card('Покупки пока недоступны',tab==='coins'?'coin-stack':'crystal-cluster')",'currency art');
 // Display only: the approved life counter is one number or infinity (no /5).
 edit(/\bs\.lives\s*\+\s*['"]\/5['"]/, 's.lives','single-number life display');
 // Verify functional portions remain byte-for-byte identical except the explicitly listed art and display changes.
 const functionBody=(s,from,to)=>{const i=s.indexOf('function '+from+'('),j=s.indexOf('function '+to+'(',i+1);assert.ok(i>=0&&j>i);return s.slice(i,j)};
 for(const [a,b] of [['key','perform'],['perform','lives'],['lives','daily'],['chests','offers'],['render','cleanup']])assert.equal(functionBody(code,a,b),functionBody(before,a,b),'shop logic modified: '+a);
 assert.ok(code.includes('economy.buy(id)')&&code.includes('confirm.consume(id,now)')&&code.includes('economy.claimDaily()')&&code.includes('economy.claimQuest()')&&code.includes('economy.claimMilestone(id)'));
 return code;
}
