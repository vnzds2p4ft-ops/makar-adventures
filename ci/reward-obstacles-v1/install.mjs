import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.REWARD_OBSTACLES_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_REWARD_OBSTACLES_V1',pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b,label){const re=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(re)].length,1,label||String(a));return s.replace(re,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import {loadRewardObstacleArt,rewardObstacleTexture,rewardDiscTurn} from './RewardObstacleArt';\n"+s;
 for(const n of ['2513','2514'])s=one(s,'return Promise.all([loading, loading'+n+']).then(() => undefined);','return Promise.all([loading, loading'+n+',loadRewardObstacleArt()]).then(() => undefined);');
 s=one(s,'const hazard = hazardObstacleTexture(kind, stage);','const reward = rewardObstacleTexture(kind,stage,color); if(reward) return reward; const hazard = hazardObstacleTexture(kind, stage);');
 s=one(s,'export function v2DiscTurnTexture(after: number, fraction: number) {','export function v2DiscTurnTexture(after:number,fraction:number) { const reward=rewardDiscTurn(after,fraction);if(reward)return reward;');
 s=one(s,"if (kind === 'seeds' || kind === 'ancientStatue' || kind === 'atlantisHeart')","if(kind==='seeds') return v2Texture(kind,0)??Texture.EMPTY; if (kind === 'ancientStatue' || kind === 'atlantisHeart')");
 return s;
});
edit('src/match3/Match3Board.ts',s=>{
 s=one(s,'public resolveV2Rays?: () => Promise<void>;','public resolveV2Rays?: () => Promise<void>; public resolveV2Rewards?: () => Promise<void>;');
 s=one(s,'public async popPiece(', `/** Ancient statue: clear only unprotected common chips, with no obstacle or bonus event. */
 public async popOrdinaryReward(position:Match3Position){
     const type=match3GetPieceType(this.grid,position),piece=this.getPieceByPosition(position);
     if(!piece||!this.commonTypes.includes(type)||this.isFrozen?.(position)||this.isProtectedBonus(position)) return;
     const epoch=this.animationEpoch;
     match3SetPieceType(this.grid,position,0);
     const data={piece,type,combo:this.match3.process.getProcessRound(),isSpecial:false,causedBySpecial:true,formingBonus:false,absorbed:false};
     this.match3.stats.registerPop(data);
     this.match3.onPop?.(data);
     await piece.animatePop(true,true);
     if(epoch===this.animationEpoch)this.disposePiece(piece);
 }
 public async popPiece(`);
 return s;
});
edit('src/match3/Match3Process.ts',s=>one(s,'await this.match3.board.beforeCascadeGravity?.();',`await this.match3.board.resolveV2Rewards?.();
 if (!this.processing || !this.match3.isPlaying() || roundEpoch !== this.match3.board.getAnimationEpoch()) return;
 await this.match3.board.beforeCascadeGravity?.();`));
