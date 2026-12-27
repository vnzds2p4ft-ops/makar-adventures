/* Level Design 1.0: guarded final stage after all existing balance layers. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_DESIGN_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_LEVEL_DESIGN_V1', pending=[];
function once(s,re,to){assert.equal([...s.matchAll(new RegExp(re.source,'g'))].length,1,String(re));return s.replace(re,to);}
const gamePath=path.join(root,'src/screens/GameScreen.ts'),game=fs.readFileSync(gamePath,'utf8');
if(!game.includes(marker)){
 const patched=once(game,/const spec\s*=\s*preview\s*\?\s*curveSpec\s*:\s*applyObstacleBalanceV1\(\s*curveSpec\s*,\s*encounter\s*,?\s*\);/,
  'const obstacleSpec = preview ? curveSpec : applyObstacleBalanceV1(curveSpec, encounter);\n        const spec = preview ? obstacleSpec : applyLevelDesignV1(obstacleSpec, encounter);');
 pending.push([gamePath,marker+'\nimport { applyLevelDesignV1 } from "../match3/LevelDesignV1";\n'+patched]);
}
const regression=path.join(root,'scripts/obstacle-balance-regression.cjs'),old=fs.readFileSync(regression,'utf8');
if(!old.includes(marker)){
 const anchor='const spec\\s*=\\s*preview\\s*\\?\\s*curveSpec';
 assert.equal(old.split(anchor).length,2,'previous balance source assertion');
 pending.push([regression,marker+'\n'+old.replace(anchor,'const obstacleSpec\\s*=\\s*preview\\s*\\?\\s*curveSpec')]);
}
for(const [file,source] of pending)fs.writeFileSync(file,source);
fs.copyFileSync(path.join(here,'LevelDesignV1.ts'),path.join(root,'src/match3/LevelDesignV1.ts'));
fs.copyFileSync(path.join(here,'level-design-regression.cjs'),path.join(root,'scripts/level-design-regression.cjs'));
const pkg=path.join(root,'package.json'),config=JSON.parse(fs.readFileSync(pkg,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!config.scripts[name].includes('level-design-regression'))config.scripts[name]='node scripts/level-design-regression.cjs && '+config.scripts[name];
fs.writeFileSync(pkg,JSON.stringify(config,null,2)+'\n');
console.log('Level Design 1.0 installed: eight guarded vine-level calibrations, two initial-stage sets, no mechanics or other level changes.');
