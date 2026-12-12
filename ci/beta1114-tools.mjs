// BETA 11.1.4 — internal inventory debit primitive; no public route.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['server/cloud_beta.py','server/cloud_wallet.py','server/verified_attempts.py','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/match3/Match3Board.ts','src/match3/Match3Process.ts','src/match3/Economy.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1114-tools.py.txt','server/campaign_tools.py'],['beta1114-test.py.txt','server/test_campaign_tools.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.1.4 internal transactional tool debit and tests installed; public routes and runtime unchanged.');
