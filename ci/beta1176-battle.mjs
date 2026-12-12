// BETA 11.7.6 — team battle score and departure lifecycle.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1176-battle.py.txt','server/team_battle.py'],['beta1176-test.py.txt','server/test_team_battle.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Battle anchor: '+a);fs.writeFileSync(p,s.replace(a,b));}
const teams='server/premium_teams.py';
edit(teams,"                close_member_requests(c,target,ident)","                close_member_requests(c,target,ident)\n                from premium_event_system import mark_battle_departure\n                mark_battle_departure(c,target,ident)");
edit(teams,"            close_member_requests(c,player,ident)","            close_member_requests(c,player,ident)\n            from premium_event_system import mark_battle_departure\n            mark_battle_departure(c,player,ident)");
const cloud='server/cloud_beta.py';
edit(cloud,'from makars_ascent import initialize_ascent,ascent_state','from makars_ascent import initialize_ascent,ascent_state\nfrom team_battle import initialize_battle,battle_state');
edit(cloud,'    initialize_ascent(service)','    initialize_ascent(service)\n    initialize_battle(service)');
edit(cloud,"                    elif path=='/events/premium/v1/makars-ascent': result=ascent_state(service,token)","                    elif path=='/events/premium/v1/makars-ascent': result=ascent_state(service,token)\n                    elif path=='/events/premium/v1/team-battle': result=battle_state(service,token)");
console.log('BETA 11.7.6 private Team Battle installed.');
