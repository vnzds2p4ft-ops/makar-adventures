// BETA 11.7.3 — shared private event evidence and treasure collection.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1173-evidence.py.txt','server/event_clear_evidence.py'],['beta1173-treasure.py.txt','server/treasure_hunt.py'],['beta1173-test.py.txt','server/test_treasure_hunt.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Treasure anchor: '+a);s=s.replace(a,b);}
edit('from royal_race import initialize_race,race_state','from royal_race import initialize_race,race_state\nfrom treasure_hunt import initialize_treasure,treasure_state');
edit('    initialize_race(service)','    initialize_race(service)\n    initialize_treasure(service)');
edit("                    elif path=='/events/premium/v1/royal-race': result=race_state(service,token)","                    elif path=='/events/premium/v1/royal-race': result=race_state(service,token)\n                    elif path=='/events/premium/v1/treasure-hunt': result=treasure_state(service,token)");
fs.writeFileSync(p,s);
console.log('BETA 11.7.3 private treasure collection and progress installed.');
