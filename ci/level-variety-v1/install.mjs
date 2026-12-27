/* Apply the final campaign variety layer, leaving explicit QA previews unmodified. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import './install-masks.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_VARIETY_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_LEVEL_VARIETY_V1', pending=[];
function once(s,re,to){assert.equal([...s.matchAll(new RegExp(re.source,'g'))].length,1,String(re));return s.replace(re,to);}
function edit(file,fn){const p=path.join(root,file),s=fs.readFileSync(p,'utf8');if(!s.includes(marker))pending.push([p,marker+'\n'+fn(s)]);}
edit('src/screens/GameScreen.ts',s=>{
 s=once(s,/const encounter\s*=\s*\n?\s*!qaMode\s*&&\s*selected\.id\s*>\s*0/,'let encounter = !qaMode && selected.id > 0');
 s=once(s,/const spec\s*=\s*preview\s*\?\s*obstacleSpec\s*:\s*applyLevelDesignV1\(\s*obstacleSpec\s*,\s*encounter\s*,?\s*\);/,
 'const designSpec = preview ? obstacleSpec : applyLevelDesignV1(obstacleSpec, encounter);\n        const variation = preview ? {spec: designSpec, encounter} : applyLevelVarietyV1(designSpec, encounter);\n        const spec = variation.spec;\n        encounter = variation.encounter;');
 s=once(s,/this\.obstaclesV2\.reset\(modeV2,\s*encounter\?\.items\);/,'this.obstaclesV2.reset(modeV2, encounter?.items, spec.mask);');
 return 'import { applyLevelVarietyV1 } from "../match3/LevelVarietyV1";\n'+s;
});
edit('scripts/level-design-regression.cjs',s=>{
 const anchor='const spec\\s*=\\s*preview\\s*\\?\\s*obstacleSpec';
 assert.equal(s.split(anchor).length,2);
 return s.replace(anchor,'const designSpec\\s*=\\s*preview\\s*\\?\\s*obstacleSpec');
});
edit('scripts/obstacle-balance-regression.cjs',s=>once(s,/this\.obstaclesV2\.reset\(modeV2, encounter\?\.items\)/,'this.obstaclesV2.reset(modeV2, encounter?.items, spec.mask)'));
edit('scripts/obstacle-campaign-regression.cjs',s=>{
 const anchor='this.obstaclesV2.reset\\(modeV2, encounter\\?\\.items\\)';
 assert.equal(s.split(anchor).length,2);
 return s.replace(anchor,'this.obstaclesV2.reset\\(modeV2, encounter\\?\\.items, spec\\.mask\\)');
});
for(const [file,source] of pending)fs.writeFileSync(file,source);
for(const [from,to] of [['LevelVarietyV1.ts','src/match3/LevelVarietyV1.ts'],['level-variety-regression.cjs','scripts/level-variety-regression.cjs']])fs.copyFileSync(path.join(here,from),path.join(root,to));
const pkg=path.join(root,'package.json'),config=JSON.parse(fs.readFileSync(pkg,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!config.scripts[name].includes('level-variety-regression'))config.scripts[name]='node scripts/level-variety-regression.cjs && '+config.scripts[name];
fs.writeFileSync(pkg,JSON.stringify(config,null,2)+'\n');
console.log('Level Variety 1.0 installed: 60 approved offline layouts; 46 new silhouettes, 33 new obstacle formations.');
