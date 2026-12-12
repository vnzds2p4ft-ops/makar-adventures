// BETA 10.1.4 — history on existing private save CAS, no privileged state changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1014-history.py.txt','server/save_history.py'],['beta1014-test.py.txt','server/test_save_history.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Save history patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const cloud='server/cloud_beta.py';
edit(cloud,'from cloud_wallet import initialize_wallet, snapshot as wallet_snapshot, operate as wallet_operate, history as wallet_history','from cloud_wallet import initialize_wallet, snapshot as wallet_snapshot, operate as wallet_operate, history as wallet_history\nfrom save_history import initialize_save_history, list_versions, get_version');
edit(cloud,'    initialize_wallet(service)','    initialize_wallet(service)\n    initialize_save_history(service)');
edit(cloud,"                    elif path=='/progress/backup': result=service.private_backup(token)","                    elif path=='/progress/backup': result=service.private_backup(token)\n                    elif path=='/progress/backup/history': result=list_versions(service,token)");
edit(cloud,"                    elif path=='/wallet/v1/action': result=wallet_operate(service,token,data)","                    elif path=='/wallet/v1/action': result=wallet_operate(service,token,data)\n                    elif path=='/progress/backup/version': result=get_version(service,token,data)");
const social='src/utils/socialAccount.ts';
edit(social,"        if (backup.payload) action(panel, 'Показать JSON копии'",fs.readFileSync(new URL('./beta1014-history-ui.ts.txt',import.meta.url),'utf8')+"        if (backup.payload) action(panel, 'Показать JSON копии'");
edit(social,"Сохранить данные этого устройства в текущем аккаунте? Предыдущая копия будет заменена.","Сохранить данные этого устройства в текущем аккаунте? Будет создана новая версия; в облачной бете предыдущие версии доступны в истории.");
console.log('BETA 10.1.4 private cloud save history, atomic archiving and explicit local restore');
