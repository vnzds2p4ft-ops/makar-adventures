// BETA 11.1.5 — internal cascade tracing and deterministic replay isolation.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Match3Utility.ts','src/match3/Match3Process.ts','src/match3/Match3Board.ts','src/match3/BoardRecovery.ts','src/match3/Match3Combo.ts','src/match3/ObstacleState.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/match3/Economy.ts','server/cloud_beta.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const file=root+'server/campaign_shadow.cjs';let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Cascade patch mismatch: '+a);s=s.replace(a,b);}
edit('async function replay(input){',[
'// The shared rule modules use Math.random. Never overlap shadow replays in one worker.',
'let replayTail=Promise.resolve();',
'function enqueue(input,trace){',
' const run=replayTail.then(()=>replayUnlocked(input,trace));',
' replayTail=run.then(()=>undefined,()=>undefined);',
' return run;',
'}',
'function replay(input){return enqueue(input,undefined);}',
'async function replayTrace(input){const rounds=[];const result=await enqueue(input,rounds);return {result,rounds};}',
'async function replayUnlocked(input,trace){'
].join('\n'));
edit('    await board.popPieces([...unique.values()]);\n    U.match3ApplyGravity(grid);U.match3FillUp(grid,types);',[
'    await board.popPieces([...unique.values()]);',
'    const beforeGravity=trace?grid.map(row=>row.slice()):undefined;',
'    U.match3ApplyGravity(grid);',
'    const afterGravity=trace?grid.map(row=>row.slice()):undefined;',
'    U.match3FillUp(grid,types);',
'    if(trace)trace.push({round,beforeGravity,afterGravity,afterRefill:grid.map(row=>row.slice())});'
].join('\n'));
edit('module.exports={replay,catalog,capabilities,revision,version};','module.exports={replay,replayTrace,catalog,capabilities,revision,version};');
fs.writeFileSync(file,s);
fs.copyFileSync(new URL('./beta1115-regression.cjs.txt',import.meta.url),root+'scripts/campaign1115-cascade-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unrelated change '+frozen[i]);
console.log('BETA 11.1.5 shadow replay queue and internal cascade trace installed; browser engine unchanged.');
