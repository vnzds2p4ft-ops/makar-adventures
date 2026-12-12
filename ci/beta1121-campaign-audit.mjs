// Install a read-only campaign audit after the final existing archive overlays.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/match3/PaintingAdventure.ts','src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','public/campaign.html','public/campaign-regions.mjs','server/campaign_shadow.cjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
fs.copyFileSync(new URL('./beta1121-campaign-audit.cjs.txt',import.meta.url),root+'scripts/campaign1121-audit-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.1 real campaign inventory audit installed; existing levels and saves unchanged.');
