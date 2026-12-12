// BETA 10.3.2 — scope visual adjustments to main menu CSS only.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/HomeScreen.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/PremiumShop.ts','src/utils/socialAccount.ts','src/match3/Economy.ts','src/match3/Campaign.ts','public/shared-dock.js','public/campaign-regions.mjs',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const style=fs.readFileSync(new URL('./beta1032-harmony.css.txt',import.meta.url),'utf8');
for(const scope of ['.premium-map-page','.premium-rating','.premium-team','.premium-shop','#makar-shared-dock'])assert.ok(style.includes(scope),'Missing visual scope '+scope);
for(const p of ['index.html','public/campaign.html']){
 const file=root+p,s=fs.readFileSync(file,'utf8');
 assert.equal(s.split('</head>').length,2,p);
 fs.writeFileSync(file,s.replace('</head>','<link rel="stylesheet" href="./premium-ui-harmony.css"></head>'));
}
fs.writeFileSync(root+'public/premium-ui-harmony.css',style);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unexpected source/art change '+frozen[i]);
console.log('BETA 10.3.2 common menu visual styles applied; original game, data, navigation and approved reference hashes preserved.');
