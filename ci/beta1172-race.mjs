// BETA 11.7.2 — Royal Race private scoring, state and finish foundation.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1172-race.py.txt','server/royal_race.py'],['beta1172-test.py.txt','server/test_royal_race.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Royal Race anchor: '+a);s=s.replace(a,b);}
edit('from premium_event_system import initialize_event_system,event_state as premium_event_state,join_event as premium_event_join','from premium_event_system import initialize_event_system,event_state as premium_event_state,join_event as premium_event_join\nfrom royal_race import initialize_race,race_state');
edit('    initialize_event_system(service)','    initialize_event_system(service)\n    initialize_race(service)');
edit("                    elif path=='/events/premium/v1': result=premium_event_state(service,token)","                    elif path=='/events/premium/v1': result=premium_event_state(service,token)\n                    elif path=='/events/premium/v1/royal-race': result=race_state(service,token)");
fs.writeFileSync(p,s);
console.log('BETA 11.7.2 private Royal Race installed; no live score credit.');
