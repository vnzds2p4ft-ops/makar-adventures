// BETA 11.3.4 — private inventory grant/use contract, no public changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/ui/PremiumHud.ts','src/match3/Match3Actions.ts','src/screens/GameScreen.ts','src/popups/RewardsPopup.ts','server/cloud_wallet.py','server/cloud_beta.py','server/campaign_tools.py','server/campaign_life.py','server/campaign_rewards.py','server/campaign_shadow_attempts.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1134-inventory.py.txt','server/campaign_inventory.py'],['beta1134-test.py.txt','server/test_campaign_inventory.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.4 private atomic inventory grants and admitted-tool wrapper installed; no live inventory changes.');
