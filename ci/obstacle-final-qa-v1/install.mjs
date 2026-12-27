/* Obstacle Final QA 1.0: cold approved art + missing-only retry, permanent regression gate. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.OBSTACLE_FINAL_QA_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_FINAL_QA_V1',pending=[];
function once(s,pattern,replacement){const r=new RegExp(pattern.source,'g');assert.equal([...s.matchAll(r)].length,1,String(r));return s.replace(r,replacement);}
function edit(file,fn){const p=path.join(root,'src/ui',file),s=fs.readFileSync(p,'utf8');if(!s.includes(marker))pending.push([p,marker+'\n'+fn(s)]);}
edit('ObstaclePreviewArt2509.ts',s=>{
 s=once(s,/v2ArtStages\.map\(async\s*(?:\(name\)|name)\s*=>\s*\{/,'v2ArtStages.filter(name=>!textures.has(name)).map(async (name) => {');
 s=once(s,/\}\),\s*\)\.then\(\(\)\s*=>\s*\{\s*\}\);/,'}),\n        ).then(() => {if(v2ArtStages.some(name=>!textures.has(name)))loading=undefined;});');
 s=once(s,/mode\s*===\s*['"]guardian['"]\s*\?\s*\[loadGuardianObstacleArt\(\)\]/,"(mode === 'guardian' || mode === 'mixed8') ? [loadGuardianObstacleArt()]");
 return s;
});
edit('TreasureRegionArt.ts',s=>{
 s=once(s,/\[['"]closed['"],\s*['"]open['"]\]\.map\(async\s*(?:\(state\)|state)\s*=>\s*\{/,"['closed', 'open'].filter(state=>!textures.has('chest-'+color+'-'+state)).map(async (state) => {");
 s=once(s,/\.then\(\(\)\s*=>\s*undefined\)/,'.then(() => {if(textures.size<fieldColors.length*2)loading=undefined;})');
 return s;
});
edit('PhoenixEaterArt.ts',s=>{
 s=once(s,/\[['"]closed['"],\s*['"]open['"],\s*['"]damaged['"],\s*['"]critical['"]\]\.map\(async\s*(?:\(name\)|name)\s*=>\s*\{/,"['closed', 'open', 'damaged', 'critical'].filter(name=>!textures.has(name)).map(async (name) => {");
 s=once(s,/\.then\(\(\)\s*=>\s*undefined\)/,'.then(() => {if(textures.size<4)loading=undefined;})');
 return s;
});
for(const [p,s] of pending)fs.writeFileSync(p,s);
fs.copyFileSync(path.join(here,'obstacle-final-qa-regression.cjs'),path.join(root,'scripts/obstacle-final-qa-regression.cjs'));
const pkg=path.join(root,'package.json'),config=JSON.parse(fs.readFileSync(pkg,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!config.scripts[name].includes('obstacle-final-qa-regression'))config.scripts[name]='node scripts/obstacle-final-qa-regression.cjs'+(name==='test:build-output'?' --dist':'')+' && '+config.scripts[name];
fs.writeFileSync(pkg,JSON.stringify(config,null,2)+'\n');
console.log('Obstacle Final QA 1.0 installed: mixed ice guardian keeps approved art on cold start; retry only missing base/chest/eater textures; full field/render/asset gate.');
