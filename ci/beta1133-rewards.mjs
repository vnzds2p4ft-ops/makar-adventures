import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/popups/RewardsPopup.ts','server/cloud_wallet.py','server/cloud_beta.py','server/campaign_shadow_attempts.py','server/verified_attempts.py','server/campaign_life.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1133-rewards.py.txt','server/campaign_rewards.py'],['beta1133-test.py.txt','server/test_campaign_rewards.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.3 internal reward formula, sequential first-clear ledger and atomic settlement installed; public credit disabled.');
