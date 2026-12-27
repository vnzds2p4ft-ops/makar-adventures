const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const previous=require.extensions['.ts'];
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {ObstacleField2508,fieldColors,fieldChipForColor}=require(path.join(root,'src/match3/ObstacleField2508.ts'));
const {ObstaclePreviewAdapter,creditedGoal}=require(path.join(root,'src/match3/ObstaclePreview2509.ts'));
const {campaignObstacleEncounter}=require(path.join(root,'src/match3/ObstacleCampaign.ts'));
const {obstacleRule}=require(path.join(root,'src/match3/ObstacleRules2508.ts'));
if(previous)require.extensions['.ts']=previous;else delete require.extensions['.ts'];
const p=(row,column)=>({row,column}),key=q=>q.row+':'+q.column;
const active=q=>q.row>=0&&q.row<9&&q.column>=0&&q.column<7;
let checks=0,encounters=0,turns=0,seed=20261227;
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
const sorted=a=>a.map(o=>o.kind+':'+o.value).sort();
const kinds=new Set();
function verify(field){
 const values=field.snapshot();
 const byCell=new Map();
 for(const o of values){kinds.add(o.kind);const k=key(o);if(!byCell.has(k))byCell.set(k,[]);byCell.get(k).push(o);}
 for(let row=0;row<9;row++)for(let column=0;column<7;column++){
    const q=p(row,column),expected=byCell.get(key(q))??[];
    eq(sorted(field.obstaclesAt(q)),sorted(expected),'indexed cell equals field snapshot');
    eq(field.hasObstacleAt(q),expected.length>0);
    eq(field.hasSolidAt(q),expected.some(o=>obstacleRule(o.kind).layer==='solid'));
    for(const o of expected)eq(field.obstacleAt(q,o.kind),o);
 }
 // Compare optimized crossing against the old exact-beam oracle.
 const beams=field.idolBeams().flatMap(r=>r.cells);
 for(let column=0;column<7;column++)for(let row=0;row<8;row++){
    const from=p(row,column),to=p(8,column);
    eq(field.idolCrossing(from,to),beams.filter(c=>c.column===column&&c.row>row&&c.row<=8).sort((a,b)=>a.row-b.row)[0]);
 }
}
for(let id=1;id<=200;id++){
 const encounter=campaignObstacleEncounter(id);if(!encounter)continue;encounters++;
 const changes=[],a=new ObstaclePreviewAdapter(events=>changes.push(...events));
 a.reset(encounter.mode,encounter.items);verify(a.field);
 for(let turn=0;turn<12;turn++){
    turns++;a.beginTurn();
    const row=rand(9),column=rand(5),cells=[p(row,column),p(row,column+1),p(row,column+2)],batch=new Set();
    a.match(cells,batch,fieldChipForColor(fieldColors[rand(4)])); 
    const afterMatch=a.field.snapshot();
    a.match(cells,batch,fieldChipForColor(fieldColors[rand(4)]));eq(a.field.snapshot(),afterMatch,'duplicate match must be inert');
    const target=p(rand(9),rand(7)),wave=new Set();
    a.hit(target,true,wave);const afterHit=a.field.snapshot();
    a.hit(target,true,wave);eq(a.field.snapshot(),afterHit,'duplicate direct impact must be inert');
    a.completeTurn(()=>false,()=>false,()=>false);
    a.completeTurn(()=>false,()=>false,()=>false);
    // Check live post-impact state, including created water and removed blockers.
    verify(a.field);
    a.takeRays();a.takeGusts();a.takeStrikes();
 }
 a.reset();eq(a.field.snapshot().length,0);verify(a.field);
}
eq(encounters,105);eq(turns,1260);
// Ground/cover stack must retain both and removing a cover must not remove the ground.
const f=new ObstacleField2508(active);
f.reset([{...p(3,3),kind:'iceV2',value:1},{...p(3,3),kind:'moss',value:2}]);
const copy=f.obstacleAt(p(3,3),'iceV2');copy.value=10;eq(f.obstacleAt(p(3,3),'iceV2').value,1);
f.apply({id:'cover',type:'bonus',cells:[p(3,3)],confirmedSpecial:true});
eq(f.hasSolidAt(p(3,3)),false);eq(f.hasObstacleAt(p(3,3)),true);
eq(f.obstacleAt(p(3,3),'moss')?.kind,'moss');verify(f);
const layer=fs.readFileSync(path.join(root,'src/ui/ObstaclePreviewLayer2509.ts'),'utf8');
assert.match(layer,/badgeBaseX/);assert.match(layer,/Number\.isFinite\(dt\)/);
assert.match(layer,/piece\.row\s*=\s*-1;\s*piece\.column\s*=\s*-1/);
console.log('Obstacle Polish 1.0: '+checks+' checks; '+encounters+' campaign fields, '+turns+' simulated turns, '+kinds.size+' V2 kinds. No duplicated hits, indexed state matches snapshot and beam oracle.');
