// BETA 11.6.5 — close wallet requests atomically with team membership changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
const p=root+'server/premium_teams.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Life membership anchor: '+a);s=s.replace(a,b);}
edit("                c.execute('UPDATE life_requests SET closed=1 WHERE player=? AND team=?',(target,ident));","                from life_exchange import close_member_requests\n                close_member_requests(c,target,ident)\n                c.execute('UPDATE life_requests SET closed=1 WHERE player=? AND team=?',(target,ident));");
edit("            c.execute('UPDATE life_requests SET closed=1 WHERE player=? AND team=?',(player,ident))","            from life_exchange import close_member_requests\n            close_member_requests(c,player,ident)\n            c.execute('UPDATE life_requests SET closed=1 WHERE player=? AND team=?',(player,ident))");
fs.writeFileSync(p,s);
fs.copyFileSync(new URL('./beta1165-test.py.txt',import.meta.url),root+'server/test_team_life_lifecycle.py');
console.log('BETA 11.6.5 membership-aware life request closure and exchange metadata installed.');
