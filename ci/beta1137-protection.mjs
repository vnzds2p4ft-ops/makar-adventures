// Shared receipt recovery for actual wallet and private mutations. No public route change.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/popups/RewardsPopup.ts','server/cloud_beta.py','server/campaign_shadow_attempts.py','server/verified_attempts.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1137-receipts.py.txt','server/economy_receipts.py'],['beta1137-test.py.txt','server/test_economy_protection.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
function replace(file,a,b){
 const p=root+'server/'+file,s=fs.readFileSync(p,'utf8');
 assert.equal(s.split(a).length,2,file+' receipt anchor');
 fs.writeFileSync(p,s.replace(a,b));
}
replace('cloud_wallet.py',[
"        old=c.execute('SELECT request,receipt FROM cloud_wallet_receipts_v1 WHERE player=? AND operation=?',(player,op)).fetchone()",
"        if old:",
"            if old['request']!=canonical:raise SocialError(409,'operation conflict')",
"            return {'receipt':json.loads(old['receipt']),'wallet':public(c,player,read(c,player,now),now),'replayed':True}"
].join('\n'),[
"        from economy_receipts import find_receipt",
"        old=find_receipt(c,player,op,canonical)",
"        if old is not None:",
"            return {'receipt':old,'wallet':public(c,player,read(c,player,now),now),'replayed':True}"
].join('\n'));
for(const [file,id,request,error,v] of [
 ['campaign_life.py','ident','request','life admission conflict','old'],
 ['campaign_rewards.py','operation','canonical','settlement conflict','old'],
 ['campaign_inventory.py','op','request','inventory grant conflict','old'],
 ['campaign_shop.py','operation','request','operation conflict','old'],
 ['campaign_daily.py','op','request','quest conflict','old'],
 ['campaign_tools.py','ident','request','tool action conflict','prior']
]){
 replace(file,[
 "        "+v+"=c.execute('SELECT request,receipt FROM cloud_wallet_receipts_v1 WHERE player=? AND operation=?',(player,"+id+")).fetchone()",
 "        if "+v+":",
 "            if "+v+"['request']!="+request+":raise SocialError(409,'"+error+"')",
 "            result={'receipt':json.loads("+v+"['receipt']),'replayed':True}"
 ].join('\n'),[
 "        from economy_receipts import find_receipt",
 "        "+v+"=find_receipt(c,player,"+id+","+request+",'"+error+"')",
 "        if "+v+" is not None:",
 "            result={'receipt':"+v+",'replayed':True}"
 ].join('\n'));
}
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.7 shared receipt recovery installed in seven economy paths; identifiers and public routes unchanged.');
