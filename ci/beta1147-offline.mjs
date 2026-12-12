// BETA 11.4.7 — offline private-save coordination, no live gameplay changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/cloud_beta.py','server/cloud_wallet.py','public/account-session.mjs','public/private-cloud-save.mjs','public/multi-device-sync.mjs','public/progress-recovery.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1147-offline.mjs.txt','public/offline-sync.mjs'],['beta1147-test.mjs.txt','scripts/offline-sync.test.mjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
execFileSync(process.execPath,['--test',root+'scripts/offline-sync.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.7 offline private-save coordination installed; no automatic replay or deployment.');
