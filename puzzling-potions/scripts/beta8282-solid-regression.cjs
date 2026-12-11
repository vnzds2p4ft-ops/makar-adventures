const assert=require('node:assert/strict'),fs=require('node:fs');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {ObstacleState,isSolidObstacle,stagedObstacleHp}=require('../src/match3/ObstacleState.ts');
const {obstacleAppearance,obstacleBurstPlan}=require('../src/ui/PremiumObstacleArt.ts');
const {match3GetGroups,match3ApplyGravity}=require('../src/match3/Match3Utility.ts');
const {planDevices}=require('../src/match3/BoardDevices.ts');
const {tileFragmentPose,TILE_FRAGMENT_COUNT,TILE_FRAGMENT_LIFE}=require('../src/ui/TileBreak.ts');
const p={row:1,column:1};let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
for(const kind of ['ice','vine','crate','flower','vegetation','stone','lock','colorLock','generator']){
 const s=new ObstacleState();s.reset([{...p,kind,hp:1,color:'red'}]);const fixed=q=>s.isFrozen(q);
 check(isSolidObstacle(kind)&&fixed(p),'solid blocks');
 check(!fixed({row:0,column:1}),'neighbors remain available');
 const v=obstacleAppearance(kind,1);check(v.alpha===1&&v.size===1&&v.x===0&&v.y===0&&!v.showHp,'opaque centered full cell');
 check(match3GetGroups([[2,3,2],[1,1,1],[3,2,3]],[1,2,3],[],3,fixed).length===0,'no hidden matches');
 const grid=[[1,2,1],[2,3,2],[0,0,0]];match3ApplyGravity(grid,undefined,fixed);check(grid[1][1]===3&&grid[0][1]===2,'no gravity through blocker');
 for(const f of obstacleBurstPlan(kind,true,50,17,false))check(f.vy>0&&f.gravity>0&&Math.abs(f.vx)<f.vy,'downward debris');
 if(kind==='generator'){check(s.hit(p,true).destroyed.length===0&&fixed(p),'generator persists');}
 else if(kind==='lock'||kind==='colorLock'){s.cells.push({row:0,column:0,kind:'key',hp:1,color:'red'});s.hit({row:0,column:0},false);check(!fixed(p),'key unlocks');}
 else {s.hit(p,true);check(!fixed(p),'final hit releases');}
}
for(const kind of ['stone','lock','colorLock','generator'])check(stagedObstacleHp(kind)===undefined,'original HP and artwork preserved');
const generator={...p,kind:'generator',hp:1};const g=[[1,0,-1],[1,2,0],[1,0,1]];const blocked=q=>q.row===1&&q.column>=1;
const plan=planDevices(g,[generator],[3],()=>0,()=>true,blocked);check(plan.spawns.length===1&&plan.spawns[0].position.row===2&&plan.spawns[0].position.column===1,'generator outputs to open neighbor');
check(g[2][1]===0,'planner pure');check(planDevices(g,[generator],[3],()=>0,()=>false,blocked).spawns.length===0,'frozen source cannot output');
for(let i=0;i<TILE_FRAGMENT_COUNT;i++){let last=tileFragmentPose(i,0,50);for(let t=20;t<=TILE_FRAGMENT_LIFE;t+=20){const q=tileFragmentPose(i,t,50);check(q.y>last.y&&Math.abs(q.x)<q.y,'fragments always fall down');last=q;}}
const board=fs.readFileSync('src/match3/Match3Board.ts','utf8'),layer=fs.readFileSync('src/ui/ObstacleLayer.ts','utf8');check(board.includes('if(this.isFrozen?.(position)){piece.visible=false;piece.lock();}'),'creation hides and locks');check(layer.includes('piece.visible=true;piece.unlock();'),'destruction releases visual and input');
console.log(n+' solid cell and downward FX assertions passed');
