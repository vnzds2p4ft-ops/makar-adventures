// BETA 11.6.6 — management of existing team invitations.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
const p=root+'server/premium_teams.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Team invitation anchor: '+a);s=s.replace(a,b);}
edit("'invite':set(),'redeem':{'code'}","'invite':set(),'invites_revoke_all':set(),'redeem':{'code'}");
edit("'invite':role in ('leader','deputy'),'open':role=='leader'","'invite':role in ('leader','deputy'),'invites_revoke_all':role=='leader','open':role=='leader'");
edit("            membership(c,player)\n            info['team']=","            membership(c,player)\n            if permissions(role(c,player,t))['invite']:\n                now=int(time.time())\n                active=c.execute('SELECT count(*) AS n,min(expires) AS next_expiry FROM invites WHERE team=? AND expires>?',(t['id'],now)).fetchone()\n                info['invitations']={'active':active['n'],'limit':10,'next_expiry':active['next_expiry'],'server_time':now}\n            info['team']=");
edit("        if cmd=='invite':\n            if not permissions(mine)['invite']:raise SocialError(403,'moderator required')","        if cmd=='invites_revoke_all':\n            if not permissions(mine)['invites_revoke_all']:raise SocialError(403,'leader required')\n            removed=c.execute('DELETE FROM invites WHERE team=?',(ident,)).rowcount\n            return {'ok':True,'revoked':removed}\n        if cmd=='invite':\n            if not permissions(mine)['invite']:raise SocialError(403,'moderator required')\n            now=int(time.time())\n            if c.execute('SELECT count(*) FROM members WHERE team=?',(ident,)).fetchone()[0]>=50:raise SocialError(409,'team full')\n            c.execute('DELETE FROM invites WHERE team=? AND expires<=?',(ident,now))\n            if c.execute('SELECT count(*) FROM invites WHERE team=?',(ident,)).fetchone()[0]>=10:raise SocialError(429,'active invitation limit')");
edit("int(time.time())+86400));return {'ok':True,'code':code}","now+86400));return {'ok':True,'code':code,'expires':now+86400}");
fs.writeFileSync(p,s);
fs.copyFileSync(new URL('./beta1166-test.py.txt',import.meta.url),root+'server/test_team_invitation_management.py');
console.log('BETA 11.6.6 invitation management and expiry metadata installed.');
