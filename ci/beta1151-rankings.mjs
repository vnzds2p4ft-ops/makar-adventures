// BETA 11.5.1 — private verified first-clear transaction contract and timestamp bound.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/cloud_beta.py','server/campaign_rewards.py','server/campaign_shadow_attempts.py','server/verified_attempts.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1151-ledger.py.txt','server/ranking_ledger.py'],['beta1151-test.py.txt','server/test_ranking_ledger.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/premium_rankings.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Ranking anchor');s=s.replace(a,b);}
edit("args=(start if scope=='weekly' else 0,country,country)","args=(start if scope=='weekly' else 0,now,country,country)");
edit('WHERE v.verified_at>=? AND (? IS NULL OR r.country=?)','WHERE v.verified_at>=? AND v.verified_at<=? AND (? IS NULL OR r.country=?)');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
fs.writeFileSync(p,s);
console.log('BETA 11.5.1 private first-clear ledger and trusted-time standings filter installed; no live ranking credit.');
