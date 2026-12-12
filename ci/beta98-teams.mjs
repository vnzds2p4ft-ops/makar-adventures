// BETA 9.8 — verified cloud teams; keep test credits and gameplay isolated.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/match3/Campaign.ts','src/match3/Economy.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Teams patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
for(const [from,to] of [['beta98-teams.py.txt','server/premium_teams.py'],['beta98-test.py.txt','server/test_premium_teams.py']])fs.copyFileSync(new URL('./'+from,import.meta.url),root+to);
const cloud='server/cloud_beta.py';
edit(cloud,'from premium_rankings import initialize, participation, standings','from premium_rankings import initialize, participation, standings\nfrom premium_teams import initialize_teams, state as team_state, action as team_action, chat as team_chat');
edit(cloud,'    initialize(service)','    initialize(service)\n    initialize_teams(service)');
edit(cloud,"                    elif path=='/progress/backup': result=service.private_backup(token)","                    elif path=='/progress/backup': result=service.private_backup(token)\n                    elif path=='/teams/v1/state': result=team_state(service,token)\n                    elif path=='/teams/v1/chat': result=team_chat(service,token)");
edit(cloud,"                    elif path=='/rankings/participation': result=participation(service,token,data)","                    elif path=='/rankings/participation': result=participation(service,token,data)\n                    elif path=='/teams/v1/action': result=team_action(service,token,data)");
fs.appendFileSync(root+'src/utils/socialAccount.ts','\n'+fs.readFileSync(new URL('./beta98-teams-ui.ts.txt',import.meta.url),'utf8'));
const home='src/screens/HomeScreen.ts';
edit(home,'import { openSocialAccount, socialAccountAvailable, openPremiumRankings }','import { openSocialAccount, socialAccountAvailable, openPremiumRankings, openPremiumTeams }');
edit(home,"else if(this.selected===1)openPremiumRankings(completedCount(),economy);","else if(this.selected===1)openPremiumRankings(completedCount(),economy);\n        else if(this.selected===3)openPremiumTeams(completedCount(),economy);");
edit(home,"this.subText.text=socialAccountAvailable()?'Открой тестовый аккаунт команды.':'Онлайн-команды ещё не подключены.';this.subButtonText.text=socialAccountAvailable()?'Открыть аккаунт':'Мой профиль';","this.subText.text='Команды до 50 игроков\\nДоступ с подтверждённого 20-го уровня';this.subButtonText.text='Открыть команды';");
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Frozen gameplay changed: '+frozen[i]);
console.log('BETA 9.8 cloud team management, roles, invitations, directory and moderated chat installed');
