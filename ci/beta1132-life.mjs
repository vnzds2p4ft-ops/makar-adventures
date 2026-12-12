// BETA 11.3.2 — private transaction primitive only, no pilot charges or public route.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/popups/RewardsPopup.ts','public/resource-view.mjs','server/cloud_wallet.py','server/cloud_beta.py','server/campaign_shadow_attempts.py','server/verified_attempts.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1132-life.py.txt','server/campaign_life.py'],['beta1132-test.py.txt','server/test_campaign_life.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.2 private transactional life admission installed; current gameplay, pilot and wallet routes unchanged.');
