// Actual field, gravity and Phoenix target planner; not a real-device animation test.
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const atlas=fs.readFileSync('public/adventure-crafted/frontier-obstacles-v2/atlas.webp');
assert.equal(atlas.subarray(0,4).toString(),'RIFF');assert.ok(atlas.length>100000);
if(process.argv.includes('--dist')){assert.deepEqual(fs.readFileSync('dist/adventure-crafted/frontier-obstacles-v2/atlas.webp'),atlas);console.log('Frontier atlas packaged.');process.exit(0);}
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
Module._extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const {ObstacleField2508}=require('../src/match3/ObstacleField2508.ts'),{ObstaclePreviewAdapter,creditedGoal,v2Goal}=require('../src/match3/ObstaclePreview2509.ts'),U=require('../src/match3/Match3Utility.ts'),{planPhoenixTargets}=require('../src/match3/PhoenixTargeting.ts');
const p=(row,column)=>({row,column}),cells=(rows,cols)=>Array.from({length:rows},(_,r)=>Array.from({length:cols},(_,c)=>({position:p(r,c),type:1}))).flat();
const eq=assert.deepEqual,ok=assert.ok;
const field=new ObstacleField2508(q=>q.row>=0&&q.row<5&&q.column>=0&&q.column<3);
const turtle={...p(1,1),kind:'turtle',value:1,direction:'right'};
let goals=0;
function transition(g){return (from,to,type)=>{
 if(field.turtleAt(from)){
  const change=field.fallTurtle(from,to,g.slice(to.row+1).every(r=>r[to.column]===-1));ok(change);
  if(creditedGoal(change))goals++;return {to,consume:change.after===0};
 }
 const ray=type===99&&field.idolCrossing(from,to);return ray?{to:ray,consume:true}:undefined;
}}
const gravity=g=>U.match3ApplyGravity(g,undefined,q=>field.isBlocked(q),()=>false,q=>field.turtleAt(q),transition(g));
field.reset([turtle]);
const g=[[1,2,3],[2,4,1],[3,0,2],[4,0,3],[1,3,4]];
gravity(g);eq(field.snapshot()[0].row,3);eq(g.map(r=>r[1]),[0,0,2,4,3]);eq(goals,0);
g[4][1]=0;gravity(g);eq(field.snapshot(),[]);eq(g.map(r=>r[1]),[0,0,0,0,2]);eq(goals,1);
gravity(g);eq(goals,1);
field.reset([{...p(2,0),kind:'rayIdol',value:2,direction:'right'}]);
const b=[[1,99,1],[2,0,2],[3,0,3],[4,0,4],[1,0,1]];
const motions=gravity(b);eq(motions.find(m=>m[2]),[p(0,1),p(2,1),true]);eq(b.map(r=>r[1]),[0,0,0,0,0]);
const common=[[1,4,1],[2,0,2],[3,0,3],[4,0,4],[1,0,1]];gravity(common);eq(common[4][1],4);
const onBeam=[[1,0,1],[2,0,2],[3,99,3],[4,0,4],[1,0,1]];gravity(onBeam);eq(onBeam[4][1],99);
const targets=cells(5,3),priority=t=>t.position.row===2&&t.position.column===0?10002:t.position.row===4?150:0;
for(const payload of [undefined,'special-blast','special-row','special-column','special-tnt']){
 const plan=planPhoenixTargets(targets,3,payload,p(0,1),priority,()=>true);eq(plan.targets.slice(0,2).map(t=>t.position),[p(2,0),p(2,0)]);
 ok(plan.targets[2]);ok(plan.targets[2].position.row!==2||plan.targets[2].position.column!==0);
 const hp1=planPhoenixTargets(targets,2,payload,p(0,1),t=>priority(t)===10002?10001:priority(t),()=>true);
 eq(hp1.targets.filter(t=>priority(t)===10002).length,1);
}
const a=new ObstaclePreviewAdapter(()=>{});a.reset('mixed3');
const egg=a.field.snapshot().find(o=>o.kind==='dinoEgg');a.beginTurn();eq(a.completeTurn(()=>true),true);
eq(a.field.snapshot().find(o=>o.kind==='dinoEgg').value,egg.value);a.completeTurn(()=>true);eq(a.field.snapshot().find(o=>o.kind==='dinoEgg').value,3-egg.value);
console.log('Frontier 2.0: real gravity, mobile carrier, bottom exit once, silent idol beam interception, Phoenix urgent HP, egg settled-turn clock.');
