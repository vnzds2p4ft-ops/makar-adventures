// Dimension-aware derivative of the existing offline campaign simulator.
// No mutation of historical probe, recorded hashes or previous tuning tables.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const filename=path.resolve(__dirname,'../obstacle-balance-v1/probe.cjs');
let source=fs.readFileSync(filename,'utf8');
function replace(from,to,count=1){assert.equal(source.split(from).length-1,count,from);source=source.replaceAll(from,to);}
replace('function play(spec,seed,policy,cap,diagnostics){',`function play(spec,seed,policy,cap,diagnostics){
 const rows=spec.mask?.length??9,columns=spec.mask?.[0]?.length??7;
 const all=Array.from({length:rows*columns},(_,i)=>({row:i/columns|0,column:i%columns}));
 const key=p=>p.row*columns+p.column;
 const valid=p=>p.row>=0&&p.row<rows&&p.column>=0&&p.column<columns;`);
replace('U.match3CreateGrid(9,7,types,','U.match3CreateGrid(rows,columns,types,',2);
replace('legacy.spreadHoney(9,7,','legacy.spreadHoney(rows,columns,');
const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));mod._compile(source,filename);
const {play,runtimeModule}=mod.exports;
const {definition}=require('../level-playtest-v1/screen.cjs');
const {applyLevelPlaytestV1}=runtimeModule('LevelPlaytestV1');
const {adaptGameFieldV4,balanceGameFieldV4}=runtimeModule('GameFieldV4');
const first=+(process.env.FIRST||1),last=+(process.env.LAST||200),trials=+(process.env.TRIALS||1),policy=process.env.POLICY||'casual';
const rows=[];
for(let id=first;id<=last;id++){
 const original=definition(id),authored=applyLevelPlaytestV1(original,original.encounter);
 const next=adaptGameFieldV4(authored,original.encounter),v4={...(process.env.UNTUNED==="1"?next.spec:balanceGameFieldV4(next.spec,next.encounter)),encounter:next.encounter};
 const runs=[];
 for(let j=0;j<trials;j++){
  const seed=(Math.imul(id,130003)+Number(process.env.SEED_OFFSET||8827017)+j*197)>>>0;
  const a=play(authored,seed,policy,authored.moves),b=play(v4,seed,policy,v4.moves);
  runs.push({seed,old:a,new:b});
 }
 rows.push({id,mode:original.encounter?.mode??'legacy',moves:authored.moves,runs});
 if(id%10===0||id===last){console.log('V4 balance screen',id,'/',last);fs.writeFileSync(process.env.OUTPUT||'/tmp/v4-balance.json',JSON.stringify(rows));}
}
const all=rows.flatMap(r=>r.runs),summary={levels:rows.length,runs:all.length,oldWins:all.filter(r=>r.old.status==='win').length,newWins:all.filter(r=>r.new.status==='win').length,oldUnresolved:all.filter(r=>r.old.status==='unresolved').length,newUnresolved:all.filter(r=>r.new.status==='unresolved').length,oldMeanOpen:all.reduce((a,r)=>a+r.old.openings,0)/all.length,newMeanOpen:all.reduce((a,r)=>a+r.new.openings,0)/all.length};
console.log(JSON.stringify(summary));
