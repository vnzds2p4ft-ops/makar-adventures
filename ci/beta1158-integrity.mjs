// BETA 11.5.8 — mandatory private prize integrity gate.
import fs from 'node:fs';
const root='puzzling-potions/';
for(const [a,b] of [['beta1158-integrity.py.txt','server/ranking_integrity.py'],['beta1158-test.py.txt','server/test_ranking_integrity.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
console.log('BETA 11.5.8 ranking receipt consistency gate installed for private prize closure.');
