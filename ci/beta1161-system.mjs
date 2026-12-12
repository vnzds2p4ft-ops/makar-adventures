// BETA 11.6.1 — harden the existing private verified team admission rules.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','src/match3/Economy.ts','server/cloud_beta.py','server/ranking_ledger.py','server/team_rankings.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const p=root+'server/premium_teams.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Team system anchor: '+a);s=s.replace(a,b);}
edit("    rows=c.execute('SELECT level FROM rank_verified_clears WHERE player=? ORDER BY level',(player,)).fetchall()","    rows=c.execute('SELECT level FROM rank_verified_clears WHERE player=? AND verified_at>=0 AND verified_at<=? ORDER BY level',(player,int(time.time()))).fetchall()");
edit("    if not t: raise SocialError(403,'team membership required')","    if not t: raise SocialError(403,'team membership required')\n    if not c.execute('SELECT 1 FROM members m JOIN credentials a ON a.player=m.player WHERE m.player=? AND m.team=?',(t['owner'],t['id'])).fetchone(): raise SocialError(409,'team membership unavailable')");
edit("            if not t:raise SocialError(404,'team unavailable')","            if not t:raise SocialError(404,'team unavailable')\n            owner=c.execute('SELECT owner FROM teams WHERE id=?',(t['id'],)).fetchone()['owner']\n            if level(c,owner)<20 or not c.execute('SELECT 1 FROM members WHERE player=? AND team=?',(owner,t['id'])).fetchone():raise SocialError(404,'team unavailable')");
edit("JOIN team_discovery d ON d.team=t.id AND d.open=1 JOIN members m ON m.team=t.id GROUP BY t.id,t.name HAVING count(m.player)<50 ORDER BY t.name,t.id LIMIT 100","JOIN team_discovery d ON d.team=t.id AND d.open=1 JOIN members leader ON leader.team=t.id AND leader.player=t.owner JOIN members m ON m.team=t.id WHERE (SELECT count(*) FROM rank_verified_clears v WHERE v.player=t.owner AND v.level<=19 AND v.verified_at>=0 AND v.verified_at<=?)=19 GROUP BY t.id,t.name HAVING count(m.player)<50 ORDER BY t.name,t.id LIMIT 100");
edit('LIMIT 100""")]','LIMIT 100""",(int(time.time()),))]');
fs.writeFileSync(p,s);
fs.copyFileSync(new URL('./beta1161-test.py.txt',import.meta.url),root+'server/test_team_system.py');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.6.1 team admission and owner membership consistency installed.');
