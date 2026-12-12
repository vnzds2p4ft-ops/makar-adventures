// BETA 11.5.3 — country validation and shared national standings.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/cloud_beta.py','server/campaign_rewards.py','server/ranking_ledger.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1153-national.py.txt','server/national_rankings.py'],['beta1153-test.py.txt','server/test_national_rankings.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/premium_rankings.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'National standings anchor');s=s.replace(a,b);}
edit("    if not re.fullmatch('[A-Z]{2}',country): raise SocialError(400,'country must be a two-letter code')","    from national_rankings import COUNTRIES\n    if country not in COUNTRIES: raise SocialError(400,'unsupported country code')");
edit("        if scope=='national' and not own:\n            return {'scope':scope,'participation':info,'rows':[],'own_rank':None,'ends_at':None,'mode':'verified-first-clears'}","        if scope=='national':\n            from national_rankings import national_rows\n            return {'scope':scope,'participation':info,'ends_at':None,'mode':'verified-first-clears',**national_rows(c,player,now,own['country'] if own else None)}");
fs.writeFileSync(p,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.5.3 self-declared national ranking and country-code validation installed.');
