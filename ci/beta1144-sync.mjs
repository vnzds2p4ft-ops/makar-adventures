// BETA 11.4.4 — private multi-device comparison and durable account checkpoint.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/social.py','server/cloud_beta.py','server/save_history.py','server/cloud_wallet.py','public/account-session.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const file=root+'public/private-cloud-save.mjs',s=fs.readFileSync(file,'utf8');
const anchor='function payload(value){';
assert.equal(s.split(anchor).length,2,'Backup normalizer anchor');
fs.writeFileSync(file,s.replace(anchor,'export function normalizeBackupPayload(value){').replace('payload(raw.payload)','normalizeBackupPayload(raw.payload)').replace('payload(draft)','normalizeBackupPayload(draft)'));
for(const [a,b] of [['beta1144-sync.mjs.txt','public/multi-device-sync.mjs'],['beta1144-test.mjs.txt','scripts/multi-device-sync.test.mjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
execFileSync(process.execPath,['--test',root+'scripts/private-cloud-save.test.mjs',root+'scripts/multi-device-sync.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.4 private sync comparison and explicit reconciliation installed; live campaign unchanged.');
