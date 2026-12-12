// BETA 10.1.7 — isolated weekly event and tournament from the existing pilot win ledger.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1017-events.py.txt','server/online_events.py'],['beta1017-test.py.txt','server/test_online_events.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Online event patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const cloud='server/cloud_beta.py';
edit(cloud,'from life_exchange import initialize_life_exchange, state as life_state, action as life_action, history as life_history','from life_exchange import initialize_life_exchange, state as life_state, action as life_action, history as life_history\nfrom online_events import initialize_events, state as event_state, action as event_action, history as event_history');
edit(cloud,'    initialize_life_exchange(service)','    initialize_life_exchange(service)\n    initialize_events(service)');
edit(cloud,"                    elif path=='/teams/lives/v1/history': result=life_history(service,token)","                    elif path=='/teams/lives/v1/history': result=life_history(service,token)\n                    elif path=='/events/pilot/v1': result=event_state(service,token)\n                    elif path=='/events/pilot/v1/history': result=event_history(service,token)");
edit(cloud,"                    elif path=='/teams/lives/v1/action': result=life_action(service,token,data)","                    elif path=='/teams/lives/v1/action': result=life_action(service,token,data)\n                    elif path=='/events/pilot/v1/action': result=event_action(service,token,data)");
const social='src/utils/socialAccount.ts';
edit(social,"if(pilot)button(body,'Играть в тестовой лиге',()=>openPilotChallenge());","if(pilot){button(body,'Играть в тестовой лиге',()=>openPilotChallenge());button(body,'Онлайн-события',()=>openOnlineEvents());}");
fs.appendFileSync(root+social,'\n'+fs.readFileSync(new URL('./beta1017-events-ui.ts.txt',import.meta.url),'utf8'));
console.log('BETA 10.1.7 weekly pilot tournament and transactional personal event rewards installed');
