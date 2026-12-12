// BETA 11.7.9 — private event orchestration and HTTP integration tests.
import fs from 'node:fs';
const root='puzzling-potions/';
for(const [a,b] of [['beta1179-integration.py.txt','server/event_integration.py'],['beta1179-test.py.txt','server/test_event_integration.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
console.log('BETA 11.7.9 event transaction orchestration and integration tests installed.');
