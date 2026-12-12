// Use one purchase rule in the actual existing isolated wallet and private shop tests.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/popups/RewardsPopup.ts','src/ui/PremiumHud.ts','server/cloud_beta.py','server/campaign_inventory.py','server/campaign_rewards.py','server/campaign_life.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1135-shop.py.txt','server/campaign_shop.py'],['beta1135-test.py.txt','server/test_campaign_shop.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const file=root+'server/cloud_wallet.py';let s=fs.readFileSync(file,'utf8');
const old=[
"            item=data['item'];currency,price,seconds=SHOP[item]",
"            if item=='refill' and s['lives']==MAX_LIVES:raise SocialError(409,'lives full')",
"            if s[currency]<price:raise SocialError(409,'insufficient funds')",
"            if seconds and max(now,s['unlimited'])+seconds>now+MAX_UNLIMITED:raise SocialError(409,'unlimited limit')",
"            s[currency]-=price",
"            if item=='refill':s['lives']=MAX_LIVES;s['next_life']=0",
"            else:s['unlimited']=max(now,s['unlimited'])+seconds"
].join('\n');
assert.equal(s.split(old).length,2,'Existing wallet purchase rule anchor');
s=s.replace(old,"            from campaign_shop import apply_life_purchase\n            apply_life_purchase(s,data['item'],now)");
fs.writeFileSync(file,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.5 actual isolated-wallet purchases use shared rules; private tool purchase contract with empty released catalog.');
