// BETA 11.4.8 — scoped private data export and conservative device metadata cleanup.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/social.py','server/cloud_wallet.py','server/save_history.py','server/account_profile.py','public/progress-recovery.mjs','public/offline-sync.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1148-data.py.txt','server/private_data.py'],['beta1148-test.py.txt','server/test_private_data.py'],['beta1148-privacy.mjs.txt','public/local-privacy.mjs'],['beta1148-test.mjs.txt','scripts/local-privacy.test.mjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Privacy anchor');s=s.replace(a,b);}
edit('from account_profile import initialize_account_profile, profile as account_profile, update_profile as update_account_profile','from account_profile import initialize_account_profile, profile as account_profile, update_profile as update_account_profile\nfrom private_data import export_private_data');
edit("                    elif path=='/account/v1': result=account_profile(service,token)","                    elif path=='/account/v1': result=account_profile(service,token)\n                    elif path=='/account/v1/export': result=export_private_data(service,token)");
fs.writeFileSync(p,s);
execFileSync(process.execPath,['--test',root+'scripts/local-privacy.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.8 scoped private export and guarded local checkpoint cleanup installed.');
