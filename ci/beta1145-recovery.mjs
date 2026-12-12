// BETA 11.4.5 — private recovery journal and explicit rollback adapter.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/social.py','server/cloud_beta.py','server/save_history.py','server/cloud_wallet.py','public/account-session.mjs','public/private-cloud-save.mjs','public/multi-device-sync.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1145-recovery.mjs.txt','public/progress-recovery.mjs'],['beta1145-test.mjs.txt','scripts/progress-recovery.test.mjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
execFileSync(process.execPath,['--test',root+'scripts/progress-recovery.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.5 private restore journal and explicit rollback contract installed; live game unchanged.');
