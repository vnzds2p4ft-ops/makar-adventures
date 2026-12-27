/* Campaign-only final budget allowance after Level Variety. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.LEVEL_PLAYTEST_ROOT||path.resolve(here,'../../puzzling-potions'),marker='// MAKAR_LEVEL_PLAYTEST_V1';
const gamePath=path.join(root,'src/screens/GameScreen.ts'),game=fs.readFileSync(gamePath,'utf8');
if(!game.includes(marker)){
 const re=/const spec\s*=\s*variation\.spec;/;
 assert.equal([...game.matchAll(new RegExp(re.source,'g'))].length,1,'post-variety source anchor');
 fs.writeFileSync(gamePath,marker+'\nimport { applyLevelPlaytestV1 } from "../match3/LevelPlaytestV1";\n'+game.replace(re,'const spec = preview ? variation.spec : applyLevelPlaytestV1(variation.spec, variation.encounter);'));
}
for(const [from,to] of [['LevelPlaytestV1.ts','src/match3/LevelPlaytestV1.ts'],['level-playtest-regression.cjs','scripts/level-playtest-regression.cjs']])fs.copyFileSync(path.join(here,from),path.join(root,to));
const configPath=path.join(root,'package.json'),config=JSON.parse(fs.readFileSync(configPath,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!config.scripts[name].includes('level-playtest-regression'))config.scripts[name]='node scripts/level-playtest-regression.cjs && '+config.scripts[name];
fs.writeFileSync(configPath,JSON.stringify(config,null,2)+'\n');
console.log('Level Playtest 1.0: four independently validated campaign allowances; no other game data changed.');
