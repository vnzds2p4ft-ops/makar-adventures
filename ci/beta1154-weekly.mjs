// BETA 11.5.4 — server-timed weekly rankings with shared ranking semantics.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/cloud_beta.py','server/ranking_ledger.py','server/campaign_rewards.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1154-weekly.py.txt','server/weekly_rankings.py'],['beta1154-test.py.txt','server/test_weekly_rankings.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/premium_rankings.py';let s=fs.readFileSync(p,'utf8');
const anchor="        country=own['country'] if scope=='national' else None";
assert.equal(s.split(anchor).length,2,'Weekly standings anchor');
// Weekly is the only remaining supported scope after global and national.
s=s.slice(0,s.indexOf(anchor))+"        from weekly_rankings import weekly_rows\n        return {'scope':scope,'participation':info,'mode':'verified-first-clears',**weekly_rows(c,player,now)}\n";
fs.writeFileSync(p,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.5.4 UTC weekly standings and authoritative countdown metadata installed.');
