// BETA 11.4.9 — exercise real client modules against private HTTP gateway in server suite.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/cloud_beta.py','server/cloud_wallet.py','server/account_profile.py','public/account-session.mjs','public/private-cloud-save.mjs','public/multi-device-sync.mjs','public/progress-recovery.mjs','public/account-management.mjs','public/offline-sync.mjs','public/local-privacy.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1149-lifecycle.mjs.txt','scripts/account-cloud-lifecycle.mjs'],['beta1149-test.py.txt','server/test_account_cloud_lifecycle.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.9 real HTTP client/server account lifecycle regression installed.');
