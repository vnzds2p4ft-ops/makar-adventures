// BETA 11.4.1 — private registered-account identity/profile, existing auth retained.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/social.py','server/cloud_wallet.py','server/campaign_rewards.py','server/premium_rankings.py','server/cloud_guard.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1141-account.py.txt','server/account_profile.py'],['beta1141-test.py.txt','server/test_account_profile.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Account patch anchor: '+a);s=s.replace(a,b);}
edit('from cloud_guard import validate_origin, validate_headers, strict_body','from cloud_guard import validate_origin, validate_headers, strict_body\nfrom account_profile import initialize_account_profile, profile as account_profile, update_profile as update_account_profile');
edit('    initialize_wallet(service)','    initialize_wallet(service)\n    initialize_account_profile(service)');
edit("                    elif path=='/me': result=service.me(token)","                    elif path=='/me': result=service.me(token)\n                    elif path=='/account/v1': result=account_profile(service,token)");
edit("                    elif path=='/session/logout': result={'logged_out':service.logout(token)}","                    elif path=='/session/logout': result={'logged_out':service.logout(token)}\n                    elif path=='/account/v1/profile': result=update_account_profile(service,token,data)");
fs.writeFileSync(p,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.1 registered-account identity and private revisioned profile routes installed in closed gateway.');
