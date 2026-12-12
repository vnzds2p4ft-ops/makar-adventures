// BETA 11.5.5 — read-only private friends ranking projection.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1155-friends.py.txt','server/friend_rankings.py'],['beta1155-test.py.txt','server/test_friend_rankings.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Friends gateway anchor');s=s.replace(a,b);}
edit('from premium_rankings import initialize, participation, standings','from premium_rankings import initialize, participation, standings\nfrom friend_rankings import initialize_friends, friend_standings');
edit('    initialize(service)\n    dist = Path(dist).resolve()','    initialize(service)\n    initialize_friends(service)\n    dist = Path(dist).resolve()');
edit("                    elif path in ('/rankings/v1/global','/rankings/v1/national','/rankings/v1/weekly'): result=standings(service,token,path.rsplit('/',1)[1])","                    elif path in ('/rankings/v1/global','/rankings/v1/national','/rankings/v1/weekly'): result=standings(service,token,path.rsplit('/',1)[1])\n                    elif path=='/rankings/v1/friends': result=friend_standings(service,token)");
fs.writeFileSync(p,s);
