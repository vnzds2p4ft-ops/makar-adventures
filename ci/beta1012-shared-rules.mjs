// BETA 10.1.2: server shadow worker imports the actual campaign modules after all overlays.
import fs from 'node:fs';
const root='puzzling-potions/';
for(const [a,b] of [['beta1012-shadow.cjs.txt','server/campaign_shadow.cjs'],['beta1012-bridge.py.txt','server/campaign_shadow.py'],['beta1012-regression.cjs.txt','scripts/campaign1012-regression.cjs'],['beta1012-test.py.txt','server/test_campaign_shadow.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
console.log('BETA 10.1.2 shared campaign rules shadow bridge installed; no public route or ranking writes');
