// BETA 11.7.4 — private Magic Tournament scoring and immutable results.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1174-magic.py.txt','server/magic_tournament.py'],['beta1174-test.py.txt','server/test_magic_tournament.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Magic anchor: '+a);s=s.replace(a,b);}
edit('from treasure_hunt import initialize_treasure,treasure_state','from treasure_hunt import initialize_treasure,treasure_state\nfrom magic_tournament import initialize_tournament,magic_state');
edit('    initialize_treasure(service)','    initialize_treasure(service)\n    initialize_tournament(service)');
edit("                    elif path=='/events/premium/v1/treasure-hunt': result=treasure_state(service,token)","                    elif path=='/events/premium/v1/treasure-hunt': result=treasure_state(service,token)\n                    elif path=='/events/premium/v1/magic-tournament': result=magic_state(service,token)");
fs.writeFileSync(p,s);
console.log('BETA 11.7.4 private Magic Tournament installed.');
