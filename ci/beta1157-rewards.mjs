// BETA 11.5.7 — private weekly reward prototype, never activated by live gameplay.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/cloud_beta.py','server/cloud_wallet.py','server/premium_rankings.py','server/ranking_ledger.py','server/weekly_rankings.py','server/team_rankings.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1157-rewards.py.txt','server/ranking_rewards.py'],['beta1157-test.py.txt','server/test_ranking_rewards.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.5.7 private weekly prize snapshot and receipt tests installed; no public claim or scheduling.');
