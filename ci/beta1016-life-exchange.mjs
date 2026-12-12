// BETA 10.1.6 — transactional team life exchange on isolated cloud wallet.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1016-lives.py.txt','server/life_exchange.py'],['beta1016-test.py.txt','server/test_life_exchange.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Life exchange patch mismatch: '+a);s=s.replace(a,b);}
edit('from pilot_league import league_standings','from pilot_league import league_standings\nfrom life_exchange import initialize_life_exchange, state as life_state, action as life_action, history as life_history');
edit('    initialize_save_history(service)','    initialize_save_history(service)\n    initialize_life_exchange(service)');
edit("                    elif path=='/teams/v1/state': result=team_state(service,token)","                    elif path=='/teams/v1/state': result=team_state(service,token)\n                    elif path=='/teams/lives/v1': result=life_state(service,token)\n                    elif path=='/teams/lives/v1/history': result=life_history(service,token)");
edit("                    elif path=='/teams/v1/action': result=team_action(service,token,data)","                    elif path=='/teams/v1/action': result=team_action(service,token,data)\n                    elif path=='/teams/lives/v1/action': result=life_action(service,token,data)");
fs.writeFileSync(p,s);
console.log('BETA 10.1.6 isolated team life exchange installed');
