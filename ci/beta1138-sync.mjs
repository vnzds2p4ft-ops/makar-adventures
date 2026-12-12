// BETA 11.3.8 — isolated cloud synchronization client and account-tagged wallet snapshots.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/popups/RewardsPopup.ts','server/cloud_beta.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1138-sync.mjs.txt','public/cloud-economy-sync.mjs'],['beta1138-test.mjs.txt','scripts/cloud-economy-sync.test.mjs'],['beta1138-test.py.txt','server/test_cloud_economy_sync.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const file=root+'server/cloud_wallet.py',s=fs.readFileSync(file,'utf8');
const anchor="return {'mode':'isolated-cloud-beta','server_time':now,";
assert.equal(s.split(anchor).length,2,'Wallet snapshot identity anchor');
fs.writeFileSync(file,s.replace(anchor,"return {'mode':'isolated-cloud-beta','account_id':player,'server_time':now,"));
execFileSync(process.execPath,['--test',root+'scripts/cloud-economy-sync.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.3.8 isolated account wallet recovery contract installed; no campaign switch or deployment.');
