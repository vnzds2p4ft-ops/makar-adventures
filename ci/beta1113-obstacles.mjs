// BETA 11.1.3 — obstacle/goal impact regression, no runtime changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/ObstacleState.ts','src/match3/BoardDevices.ts','src/match3/Match3Board.ts','src/match3/Match3Process.ts','src/match3/Match3Combo.ts','src/match3/MakarLevel.ts','src/ui/ObstacleLayer.ts','src/screens/GameScreen.ts','src/match3/Economy.ts','src/match3/Campaign.ts','server/campaign_shadow.cjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
fs.copyFileSync(new URL('./beta1113-regression.cjs.txt',import.meta.url),root+'scripts/campaign1113-obstacle-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.1.3 obstacle lifecycle and explicit-impact regression installed; production model unchanged.');
