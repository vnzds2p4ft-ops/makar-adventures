// BETA 11.2.9: exercise actual map modules together on a shared wallet fixture.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Campaign.ts','src/match3/CampaignExpansion.ts','src/match3/CampaignPreview.ts','src/match3/Economy.ts','src/match3/Match3Actions.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','server/cloud_beta.py','server/social.py','server/premium_rankings.py','public/campaign.html'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
fs.copyFileSync(new URL('./beta1129-integrated.cjs.txt',import.meta.url),root+'scripts/campaign1129-integrated-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.9 shared-wallet and real map-module interaction regression installed; active campaign remains 100.');
