// Difficulty Curve V1: apply after the fixed Level Balance profiles.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_DIFFICULTY_CURVE_V1';
function once(s,re,replacement,label){
 const matches=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
 assert.equal(matches.length,1,'Difficulty Curve 1.0 source contract: '+label);
 return s.replace(re,replacement);
}
export function patchGame(s){
 if(s.includes(mark))return s;
 // Keep the historical Balance V1 function and preview branch independently
 // testable. Difficulty Curve runs only on the final campaign definition.
 s=once(s,/const spec(?=\s*=\s*preview\s*\?[\s\S]*?applyLevelBalanceV1\()/,'const levelBalanceSpec','live V1 spec');
 s=once(s,/:\s*applyLevelBalanceV1\(selected\)\s*;/,m=>m+'\n        const spec = preview ? levelBalanceSpec : applyDifficultyCurveV1(levelBalanceSpec, encounter?.mode);','fixed final move budget');
 return mark+'\nimport { applyDifficultyCurveV1 } from "../match3/DifficultyCurveV1";\n'+s;
}
export function patchHome(s){
 if(s.includes(mark))return s;
 s=once(s,/difficulty:\s*spec\.hard\s*\?\s*['"]orange['"]\s*:\s*\(\s*spec\.obstacles\.length\s*\|\|\s*hasCampaignObstacleEncounter\(level\)\s*\)\s*\?\s*['"]yellow['"]\s*:\s*['"]green['"]/,
  "difficulty: difficultyColorV1(level) ?? (spec.hard ? 'orange' : (spec.obstacles.length || hasCampaignObstacleEncounter(level)) ? 'yellow' : 'green')",'live home difficulty glow');
 return mark+'\nimport { difficultyColorV1 } from "../match3/DifficultyCurveV1";\n'+s;
}
if(process.argv.includes('--self-test')){
 const game="const spec = preview ? { ...selected, mask: undefined, hard: false, moves: preview.moves, obstacles: [], goals: preview.goals } : encounter ? applyLevelBalanceV1({ ...selected, mask: undefined, moves: encounter.moves, obstacles: [], goals: encounter.goals }, encounter.mode) : applyLevelBalanceV1(selected); this.level.reset(spec);";
 const home="return {difficulty: spec.hard ? 'orange' : (spec.obstacles.length || hasCampaignObstacleEncounter(level)) ? 'yellow' : 'green'};";
 const g=patchGame(game),h=patchHome(home);
 assert.equal(patchGame(g),g);assert.equal(patchHome(h),h);
 assert.match(g,/const spec = preview \? levelBalanceSpec : applyDifficultyCurveV1\(levelBalanceSpec, encounter\?\.mode\)/);
 assert.match(h,/difficulty: difficultyColorV1\(level\) \?\? /);
 assert.throws(()=>patchGame('const spec=selected;'));
 assert.throws(()=>patchHome('return {difficulty:"blue"};'));
 console.log('Difficulty Curve patch anchors and idempotence passed');
}else{
 const targets=[
  ['src/screens/GameScreen.ts',patchGame],
  ['src/ui/AdventureCraftedHomeState.ts',patchHome]
 ];
 const outputs=targets.map(([file,fn])=>{const p=path.join(root,file),s=fn(fs.readFileSync(p,'utf8'));assert.equal(fn(s),s);return [p,s]});
 for(const [p,s] of outputs)fs.writeFileSync(p,s);
 fs.copyFileSync(path.join(here,'DifficultyCurveV1.ts'),path.join(root,'src/match3/DifficultyCurveV1.ts'));
 fs.copyFileSync(path.join(here,'difficulty-curve-v1-regression.cjs'),path.join(root,'scripts/difficulty-curve-v1-regression.cjs'));
 const pkg=path.join(root,'package.json'),text=fs.readFileSync(pkg,'utf8'),prefix='node scripts/difficulty-curve-v1-regression.cjs && ';
 if(!JSON.parse(text).scripts.prebuild.includes(prefix))fs.writeFileSync(pkg,once(text,/("prebuild"\s*:\s*")/,'$1'+prefix,'prebuild gate'));
 console.log('Difficulty Curve 1.0 installed: fixed live challenge cadence and original palette; tutorials, QA, rewards and board geometry unchanged.');
}
