// BETA 11.7.8 — private daily quests and common reward prototype.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1178-rewards.py.txt','server/event_rewards.py'],['beta1178-test.py.txt','server/test_event_rewards.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Event reward anchor: '+a);s=s.replace(a,b);}
edit('from secret_adventure import initialize_adventure,adventure_state','from secret_adventure import initialize_adventure,adventure_state\nfrom event_rewards import initialize_event_rewards,daily_state');
edit('    initialize_adventure(service)','    initialize_adventure(service)\n    initialize_event_rewards(service)');
edit("                    elif path=='/events/premium/v1/secret-adventure': result=adventure_state(service,token)","                    elif path=='/events/premium/v1/secret-adventure': result=adventure_state(service,token)\n                    elif path=='/events/premium/v1/daily': result=daily_state(service,token)");
fs.writeFileSync(p,s);
console.log('BETA 11.7.8 private daily quests and event reward prototype installed.');
