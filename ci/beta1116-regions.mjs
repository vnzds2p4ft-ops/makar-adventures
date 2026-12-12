// BETA 11.1.6 — install independent regional reservation model and regressions.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Match3Actions.ts','src/match3/Match3Process.ts','src/match3/Match3Board.ts','src/match3/Match3.ts','src/match3/Match3Special.ts','src/match3/Match3Combo.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/match3/Economy.ts','server/campaign_shadow.cjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
fs.copyFileSync(new URL('./beta1116-regions.ts.txt',import.meta.url),root+'src/match3/RegionalActions.ts');
fs.copyFileSync(new URL('./beta1116-regression.cjs.txt',import.meta.url),root+'scripts/campaign1116-regional-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.1.6 independent regional reservation model installed; existing global lock remains enabled.');
