// BETA 11.1.8 — private persisted shadow attempts, no public routes or reward credit.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['server/cloud_beta.py','server/cloud_wallet.py','server/verified_attempts.py','server/campaign_shadow.cjs','server/pilot_league.py','src/screens/GameScreen.ts','src/match3/Economy.ts','src/match3/Match3Actions.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1118-attempts.py.txt','server/campaign_shadow_attempts.py'],['beta1118-test.py.txt','server/test_campaign_shadow_attempts.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.1.8 private persisted campaign shadow attempts and integration fixtures installed.');
