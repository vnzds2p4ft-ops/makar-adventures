// BETA 11.6.7 — authenticated team achievement progress.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1167-achievements.py.txt','server/team_achievements.py'],['beta1167-test.py.txt','server/test_team_achievements.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Team achievement anchor: '+a);s=s.replace(a,b);}
edit('from team_chat_history import page as team_chat_page,mark_read as team_chat_read','from team_chat_history import page as team_chat_page,mark_read as team_chat_read\nfrom team_achievements import achievements as team_achievements');
edit("                    elif path=='/teams/v1/state': result=team_state(service,token)","                    elif path=='/teams/v1/state': result=team_state(service,token)\n                    elif path=='/teams/v1/achievements': result=team_achievements(service,token)");
fs.writeFileSync(p,s);
console.log('BETA 11.6.7 read-only team achievement progress installed.');
