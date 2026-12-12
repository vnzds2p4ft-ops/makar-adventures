// BETA 11.7.7 — private Secret Adventure route and key fragments.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1177-secret.py.txt','server/secret_adventure.py'],['beta1177-test.py.txt','server/test_secret_adventure.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Secret adventure anchor: '+a);s=s.replace(a,b);}
edit('from team_battle import initialize_battle,battle_state','from team_battle import initialize_battle,battle_state\nfrom secret_adventure import initialize_adventure,adventure_state');
edit('    initialize_battle(service)','    initialize_battle(service)\n    initialize_adventure(service)');
edit("                    elif path=='/events/premium/v1/team-battle': result=battle_state(service,token)","                    elif path=='/events/premium/v1/team-battle': result=battle_state(service,token)\n                    elif path=='/events/premium/v1/secret-adventure': result=adventure_state(service,token)");
fs.writeFileSync(p,s);
console.log('BETA 11.7.7 private Secret Adventure installed.');
