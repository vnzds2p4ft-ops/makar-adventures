// BETA 11.6.2 — server-side authenticated team discovery.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1162-discovery.py.txt','server/team_discovery_search.py'],['beta1162-test.py.txt','server/test_team_discovery_search.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Team discovery anchor: '+a);s=s.replace(a,b);}
edit('from premium_teams import initialize_teams, state as team_state, action as team_action, chat as team_chat','from premium_teams import initialize_teams, state as team_state, action as team_action, chat as team_chat\nfrom team_discovery_search import discover as team_discover');
edit("                    elif path=='/teams/v1/action': result=team_action(service,token,data)","                    elif path=='/teams/v1/action': result=team_action(service,token,data)\n                    elif path=='/teams/v1/discover': result=team_discover(service,token,data)");
fs.writeFileSync(p,s);
console.log('BETA 11.6.2 authenticated team discovery search installed.');
