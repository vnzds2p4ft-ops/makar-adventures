// BETA 11.6.4 — team chat history, explicit read markers and durable spam limit.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1164-chat.py.txt','server/team_chat_history.py'],['beta1164-test.py.txt','server/test_team_chat_history.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Team chat anchor: '+a);fs.writeFileSync(p,s.replace(a,b));}
const teams='server/premium_teams.py';
edit(teams,'\ndef level(c,player):','\n    from team_chat_history import initialize_chat\n    initialize_chat(service)\n\ndef level(c,player):');
edit(teams,"                c.execute('INSERT INTO members VALUES(?,?)',(player,ident));return {'ok':True}","                c.execute('INSERT INTO members VALUES(?,?)',(player,ident))\n                from team_chat_history import reset_read\n                reset_read(c,player,ident);return {'ok':True}");
edit(teams,"            c.execute('INSERT INTO members VALUES(?,?)',(player,t['id']))","            c.execute('INSERT INTO members VALUES(?,?)',(player,t['id']))\n            from team_chat_history import reset_read\n            reset_read(c,player,t['id'])");
edit(teams,"            if last and now-last['last_sent']<3:raise SocialError(429,'slow down')","            if last and now-last['last_sent']<3:raise SocialError(429,'slow down')\n            from team_chat_history import rate_guard\n            rate_guard(c,player,now)");
const cloud='server/cloud_beta.py';
edit(cloud,'from team_discovery_search import discover as team_discover','from team_discovery_search import discover as team_discover\nfrom team_chat_history import page as team_chat_page,mark_read as team_chat_read');
edit(cloud,"                    elif path=='/teams/v1/discover': result=team_discover(service,token,data)","                    elif path=='/teams/v1/discover': result=team_discover(service,token,data)\n                    elif path=='/teams/chat/v1/page': result=team_chat_page(service,token,data)\n                    elif path=='/teams/chat/v1/read': result=team_chat_read(service,token,data)");
console.log('BETA 11.6.4 team chat history and read marker API installed.');