edit('src/screens/GameScreen.ts',s=>{
 s=one(s,"board.resolveV2Rays = modeV2 === 'idol'","board.resolveV2Rewards = modeV2 ? () => this.obstaclesV2.resolveRewards() : undefined; board.resolveV2Rays = modeV2 === 'idol'");
 s=one(s,'this.match3.board.resolveV2Rays = undefined;','this.match3.board.resolveV2Rays = undefined; this.match3.board.resolveV2Rewards = undefined;');
 s=one(s,'this.obstaclesV2.onGoal = (name, change) => {',`this.obstaclesV2.seedsGoalTarget=()=>{
 const i=this.level.spec.goals.findIndex(g=>g.name===v2Goal('seeds'));
 const icon=i>=0?this.goalIcons[i]:undefined;
 return icon?this.obstaclesV2.toLocal(icon.getGlobalPosition()):undefined;
 };
 this.obstaclesV2.onGoal = (name, change) => {`);
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import {RewardObstacleFx} from './RewardObstacleFx';\nimport {rewardSeedFront} from './RewardObstacleArt';\nimport {discSchedule,planDiscCharges,statueWaveDelay,DISC_FLIGHT_MS} from '../match3/RewardObstacleRules';\n"+s;
 s=one(s,'private readonly relics: RelicFlight[] = [];',`private readonly relics: RelicFlight[] = [];
 private readonly rewardFx=new RewardObstacleFx(this);
 private readonly rewardQueue: {kind:'ancientStatue'|'rotatingDisc';cell:FieldCell}[]=[];
 private rewardGeneration=0;
 public seedsGoalTarget?:()=>{x:number;y:number}|undefined;`);
 s=one(s,'private clearArt() {','private clearArt() { this.rewardGeneration++; this.rewardQueue.length=0; this.rewardFx.clear();');
 s=one(s,'const frontTexture = register && ground ? harmony61Front(o.kind, o.value) : undefined;','const frontTexture = register && ground ? (o.kind===\'seeds\'?rewardSeedFront(o.value):undefined)??harmony61Front(o.kind, o.value) : undefined;');
 s=one(s,'private changes(changes: FieldChange[]) { for (const change of changes) {',`private changes(changes: FieldChange[]) { for (const change of changes) {
 if(change.after===0 && change.action==='damage' && (change.kind==='ancientStatue'||change.kind==='rotatingDisc')) this.rewardQueue.push({kind:change.kind,cell:{...change.cell}});`);
 s=one(s,'const texture = v2Texture(change.kind, 0);','const texture = v2Texture(change.kind, 0, change.color);');
 s=one(s,"change.kind === 'pearlShell' && change.after === 0 &&","(change.kind === 'pearlShell' || change.kind==='seeds') && change.after === 0 &&");
 s=one(s,"const texture = v2Texture('pearlShell', 0);","const texture = v2Texture(change.kind, 0);");
 s=one(s,/target\s*:\s*this\.pearlGoalTarget\?\.\(\)\s*\?\?\s*\{\s*x\s*:\s*0,\s*y\s*:\s*-this\.board\.getHeight\(\)\s*\/\s*2\s*-\s*14\s*\}\s*,?/,"target: (change.kind==='seeds'?this.seedsGoalTarget?.():this.pearlGoalTarget?.()) ?? {x:0,y:-this.board.getHeight()/2-14},");
 s=one(s,"finalTexture && change.kind !== 'pearlShell'","finalTexture && change.kind !== 'pearlShell' && change.kind !== 'seeds'");
 s=one(s,"value: change.kind === 'seeds' ? 0 : change.after,","value: change.after,");
 s=one(s,/'ancientStatue',\s*'rotatingDisc',\s*'glowingMushrooms',/,"'rotatingDisc','glowingMushrooms',");
 s=one(s,'public async resolveRays() {',`/** Resolve every destroyed reward before gravity. The generation and frame clock also cancel on retry. */
 public async resolveRewards(){
     if(!this.rewardQueue.length)return;
     const board=this.board,epoch=board.getAnimationEpoch(),generation=this.rewardGeneration;
     const active=()=>this.rewardGeneration===generation&&epoch===board.getAnimationEpoch();
     const wait=async(ms:number)=>active()&&((!ms||reducedEffects())||await board.waitForSpecial(ms,epoch))&&active();
     while(active()&&this.rewardQueue.length){
         const reward=this.rewardQueue.shift()!,origin=reward.cell,point=board.getViewPositionByGridPosition(origin),size=board.tileSize;
         const candidates=[];
         for(let row=0;row<board.rows;row++)for(let column=0;column<board.columns;column++){
             const p={row,column},type=board.getTypeByPosition(p);
             if(!board.commonTypes.includes(type)||!board.getPieceByPosition(p)||board.isProtectedBonus(p))continue;
             const priority=board.targetPriority?.(type,p)??0;
             if(reward.kind==='ancientStatue'&&board.isFrozen?.(p))continue;
             candidates.push({...p,priority});
         }
         if(reward.kind==='ancientStatue'){
             const maxDistance=Math.max(1,...candidates.map(p=>Math.hypot(p.row-origin.row,p.column-origin.column)));
             if(!reducedEffects())this.rewardFx.wave(point,(maxDistance+.5)*size);
             await Promise.all(candidates.map(async p=>{
                 if(await wait(statueWaveDelay(p,origin,maxDistance)))await board.popOrdinaryReward(p);
             }));
         }else{
             const charges=planDiscCharges(candidates,origin);
             // Finish the last quarter-turn; launch each charge 80 ms before the previous impact.
             if(!await wait(240))return;
             const fire=async(cells:FieldCell[],i:number)=>{
                 if(!await wait(reducedEffects()?0:discSchedule(i).launch))return;
                 const to=cells.map(p=>board.getViewPositionByGridPosition(p));
                 const center={x:to.reduce((sum,p)=>sum+p.x,0)/to.length,y:to.reduce((sum,p)=>sum+p.y,0)/to.length};
                 if(!reducedEffects())this.rewardFx.launch(point,center,i,size);
                 if(!await wait(DISC_FLIGHT_MS))return;
                 if(!reducedEffects())this.rewardFx.burst(to,size);
                 const live=cells.filter(p=>board.commonTypes.includes(board.getTypeByPosition(p))&&!board.isProtectedBonus(p));
                 await this.adapter.withDeviceImpact(()=>board.popPieces(live,true));
             };
             if(reducedEffects()){for(let i=0;i<charges.length;i++)await fire(charges[i],i);}
             else await Promise.all(charges.map(fire));
         }
     }
 }
 public async resolveRays() {`);
 s=one(s,'const delta = Math.min(50, Math.max(0, dt));','const delta = Math.min(50, Math.max(0, dt)); if(reducedEffects())this.rewardFx.clear();else this.rewardFx.tick(delta);');
 return s;
});
const previewPath=path.join(root,'scripts/ac2509-obstacle-preview-regression.cjs'),preview=fs.readFileSync(previewPath,'utf8');
if(!preview.includes(marker)){
 const start=preview.indexOf("await loadV2ObstacleArt('mixed5')");assert.ok(start>=0);
 const tail=preview.slice(start).replace(/eq\(loads,(\d+)(?=[,)])/g,(_,n)=>'eq(loads,'+(Number(n)+1));
 const next=preview.slice(0,start)+tail;
 pending.set(previewPath,marker+'\n'+one(next,/ \/\/ Exercise the real layer's move using a physical grid and actual piece identities\./," // Actual reward layer: virtual gameplay time proves one launch just before the previous impact.\n const rewardLog=[],rewardPops=[],rewardHits=[],rewardTimers=[];let rewardTime=0,rewardEpoch=1;\n const rewardBoard={...board,rows:9,columns:7,commonTypes:[1,2,3,4],\n   getAnimationEpoch:()=>rewardEpoch,getTypeByPosition:q=>q.row===0&&q.column===0?99:1,\n   isProtectedBonus:q=>q.row===0&&q.column===1,isFrozen:q=>q.row===0&&q.column===2,\n   targetPriority:(_t,q)=>q.row===5&&q.column===2?100:0,\n   waitForSpecial(ms,e){return new Promise(resolve=>rewardTimers.push({time:rewardTime+ms,resolve:()=>resolve(e===rewardEpoch)}));},\n   async popOrdinaryReward(q){rewardPops.push(q);},\n   async popPieces(cells,special){rewardHits.push({cells,special});rewardLog.push(['impact',rewardTime]);}\n };\n const rewardLayer=new ObstaclePreviewLayer2509(rewardBoard);\n rewardLayer.rewardFx.launch=(_from,_to,i)=>rewardLog.push(['launch',rewardTime,i]);\n rewardLayer.rewardFx.burst=()=>{};rewardLayer.rewardFx.wave=()=>{};\n async function advanceReward(task){let done=false,error;task.then(()=>done=true,e=>{error=e;done=true;});\n   for(let i=0;!done&&i<400;i++){\n      for(let n=0;n<12;n++)await Promise.resolve();\n      if(done)break;\n      if(rewardTimers.length){rewardTimers.sort((a,b)=>a.time-b.time);const timer=rewardTimers.shift();rewardTime=timer.time;timer.resolve();}\n   }\n   if(error)throw error;ok(done,'reward queue settles');\n }\n rewardLayer.reset('mixed6');rewardLayer.refresh();\n for(let i=0;i<4;i++)rewardLayer.adapter.hit(discCell,true,new Set());\n eq(rewardLayer.rewardQueue.length,1);\n await advanceReward(rewardLayer.resolveRewards());\n eq(rewardLog.filter(e=>e[0]==='launch').map(e=>e[1]).join(','),'240,490,740,990');\n eq(rewardLog.filter(e=>e[0]==='impact').map(e=>e[1]).join(','),'570,820,1070,1320');\n eq(rewardHits.length,4);eq(new Set(rewardHits.flatMap(h=>h.cells.map(c=>c.row+':'+c.column))).size,8);\n ok(rewardHits.every(h=>h.special));eq(rewardLayer.rewardQueue.length,0);\n await rewardLayer.resolveRewards();eq(rewardHits.length,4);\n rewardLayer.reset('mixed5');rewardLayer.refresh();for(let i=0;i<3;i++)rewardLayer.adapter.hit(statue,true,new Set());\n eq(rewardLayer.rewardQueue.length,1);await advanceReward(rewardLayer.resolveRewards());\n eq(rewardPops.length,60);ok(!rewardPops.some(q=>q.row===0&&q.column<=2));eq(rewardHits.length,4);\n rewardLayer.reset('mixed6');rewardLayer.refresh();for(let i=0;i<4;i++)rewardLayer.adapter.hit(discCell,true,new Set());\n const abortedReward=rewardLayer.resolveRewards();rewardEpoch++;rewardLayer.reset();await advanceReward(abortedReward);eq(rewardHits.length,4);\n eq(rewardLayer.children.length,0);\n // Exercise the real layer's move using a physical grid and actual piece identities."));
}
for(const [target,s] of pending)fs.writeFileSync(target,s);
for(const f of ['RewardObstacleArt','RewardObstacleFx'])fs.copyFileSync(path.join(here,f+'.ts'),path.join(root,'src/ui',f+'.ts'));
fs.copyFileSync(path.join(here,'RewardObstacleRules.ts'),path.join(root,'src/match3/RewardObstacleRules.ts'));
const dir=path.join(root,'public/adventure-crafted/reward-obstacles-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'reward-obstacles-regression.cjs'),path.join(root,'scripts/reward-obstacles-regression.cjs'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('reward-obstacles-regression'))pkg.scripts[key]='node scripts/reward-obstacles-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Reward Obstacles 1.0: five approved 2D obstacles, non-destructive statue wave and staggered disc charges.');
