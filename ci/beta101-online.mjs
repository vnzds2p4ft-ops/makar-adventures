// BETA 10.1.1 — isolated server-owned match verification pilot, no campaign mutations.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta101-attempts.py.txt','server/verified_attempts.py'],['beta101-tests.py.txt','server/test_verified_attempts.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Online infrastructure patch mismatch: '+a);s=s.replace(a,b);}
edit('from premium_teams import initialize_teams, state as team_state, action as team_action, chat as team_chat','from premium_teams import initialize_teams, state as team_state, action as team_action, chat as team_chat\nfrom verified_attempts import initialize_attempts, create_attempt, read_attempt, move, abandon');
edit('    initialize_teams(service)','    initialize_teams(service)\n    initialize_attempts(service)');
edit("                    elif path=='/me': result=service.me(token)","                    elif path=='/me': result=service.me(token)\n                    elif path=='/capabilities': result={'campaign_verification':False,'match3_pilot':True,'persistent_wallet':False,'app_store_release':False}\n                    elif path.startswith('/attempts/pilot/'): result=read_attempt(service,token,path.rsplit('/',1)[1])");
edit("                    elif path=='/teams/v1/action': result=team_action(service,token,data)","                    elif path=='/teams/v1/action': result=team_action(service,token,data)\n                    elif path=='/attempts/pilot/start': result=create_attempt(service,token,data)\n                    elif path=='/attempts/pilot/move': result=move(service,token,data)\n                    elif path=='/attempts/pilot/abandon': result=abandon(service,token,data)");
fs.writeFileSync(p,s);
console.log('BETA 10.1.1 server-owned pilot attempt and capabilities API installed; no campaign credit');
