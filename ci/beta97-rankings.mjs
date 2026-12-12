// BETA 9.7 — premium ranking UI and private beta read-only verified leaderboard.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/match3/Campaign.ts','src/match3/Economy.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Rankings patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
for(const [from,to] of [['beta97-rankings.py.txt','server/premium_rankings.py'],['beta97-test.py.txt','server/test_premium_rankings.py']])fs.copyFileSync(new URL('./'+from,import.meta.url),root+to);
const cloud='server/cloud_beta.py';
edit(cloud,'from social import Social, SocialError','from social import Social, SocialError\nfrom premium_rankings import initialize, participation, standings');
edit(cloud,'    dist = Path(dist).resolve()','    initialize(service)\n    dist = Path(dist).resolve()');
edit(cloud,"                    elif path=='/progress/backup': result=service.private_backup(token)","                    elif path=='/progress/backup': result=service.private_backup(token)\n                    elif path in ('/rankings/v1/global','/rankings/v1/national','/rankings/v1/weekly'): result=standings(service,token,path.rsplit('/',1)[1])");
edit(cloud,"                    elif path=='/session/logout': result={'logged_out':service.logout(token)}","                    elif path=='/session/logout': result={'logged_out':service.logout(token)}\n                    elif path=='/rankings/participation': result=participation(service,token,data)");
fs.appendFileSync(root+'src/utils/socialAccount.ts','\n'+fs.readFileSync(new URL('./beta97-rankings-ui.ts.txt',import.meta.url),'utf8'));
const home='src/screens/HomeScreen.ts';
edit(home,'import { openSocialAccount, socialAccountAvailable }','import { openSocialAccount, socialAccountAvailable, openPremiumRankings }');
edit(home,"else if(this.selected===4)void navigation.presentPopup(ShopPopup);","else if(this.selected===4)void navigation.presentPopup(ShopPopup);\n        else if(this.selected===1)openPremiumRankings(completedCount(),economy);");
edit(home,"this.subText.text=socialAccountAvailable()?'Рейтинг доступен в тестовом аккаунте.':'Онлайн-рейтинг ещё не подключён.\\nЛичный прогресс доступен в профиле.';this.subButtonText.text=socialAccountAvailable()?'Открыть аккаунт':'Мой профиль';","this.subText.text='Мир · Страна · Неделя\\nТолько подтверждённые результаты';this.subButtonText.text='Открыть рейтинг';");
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Frozen gameplay changed: '+frozen[i]);
console.log('BETA 9.7 premium rankings with opt-in public alias and isolated verified-score ledger installed');
