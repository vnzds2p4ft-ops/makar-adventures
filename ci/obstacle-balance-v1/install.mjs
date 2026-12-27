/* Obstacle Balance 1.0 — guarded post-curve deltas, no geometry or rule changes. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.OBSTACLE_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_BALANCE_V1';
const gameFile=path.join(root,'src/screens/GameScreen.ts'),testFile=path.join(root,'scripts/difficulty-curve-v1-regression.cjs');
function once(s,re,to){assert.equal([...s.matchAll(new RegExp(re.source,'g'))].length,1,String(re));return s.replace(re,to);}
const game=fs.readFileSync(gameFile,'utf8');
if(!game.includes(marker)){
 let s=once(game,/const spec\s*=\s*preview\s*\?\s*levelBalanceSpec\s*:\s*applyDifficultyCurveV1\(\s*levelBalanceSpec\s*,\s*encounter\?\.mode\s*,?\s*\);/,'const curveSpec = preview ? levelBalanceSpec : applyDifficultyCurveV1(levelBalanceSpec, encounter?.mode);\n        const spec = preview ? curveSpec : applyObstacleBalanceV1(curveSpec, encounter);');
 s=marker+'\nimport { applyObstacleBalanceV1 } from "../match3/ObstacleBalanceV1";\n'+s;
 const t=once(fs.readFileSync(testFile,'utf8'),/assert\.match\(game,\/const spec\\s\*=(?=[^\n]*applyDifficultyCurveV1)/,'assert.match(game,/const curveSpec\\s*=');
 fs.writeFileSync(gameFile,s);fs.writeFileSync(testFile,t);
}
fs.copyFileSync(path.join(here,'ObstacleBalanceV1.ts'),path.join(root,'src/match3/ObstacleBalanceV1.ts'));
fs.copyFileSync(path.join(here,'obstacle-balance-regression.cjs'),path.join(root,'scripts/obstacle-balance-regression.cjs'));
const pkg=path.join(root,'package.json'),json=JSON.parse(fs.readFileSync(pkg,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!json.scripts[name].includes('obstacle-balance-regression'))json.scripts[name]='node scripts/obstacle-balance-regression.cjs && '+json.scripts[name];
fs.writeFileSync(pkg,JSON.stringify(json,null,2)+'\n');
console.log('Obstacle Balance 1.0: 6 guarded campaign move budgets; 200 IDs, 47 introductions, 12 mixed families and QA rules unchanged.');
