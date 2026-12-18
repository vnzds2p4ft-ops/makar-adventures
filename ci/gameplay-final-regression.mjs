import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as mod from 'node:module';
import {createRequire} from 'node:module';
const root=process.argv[2]||process.cwd();
const require=createRequire(path.join(path.resolve(root),'package.json'));
const strip=mod.stripTypeScriptTypes || (s=>{const ts=require('typescript');return ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;});
const source=p=>fs.readFileSync(path.join(root,'src',p),'utf8');
const load=(s,names,bindings={})=>new Function(...Object.keys(bindings),strip(s.replace(/^import .*;$/gm,'').replace(/\bexport /g,''))+';return {'+names.join(',')+'};')(...Object.values(bindings));
const U=load(source('match3/Match3Utility.ts'),['match3HasLocalPattern','match3GetGroups','match3GetMatches','match3CloneGrid','match3SwapPieces','match3IncludesPosition','match3CreateGrid','VOID_CELL']);
const common=[1,2,3,4],special=[5,6,7,8,9,10];
let seed=17381;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const check=(a,b)=>{assert.deepEqual(a,b);assertions++};
let assertions=0,oldScans=0,newScans=0;
const hintSource=source('match3/SmartHints.ts');
const originalHint=hintSource.replace(/            if \(!match3HasLocalPattern\(copy,a,common\).*?\n            }\n/s,'');
assert.notEqual(originalHint,hintSource);
const original=load(originalHint,['findSmartHint'],{...U,match3GetGroups:(...a)=>{oldScans++;return U.match3GetGroups(...a)}}).findSmartHint;
const optimized=load(hintSource,['findSmartHint'],{...U,match3GetGroups:(...a)=>{newScans++;return U.match3GetGroups(...a)}}).findSmartHint;
const recoverySource=source('match3/BoardRecovery.ts');
const recovery=load(recoverySource,['hasPlayableMove'],U).hasPlayableMove;
const oldRecovery=load(recoverySource.replace('match3HasLocalPattern(copy,a,common) || match3HasLocalPattern(copy,b,common)','match3GetMatches(copy,[a,b],3,common).length > 0'),['hasPlayableMove'],U).hasPlayableMove;
// Arbitrary grids include pre-existing clusters, permanent gaps, specials and empties.
// Compare every coordinate against the canonical complete resolver.
for(let sample=0;sample<400;sample++){
 const rows=3+Math.floor(random()*7),cols=3+Math.floor(random()*6);
 const g=Array.from({length:rows},()=>Array.from({length:cols},()=>{const v=random();return v<.08?-1:v<.12?0:v<.17?5:1+Math.floor(random()*4)}));
 if(sample%8===0&&rows>=3&&cols>=3){g[0][0]=g[0][1]=g[1][0]=g[1][1]=g[1][2]=2;}
 const matched=new Set(U.match3GetGroups(g,common).flatMap(x=>x.cells.map(p=>p.row+':'+p.column)));
 for(let row=0;row<rows;row++)for(let column=0;column<cols;column++)check(U.match3HasLocalPattern(g,{row,column},common),matched.has(row+':'+column));
 check(recovery(g,common,p=>(p.row+p.column+sample)%8===0),oldRecovery(g,common,p=>(p.row+p.column+sample)%8===0));
}
const shapes=[undefined,['0011100','0111110','1111111','1111111','1111111','1111111','1111111','0111110','0011100'],['1111111','1111111','1111111','1111111','0000000','1111111','1111111','1111111','1111111']];
const previousRandom=Math.random;
Math.random=random;
for(let i=0;i<120;i++){
 const g=U.match3CreateGrid(9,7,common,shapes[i%3]);
 const before=JSON.stringify(g);
 const available=p=>(p.row+p.column+i)%13!==0;
 const movable=p=>(p.row*3+p.column+i)%11!==0;
 const priority=(t,p)=>t===2&&p.row<4?80:0;
 check(optimized(g,common,special,available,priority,movable),original(g,common,special,available,priority,movable));
 check(JSON.stringify(g),before);
}
Math.random=previousRandom;
assert.ok(newScans<oldScans,'fewer full match resolutions');
const fx=source('ui/GameEffects.ts');
const body=fx.slice(fx.indexOf('public releaseIdleResources()'),fx.indexOf('    public pauseGoalFlights(')).trim().replace('public releaseIdleResources','function releaseIdleResources');
const release=new Function(strip(body)+';return releaseIdleResources')();
let sprites=0,textures=0,shared=0;
const sharedTex={destroy(){shared++}};
const canvasTex=()=>({destroy(source){check(source,true);textures++}});
const c={spritePool:Array.from({length:112},()=>({texture:sharedTex,destroy(){sprites++}})),glowTexture:canvasTex(),smokeTexture:canvasTex()};
release.call(c);release.call(c);
check(sprites,112);check(textures,2);check(shared,0);check(c.spritePool.length,0);check(c.glowTexture,undefined);check(c.smokeTexture,undefined);
const alias=canvasTex();release.call({spritePool:[],glowTexture:alias,smokeTexture:alias});check(textures,3);
console.log('Gameplay Final differential regression: '+assertions+' assertions passed; full hint scans '+oldScans+' -> '+newScans+' (same hints, seeded shapes and locked cells).');
