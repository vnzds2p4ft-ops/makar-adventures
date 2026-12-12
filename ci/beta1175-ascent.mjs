// BETA 11.7.5 — private Makar's Ascent route and checkpoints.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1175-ascent.py.txt','server/makars_ascent.py'],['beta1175-test.py.txt','server/test_makars_ascent.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Ascent anchor: '+a);s=s.replace(a,b);}
edit('from magic_tournament import initialize_tournament,magic_state','from magic_tournament import initialize_tournament,magic_state\nfrom makars_ascent import initialize_ascent,ascent_state');
edit('    initialize_tournament(service)','    initialize_tournament(service)\n    initialize_ascent(service)');
edit("                    elif path=='/events/premium/v1/magic-tournament': result=magic_state(service,token)","                    elif path=='/events/premium/v1/magic-tournament': result=magic_state(service,token)\n                    elif path=='/events/premium/v1/makars-ascent': result=ascent_state(service,token)");
fs.writeFileSync(p,s);
console.log('BETA 11.7.5 private ascent route installed.');
