// BETA 11.6.3 — explicit management policy, target eligibility and state consistency.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
const p=root+'server/premium_teams.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Team management anchor: '+a);s=s.replace(a,b);}
edit("def state(service,token):","def permissions(role):\n    return {'invite':role in ('leader','deputy'),'open':role=='leader','deputy':role=='leader','transfer':role=='leader','kick':role in ('leader','deputy'),'moderate_chat':role in ('leader','deputy')}\n\ndef state(service,token):");
edit("            info['team']={'id':t['id'],'name':t['name'],'role':role(c,player,t),","            membership(c,player)\n            info['team']={'id':t['id'],'name':t['name'],'role':role(c,player,t),'permissions':permissions(role(c,player,t)),");
edit("            if mine!='leader' and not(cmd=='kick' and mine=='deputy' and role(c,target,t)=='member'):raise SocialError(403,'permission denied')","            if mine!='leader' and not(cmd=='kick' and mine=='deputy' and role(c,target,t)=='member'):raise SocialError(403,'permission denied')\n            if (cmd=='transfer' or (cmd=='deputy' and data['enabled'] is True)) and level(c,target)<20:raise SocialError(409,'target not eligible')");
edit("            if mine not in ('leader','deputy'):raise SocialError(403,'moderator required')","            if not permissions(mine)['invite']:raise SocialError(403,'moderator required')");
edit("            if mine!='leader' or type(data['open']) is not bool:raise SocialError(403,'leader required')","            if not permissions(mine)['open'] or type(data['open']) is not bool:raise SocialError(403,'leader required')");
fs.writeFileSync(p,s);
fs.copyFileSync(new URL('./beta1163-test.py.txt',import.meta.url),root+'server/test_team_management.py');
