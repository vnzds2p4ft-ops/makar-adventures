// BETA 11.4.2 — memory-only session client for the existing private gateway.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/social.py','server/cloud_beta.py','server/cloud_guard.py','server/cloud_wallet.py','public/cloud-economy-sync.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1142-session.mjs.txt','public/account-session.mjs'],['beta1142-test.mjs.txt','scripts/account-session.test.mjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
execFileSync(process.execPath,['--test',root+'scripts/account-session.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.2 private session transport and stale-response protection installed; existing authentication unchanged.');
