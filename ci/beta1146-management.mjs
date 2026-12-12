// BETA 11.4.6 — private account profile management through the protected session.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/social.py','server/cloud_beta.py','server/account_profile.py','server/cloud_wallet.py','server/save_history.py','public/private-cloud-save.mjs','public/progress-recovery.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1146-management.mjs.txt','public/account-management.mjs'],['beta1146-test.mjs.txt','scripts/account-management.test.mjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const file=root+'public/account-session.mjs';let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Profile transport anchor');s=s.replace(a,b);}
edit(' async function refreshProfile(){',` function profileTransport(){
  if(!session)throw new SessionError('not authenticated');
  const expected=epoch,account=session.account;
  return Object.freeze({account,
   read:()=>activeRequest(expected,'/account/v1'),
   update:request=>activeRequest(expected,'/account/v1/profile',request)});
 }
 async function refreshProfile(){`);
edit('connect,refreshProfile,walletTransport,backupTransport,logout,clear,','connect,refreshProfile,walletTransport,backupTransport,profileTransport,logout,clear,');
fs.writeFileSync(file,s);
execFileSync(process.execPath,['--test',root+'scripts/account-management.test.mjs',root+'scripts/account-session.test.mjs'],{stdio:'inherit'});
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.4.6 explicit private profile management installed; existing game and server authorization unchanged.');
