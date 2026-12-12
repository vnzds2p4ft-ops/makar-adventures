// BETA 11.3.9: install lifecycle regressions without changing economy authority or gameplay.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/popups/RewardsPopup.ts','server/cloud_beta.py','server/cloud_wallet.py','server/campaign_life.py','server/campaign_rewards.py','server/campaign_inventory.py','server/campaign_shop.py','server/campaign_daily.py','public/cloud-economy-sync.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
fs.copyFileSync(new URL('./beta1139-test.py.txt',import.meta.url),root+'server/test_economy_lifecycle.py');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.9 integrated private economy lifecycle regressions installed; production gate remains closed.');
