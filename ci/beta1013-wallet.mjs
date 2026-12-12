// BETA 10.1.3: closed-beta wallet with atomic receipts. No local save migration.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1013-wallet.py.txt','server/cloud_wallet.py'],['beta1013-test.py.txt','server/test_cloud_wallet.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Wallet patch mismatch: '+a);s=s.replace(a,b);}
edit('from verified_attempts import initialize_attempts, create_attempt, read_attempt, move, abandon','from verified_attempts import initialize_attempts, create_attempt, read_attempt, move, abandon\nfrom cloud_wallet import initialize_wallet, snapshot as wallet_snapshot, operate as wallet_operate, history as wallet_history');
edit('    initialize_attempts(service)','    initialize_attempts(service)\n    initialize_wallet(service)');
edit("                    elif path=='/capabilities': result={'campaign_verification':False,'match3_pilot':True,'persistent_wallet':False,'app_store_release':False}","                    elif path=='/capabilities': result={'campaign_verification':False,'match3_pilot':True,'persistent_wallet':True,'wallet_campaign_connected':False,'app_store_release':False}\n                    elif path=='/wallet/v1': result=wallet_snapshot(service,token)\n                    elif path=='/wallet/v1/history': result=wallet_history(service,token)");
edit("                    elif path=='/attempts/pilot/abandon': result=abandon(service,token,data)","                    elif path=='/attempts/pilot/abandon': result=abandon(service,token,data)\n                    elif path=='/wallet/v1/action': result=wallet_operate(service,token,data)");
fs.writeFileSync(p,s);
console.log('BETA 10.1.3 isolated server wallet, daily claim, existing shop and atomic receipt API installed');
