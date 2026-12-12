// BETA 10.3.3 — mobile geometry and sizing invariants. No change to gameplay or wallet.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/HomeScreen.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/PremiumShop.ts','src/ui/ReferenceHomeLayout.ts','src/utils/socialAccount.ts','src/match3/Economy.ts','src/match3/Campaign.ts','public/shared-dock.js','public/campaign-regions.mjs',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const style=fs.readFileSync(new URL('./beta1033-mobile.css.txt',import.meta.url),'utf8');
for(const selector of ['.premium-map-page','.premium-rating','.premium-team','.premium-shop','#makar-shared-dock'])assert.ok(style.includes(selector));
for(const p of ['index.html','public/campaign.html']){
 const file=root+p,s=fs.readFileSync(file,'utf8');
 const mark='<link rel="stylesheet" href="./premium-ui-harmony.css">';
 assert.equal(s.split(mark).length,2,p);
 fs.writeFileSync(file,s.replace(mark,mark+'<link rel="stylesheet" href="./premium-mobile.css">'));
}
fs.writeFileSync(root+'public/premium-mobile.css',style);
// Check arithmetic of the CSS constraints, not browser rendering.
let checks=0;
for(const w of [320,340,350,360,375,390,393,402,414,428,430,540,768,844])for(const h of [320,568,667,736,812,844,852,874,896,932,1024])for(const top of [0,20,47,59])for(const bottom of [0,20,34]){
 const landscape=w>h&&h<=500,dock=landscape?58:Math.max(58,Math.min(86,w*.161));
 const gutter=Math.max(10,Math.min(16,w*.027)),content=Math.min(540,w-2*gutter);
 const inner=Math.min(w,540),tab=(inner-2)/5;
 assert.ok(h-top-dock-bottom>0);checks++;
 assert.ok(tab>=44);checks++;
 assert.ok((content-4*3)/5>=44);checks++;
 assert.ok((content-3*3)/4>=44);checks++;
 assert.ok(content*.29>0&&content*.71-20>44);checks++;
 assert.ok(dock+bottom+24<h-top);checks++;
}
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unexpected source/art change '+frozen[i]);
console.log('BETA 10.3.3 '+checks+' mobile sizing arithmetic checks; no device rendering. Original Home layout, all approved assets, economy and navigation unchanged.');
