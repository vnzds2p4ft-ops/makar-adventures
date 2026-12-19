import fs from 'node:fs';
import path from 'node:path';
const file=path.join(path.resolve(process.argv[2]||'puzzling-potions'),'scripts/premium656-regression.cjs');
const old="if(cue.area){check(event.ps.length===popped.length,'visual follows actual area');check(event.ps.every(p=>!(p.row===2&&p.column===3)),'hole excluded');}else check(event.ps.length===0,'intro only, actual targets handled by existing volley/flight');";
const next="if(k==='special-combo-disco-disco'){check(event.ps.length===popped.length,'radial cue follows real targets');check(!events.some(e=>e.name.includes('mark')),'no target markers');check(popped.every((p,i)=>i===0||Math.ceil(Math.hypot(p.row-3,p.column-3)*2)>=Math.ceil(Math.hypot(popped[i-1].row-3,popped[i-1].column-3)*2)),'radial damage order');}else if(cue.area){check(event.ps.length===popped.length,'visual follows actual area');check(event.ps.every(p=>!(p.row===2&&p.column===3)),'hole excluded');}else check(event.ps.length===0,'intro only, actual targets handled by existing volley/flight');";
const s=fs.readFileSync(file,'utf8');
if(!s.includes(next)){if(!s.includes(old))throw Error('Unexpected combo contract regression');fs.writeFileSync(file,s.replace(old,next));}

const extra=[["const events=[],popped=[],flights=[];", "const events=[],popped=[],flights=[],batches=[];"], ["popPieces:async ps=>{for(const p of ps)await board.popPiece(p);}", "popPieces:async ps=>{batches.push(ps);for(const p of ps)await board.popPiece(p);}"], ["popped.every((p,i)=>i===0||Math.ceil(Math.hypot(p.row-3,p.column-3)*2)>=Math.ceil(Math.hypot(popped[i-1].row-3,popped[i-1].column-3)*2))", "batches.flat().every((p,i,all)=>i===0||Math.ceil(Math.hypot(p.row-3,p.column-3)*2)>=Math.ceil(Math.hypot(all[i-1].row-3,all[i-1].column-3)*2))"]];
let out=fs.readFileSync(file,'utf8');for(const [a,b] of extra){if(out.includes(b))continue;if(!out.includes(a))throw Error('Unexpected radial test source');out=out.replace(a,b);}fs.writeFileSync(file,out);
