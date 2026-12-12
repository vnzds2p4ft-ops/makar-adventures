// Install candidate catalog only; preserve current 100-level release and save rules.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/match3/AdventureWorlds.ts','src/match3/Economy.ts','src/match3/PaintingAdventure.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','public/campaign.html','public/campaign-regions.mjs','server/campaign_shadow.cjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
fs.copyFileSync(new URL('./beta1122-expansion.ts.txt',import.meta.url),root+'src/match3/CampaignExpansion.ts');
fs.copyFileSync(new URL('./beta1122-regression.cjs.txt',import.meta.url),root+'scripts/campaign1122-expansion-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.2 80 candidate level definitions installed; live catalog remains 100.');
