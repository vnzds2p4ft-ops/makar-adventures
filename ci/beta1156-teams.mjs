// BETA 11.5.6 — read-only verified team rankings.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/utils/socialAccount.ts','server/premium_teams.py','server/ranking_ledger.py','server/campaign_rewards.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1156-teams.py.txt','server/team_rankings.py'],['beta1156-test.py.txt','server/test_team_rankings.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Team ranking gateway anchor: '+a);s=s.replace(a,b);}
edit('from friend_rankings import initialize_friends, friend_standings','from friend_rankings import initialize_friends, friend_standings\nfrom team_rankings import team_standings');
edit("                    elif path=='/rankings/v1/friends': result=friend_standings(service,token)","                    elif path=='/rankings/v1/friends': result=friend_standings(service,token)\n                    elif path=='/rankings/v1/teams': result=team_standings(service,token)");
fs.writeFileSync(p,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.5.6 verified current-member team ranking installed.');
