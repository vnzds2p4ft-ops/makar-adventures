// BETA 10.1.5 — separate server-verified pilot league. Never credits campaign ranks.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1015-league.py.txt','server/pilot_league.py'],['beta1015-test.py.txt','server/test_pilot_league.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'League patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const attempts='server/verified_attempts.py';
edit(attempts,'        # No rank_verified_clears insert: this reduced ruleset is NOT the campaign.',[
'        if status=="won":',
'            from pilot_league import record_win',
'            record_win(c,ident,player,now)',
'        # No rank_verified_clears insert: this reduced ruleset is NOT the campaign.'
].join('\n'));
// All existing callers, including standalone tests, initialize the new ledger.
edit(attempts,'def initialize_attempts(service):\n    with service.db() as c:', 'def initialize_attempts(service):\n    with service.db() as c:');
edit(attempts,"def public(row):","    from pilot_league import initialize_league\n    initialize_league(service)\n\ndef public(row):");
const cloud='server/cloud_beta.py';
edit(cloud,'from save_history import initialize_save_history, list_versions, get_version','from save_history import initialize_save_history, list_versions, get_version\nfrom pilot_league import league_standings');
edit(cloud,"                    elif path=='/progress/backup/history': result=list_versions(service,token)","                    elif path=='/progress/backup/history': result=list_versions(service,token)\n                    elif path in ('/rankings/pilot/global','/rankings/pilot/national','/rankings/pilot/weekly'): result=league_standings(service,token,path.rsplit('/',1)[1])");
const social='src/utils/socialAccount.ts';
edit(social,"mode:'verified-first-clears';participation:","mode:'verified-first-clears'|'verified-pilot-wins';participation:");
edit(social,"    line(d,'Очки — только подтверждённые сервером первые победы.','p');","    const subtitle=line(d,'Кампания · подтверждённые первые победы.','p');\n    const modes=document.createElement('div');d.append(modes);");
edit(social,"    let scope:RankScope='global',seq=0,busy=false;","    let scope:RankScope='global',seq=0,busy=false,pilot=false;\n    button(modes,'Кампания',()=>{if(busy)return;pilot=false;void refresh();});\n    button(modes,'Тестовая лига',()=>{if(busy)return;pilot=true;void refresh();});");
edit(social,"        const id=++seq;body.replaceChildren();\n        tabButtons","        const id=++seq;body.replaceChildren();\n        subtitle.textContent=pilot?'Тестовая лига · подтверждённые победы на упрощённом поле.':'Кампания · подтверждённые первые победы.';\n        tabButtons");
edit(social,"const data=await request<RankResponse>('/rankings/v1/'+scope);","const data=await request<RankResponse>((pilot?'/rankings/pilot/':'/rankings/v1/')+scope);");
edit(social,"if(data.mode!=='verified-first-clears'||data.scope!==scope","if(data.mode!==(pilot?'verified-pilot-wins':'verified-first-clears')||data.scope!==scope");
edit(social,"            if(!data.rows.length)line(body,'Пока нет подтверждённых результатов.');","            if(!data.rows.length)line(body,'Пока нет подтверждённых результатов.');\n            if(pilot)button(body,'Играть в тестовой лиге',()=>openPilotChallenge());\n            else line(body,'Подтверждение основной кампании ещё не подключено.');");
fs.appendFileSync(root+social,'\n'+fs.readFileSync(new URL('./beta1015-challenge-ui.ts.txt',import.meta.url),'utf8'));
console.log('BETA 10.1.5 server-owned pilot win ledger, real opt-in rankings and isolated technical challenge');
