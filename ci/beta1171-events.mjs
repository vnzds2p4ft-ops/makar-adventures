// BETA 11.7.1 — isolated premium event schedule and enrollment foundation.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1171-events.py.txt','server/premium_event_system.py'],['beta1171-test.py.txt','server/test_premium_event_system.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Event foundation anchor: '+a);s=s.replace(a,b);}
edit('from online_events import initialize_events, state as event_state, action as event_action, history as event_history','from online_events import initialize_events, state as event_state, action as event_action, history as event_history\nfrom premium_event_system import initialize_event_system,event_state as premium_event_state,join_event as premium_event_join');
edit('    initialize_events(service)','    initialize_events(service)\n    initialize_event_system(service)');
edit("                    elif path=='/events/pilot/v1': result=event_state(service,token)","                    elif path=='/events/pilot/v1': result=event_state(service,token)\n                    elif path=='/events/premium/v1': result=premium_event_state(service,token)");
edit("                    elif path=='/events/pilot/v1/action': result=event_action(service,token,data)","                    elif path=='/events/pilot/v1/action': result=event_action(service,token,data)\n                    elif path=='/events/premium/v1/join': result=premium_event_join(service,token,data)");
fs.writeFileSync(p,s);
console.log('BETA 11.7.1 isolated event enrollment and UTC calendar installed.');
