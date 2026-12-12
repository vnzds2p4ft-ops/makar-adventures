// BETA 11.3.6 — shared actual daily calculation and private quest.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/popups/RewardsPopup.ts','server/cloud_beta.py','server/campaign_rewards.py','server/campaign_shop.py','server/campaign_life.py','server/campaign_inventory.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1136-daily.py.txt','server/campaign_daily.py'],['beta1136-test.py.txt','server/test_campaign_daily.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const file=root+'server/cloud_wallet.py';let s=fs.readFileSync(file,'utf8');
const old=[
"            day=now//86400",
"            if day<=s['last_daily']:raise SocialError(409,'daily reward already claimed')",
"            s['streak']=s['streak']%7+1 if s['last_daily']==day-1 else 1",
"            s['last_daily']=day;s['coins']=min(CAP,s['coins']+DAILY[s['streak']-1])",
"            if s['streak']==7:s['crystals']=min(CAP,s['crystals']+3)"
].join('\n');
assert.equal(s.split(old).length,2,'Existing daily rule anchor');
s=s.replace(old,"            from campaign_daily import apply_daily\n            apply_daily(s,now)");
fs.writeFileSync(file,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.6 existing isolated daily claim uses shared calendar; private quest settlement installed; no public quest route.');
