/* Every accepted move settles its V2 environment before a loss is offered. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.LEVEL_FINAL_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_LEVEL_FINAL_QA_V1',file=path.join(root,'src/screens/GameScreen.ts');
let source=fs.readFileSync(file,'utf8');
if(!source.includes(marker)){
 const re=/board\.settleV2Turn\s*=\s*modeV2\s*\?\s*\(\)\s*=>\s*(?:\(\s*)?this\.level\.outcome\(\)\s*===\s*['"]playing['"]\s*\|\|\s*\(\s*this\.level\.outcome\(\)\s*===\s*['"]loss['"]\s*&&\s*v2\.field\.snapshot\(\)\.some\(\s*\(?o\)?\s*=>\s*o\.kind\s*===\s*['"]turtle['"]\s*\|\|\s*o\.kind\s*===\s*['"]dinoEgg['"]\s*\)\s*\)\s*\)?\s*\?\s*this\.obstaclesV2\.completeTurn\(\)\s*:\s*Promise\.resolve\(false\)\s*:\s*undefined;/;
 assert.equal([...source.matchAll(new RegExp(re.source,'g'))].length,1,'Level Final QA: settled-turn anchor');
 source=source.replace(re,`// A last accepted move still owns its device phase and resulting cascades.
        // Only an already-completed goal set suppresses new environmental actions.
        board.settleV2Turn = modeV2
            ? () => this.level.outcome() !== 'win' ? this.obstaclesV2.completeTurn() : Promise.resolve(false)
            : undefined;`);
 fs.writeFileSync(file,marker+'\n'+source);
}
const packagePath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!pkg.scripts[name].includes('level-final-qa-v1/regression'))pkg.scripts[name]='node ../ci/level-final-qa-v1/regression.cjs && '+pkg.scripts[name];
fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
console.log('Level Final QA 1.0: final-turn settlement and production campaign opening/recovery/receipt audit installed.');
