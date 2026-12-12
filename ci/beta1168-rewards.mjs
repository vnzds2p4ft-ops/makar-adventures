// BETA 11.6.8 — private team chest snapshot and idempotent claims.
import fs from 'node:fs';
const root='puzzling-potions/';
for(const [a,b] of [['beta1168-rewards.py.txt','server/team_rewards.py'],['beta1168-test.py.txt','server/test_team_rewards.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
console.log('BETA 11.6.8 private team chest prototype installed; no public claims or scheduling.');
