// BETA 11.4.3 — protected private cloud backup client, no live save changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/social.py','server/cloud_beta.py','server/save_history.py','server/cloud_wallet.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1143-save.mjs.txt','public/private-cloud-save.mjs'],['beta1143-test.mjs.txt','scripts/private-cloud-save.test.mjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const file=root+'public/account-session.mjs';let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Backup transport anchor');s=s.replace(a,b);}
edit(' async function refreshProfile(){',` function backupTransport(){
  if(!session)throw new SessionError('not authenticated');
  const expected=epoch,account=session.account;
  return Object.freeze({account,
   latest:()=>activeRequest(expected,'/progress/backup'),
   history:()=>activeRequest(expected,'/progress/backup/history'),
   version:revision=>activeRequest(expected,'/progress/backup/version',{revision}),
   write:request=>activeRequest(expected,'/progress/backup',request)});
 }
 async function refreshProfile(){`);
edit('connect,refreshProfile,walletTransport,logout,clear,','connect,refreshProfile,walletTransport,backupTransport,logout,clear,');
fs.writeFileSync(file,s);
execFileSync(process.execPath,['--test',root+'scripts/private-cloud-save.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.3 private backup client with explicit revision and conflict review installed.');
