// BETA 11.5.2 — world leaderboard shared ranks and independent own placement.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/cloud_beta.py','server/campaign_rewards.py','server/ranking_ledger.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1152-global.py.txt','server/global_rankings.py'],['beta1152-test.py.txt','server/test_global_rankings.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/premium_rankings.py';let s=fs.readFileSync(p,'utf8');
const anchor='        info=dict(own) if own else None';
assert.equal(s.split(anchor).length,2,'Global standings anchor');
s=s.replace(anchor,anchor+"\n        if scope=='global':\n            from global_rankings import global_rows\n            return {'scope':scope,'participation':info,'ends_at':None,'mode':'verified-first-clears',**global_rows(c,player,now)}");
fs.writeFileSync(p,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.5.2 global standings shared ranks, top 100 and independent own placement installed.');
