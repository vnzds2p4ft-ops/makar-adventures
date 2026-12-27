/* Obstacle Interaction 1.0 — direct impact provenance and ordered turn/cascade resolution. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.OBSTACLE_INTERACTION_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_INTERACTION_V1',pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function replace(s,a,b,count=1){const r=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(r)].length,count,String(a));return s.replace(r,b);}
const one=(s,a,b)=>replace(s,a,b);
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/match3/ObstaclePreview2509.ts',s=>{
 s=one(s,'hazardCells, strikeCells,','hazardCells, isHazard, strikeCells,');
 s=one(s,'public mode?: ObstaclePreviewMode;','public mode?: ObstaclePreviewMode; public hasHazards=false;');
 s=one(s,'this.field.reset(mode ? (items ?? obstaclePreview(mode).items) : []);',`this.field.reset(mode ? (items ?? obstaclePreview(mode).items) : []);
 this.hasHazards=this.field.snapshot().some(o=>isHazard(o)||o.kind==='magicTrap'||o.kind==='reinforcedChain');`);
 s=one(s,'public takeRays(): IdolRay[] {',`public hasPendingImpacts(): boolean {return !!(this.rays.length||this.gusts.length||this.strikes.length);}
 public takeRays(): IdolRay[] {`);
 // Reserve the physical movement before sampling the real carriers for any hazards.
 s=one(s,/const changes\s*=\s*\[\s*\.\.\.this\.field\.advanceTurtles\(canEnter\),\s*\.\.\.this\.field\.advanceHazards\(canAffect,\s*canPullCommon\),\s*\.\.\.this\.field\.advanceRegeneration\(\),\s*\.\.\.this\.field\.advanceCamouflage\(\),?\s*\];\s*this\.emit\(changes\);/,`const movements=this.field.advanceTurtles(canEnter);
 if(movements.length)this.emit(movements);
 const changes=[...this.field.advanceHazards(canAffect,canPullCommon),...this.field.advanceRegeneration(),...this.field.advanceCamouflage()];
 if(changes.length)this.emit(changes);`);
 s=one(s,/const moved\s*=\s*changes\.some\(\(?c\)?\s*=>\s*c\.action\s*===\s*'move'\s*\|\|\s*c\.action\s*===\s*'absorb'\);/,"const moved=movements.some(c=>c.action==='move')||changes.some(c=>c.action==='absorb');");
 s=one(s,'public hit(p: FieldCell, special: boolean, batch?: Set<string>) {','public hit(p: FieldCell, special: boolean, batch?: Set<string>, deviceImpact=this.deviceDepth>0) {');
 s=one(s,'const origin = special ? this.wetTargets.get(key(p)) : undefined;','const origin = special && !deviceImpact ? this.wetTargets.get(key(p)) : undefined;');
 s=one(s,'device: this.deviceDepth > 0','device: deviceImpact');
 return s;
});
edit('src/match3/Match3Board.ts',s=>{
 s=one(s,'public onCellHit?: (position: Match3Position, special: boolean, batch?: Set<string>) => void;','public onCellHit?: (position: Match3Position, special: boolean, batch?: Set<string>, deviceImpact?:boolean) => void;');
 s=one(s,/coveredAtStart\s*=\s*false\s*,?/,'coveredAtStart = false, deviceImpact=false,');
 s=replace(s,'this.onCellHit?.(position, causedBySpecial || isSpecial, obstacleBatch);','this.onCellHit?.(position, causedBySpecial || isSpecial, obstacleBatch,deviceImpact);',2);
 s=one(s,/onColumnCleared\?:\s*\(column:\s*number\)\s*=>\s*Promise<void>\s*,?/,'onColumnCleared?: (column: number) => Promise<void>, deviceImpact=false,');
 s=one(s,/covered\[index\]\s*,?/,'covered[index],deviceImpact,');
 // Explicit entry point: downstream native bonus triggers use their normal default, not inherited scope.
 s=one(s,'public async popPieces(','public async popDevicePieces(positions: Match3Position[]) { await this.popPieces(positions,true,undefined,false,undefined,true); }\n public async popPieces(');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s=one(s,"import { obstacleRule } from '../match3/ObstacleRules2508';","import { acceptsObstacleImpact, obstacleRule } from '../match3/ObstacleRules2508';");
 s=one(s,'return !!mode && hazardPreviewModes.includes(mode);','return !!mode && (this.adapter.hasHazards || hazardPreviewModes.includes(mode));');
 s=one(s,'public async resolveRewards() {',`/** Device-originated impacts cannot impersonate the native bonus they may detonate. */
 private async devicePop(cells: FieldCell[]) {
   await this.adapter.withDeviceImpact(()=>this.board.popDevicePieces(cells));
 }
 /** Drain reactions before gravity. Native bonuses hit by devices may queue a new strike;
  * a strike may in turn unlock another reward. Every emitted item is consumed exactly once. */
 public async resolveInteractionRewards() {
   const epoch=this.board.getAnimationEpoch(), generation=this.rewardGeneration;
   const active=()=>epoch===this.board.getAnimationEpoch()&&generation===this.rewardGeneration;
   while(active()){
     await this.resolveRewards();
     if(!active()||!this.adapter.hasPendingImpacts())return;
     await this.resolveRays();
   }
 }
 private deviceRewardTarget(p:FieldCell):boolean {
   const field=this.adapter.field;
   if(!field.isBlocked(p))return true;
   return field.obstaclesAt(p).some(o=>obstacleRule(o.kind).blocks&&
     !['rayIdol','stormCrystal','dinoEgg','magicCrystal','parrot','turtle'].includes(o.kind)&&
     acceptsObstacleImpact(o.kind,0,true));
 }
 public async resolveRewards() {`);
 s=one(s,"if (reward.kind === 'ancientStatue' && board.isFrozen?.(p)) continue;","if (reward.kind === 'ancientStatue' ? board.isFrozen?.(p) : !this.deviceRewardTarget(p)) continue;");
 s=one(s,'await this.adapter.withDeviceImpact(() => board.popPieces(live, true));','await this.devicePop(live);');
 s=replace(s,'await this.adapter.withDeviceImpact(() => this.board.popPieces(targets, true));','await this.devicePop(targets);',2);
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s=one(s,'this.match3.board.onCellHit = (position, special, batch) => {','this.match3.board.onCellHit = (position, special, batch, deviceImpact = false) => {');
 s=one(s,'this.obstaclesV2.adapter.hit(position, special, batch);','this.obstaclesV2.adapter.hit(position, special, batch,deviceImpact);');
 s=one(s,'board.resolveV2Rewards = modeV2 ? () => this.obstaclesV2.resolveRewards() : undefined;','board.resolveV2Rewards = modeV2 ? () => this.obstaclesV2.resolveInteractionRewards() : undefined;');
 s=one(s,/board\.resolveV2Rays\s*=\s*modeV2\s*===\s*'idol'[\s\S]*?\?\s*\(\)\s*=>\s*this\.obstaclesV2\.resolveRays\(\)\s*:\s*undefined;/,'board.resolveV2Rays = modeV2 ? () => this.obstaclesV2.resolveRays() : undefined;');
 s=one(s,/board\.settleV2Turn\s*=\s*modeV2\s*===\s*'turtle'[\s\S]*?\?\s*\(\)\s*=>[\s\S]*?this\.obstaclesV2\.completeTurn\(\)\s*:\s*Promise\.resolve\(false\)\s*:\s*undefined;/,`board.settleV2Turn=modeV2?()=>
 this.level.outcome()==='playing'||(this.level.outcome()==='loss'&&v2.field.snapshot().some(o=>o.kind==='turtle'||o.kind==='dinoEgg'))
 ?this.obstaclesV2.completeTurn():Promise.resolve(false):undefined;`);
 s=one(s,'board.syncV2Hazards = hazards ? () => this.obstaclesV2.syncHazards(true) : undefined;','board.syncV2Hazards = modeV2 ? () => this.obstaclesV2.syncHazards(true) : undefined;');
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=one(s,"ok(screen.includes('this.obstaclesV2.adapter.hit(position, special, batch);'));","ok(/this\\.obstaclesV2\\.adapter\\.hit\\(position,\\s*special,\\s*batch,\\s*deviceImpact\\)/.test(screen));");
 s=one(s,/const rayHook=screen\.match\([\s\S]*?ok\(\/modeV2 === 'lightning'[\s\S]*?\.test\(screen\)\);/,`const rayHook=screen.match(/board\\.resolveV2Rays\\s*=\\s*([^?]+)\\?\\s*\\(\\)\\s*=>\\s*this\\.obstaclesV2\\.resolveRays\\(\\)/)?.[1]??'';
 eq(rayHook.trim(),'modeV2','any V2 layout resolves native queued effects');
 ok(screen.includes('this.obstaclesV2.goalNeeded = (kind) =>'));
 ok(screen.includes('this.obstaclesV2.resolveInteractionRewards()'));
 ok(/board\\.settleV2Turn\\s*=\\s*modeV2\\s*\\?/.test(screen));`);
 // Fake boards used by the existing real-layer tests expose the device entry point too.
 s=one(s,'const rewardLayer=new ObstaclePreviewLayer2509(rewardBoard);','rewardBoard.popDevicePieces=cells=>rewardBoard.popPieces(cells,true); const rewardLayer=new ObstaclePreviewLayer2509(rewardBoard);');
 s=one(s,'const live=new ObstaclePreviewLayer2509(fake);','fake.popDevicePieces=cells=>fake.popPieces(cells,true); const live=new ObstaclePreviewLayer2509(fake);');
 s=one(s,"// Run the actual process checkpoint and pre-gravity queue function in isolation.",`
 // Cross-category live rendering and turn ordering. A turtle eats a target on its path;
 // frost must not reserve the vanished bonus or freeze a replacement after refill.
 physical.length=0;
 for(const {piece,row,column,type} of initialPhysical){piece.row=row;piece.column=column;piece.type=type;piece.visible=true;piece.unlock();physical.push(piece);grid[row][column]=type;}
 reduced=true;
 live.reset('turtle',[{...p(3,1),kind:'turtle',value:1,direction:'right'},{...p(2,2),kind:'frostTotem',value:2,direction:'down'}]);
 const crossed=p(3,2),stable=p(1,2),crossedBonus=fake.getPieceByPosition(crossed),stableBonus=fake.getPieceByPosition(stable);
 crossedBonus.type=99;grid[3][2]=99;stableBonus.type=99;grid[1][2]=99;
 live.refresh();live.adapter.beginTurn();eq(await live.completeTurn(),true);
 eq(fake.getTypeByPosition(crossed),0);ok(disposed.includes(crossedBonus));
 eq(live.adapter.field.frozenBonuses().map(f=>f.cell),[stable]);
 eq(stableBonus.isLocked(),true);eq(live.isFrozen(stable),true);
 live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // Discard non-native direct targets, then drain a descendant genuine strike from a reward
 // before gravity. The outer device promise remains active during the native hit.
 const nestedStorm=p(3,4),nestedIdol=p(5,0);
 rewardLayer.reset('mixed12',[{...discCell,kind:'rotatingDisc',value:1},{...nestedStorm,kind:'stormCrystal',value:2},{...nestedIdol,kind:'rayIdol',value:2,direction:'right'}]);rewardLayer.refresh();
 eq(rewardLayer.deviceRewardTarget(nestedStorm),false);eq(rewardLayer.deviceRewardTarget(nestedIdol),false);
 let nestedWaves=0;rewardBoard.popDevicePieces=async cells=>{
  nestedWaves++;
  if(nestedWaves===1){
    rewardLayer.adapter.hit(nestedStorm,true,new Set(),true);eq(rewardLayer.adapter.field.obstacleAt(nestedStorm,'stormCrystal').value,2);
    rewardLayer.adapter.hit(nestedStorm,true,new Set(),false);eq(rewardLayer.adapter.field.obstacleAt(nestedStorm,'stormCrystal').value,0);
  }
 };
 rewardLayer.adapter.hit(discCell,true,new Set());
 await rewardLayer.resolveInteractionRewards();
 eq(nestedWaves,5);eq(rewardLayer.rewardQueue.length,0);eq(rewardLayer.adapter.hasPendingImpacts(),false);
 await rewardLayer.resolveInteractionRewards();eq(nestedWaves,5);
 rewardLayer.reset();eq(rewardLayer.children.length,0);reduced=false;
 // Run the actual process checkpoint and pre-gravity queue function in isolation.`);
 s=one(s,"async resolveV2Rays(){logs.push('ray');},async beforeGravity(){logs.push('legacy');},","async resolveV2Rays(){logs.push('ray');},async beforeGravity(){logs.push('legacy');},async resolveV2Rewards(){logs.push('reward');},");
 s=one(s,"eq(logs,['ray','legacy','gravity']);","eq(logs,['ray','legacy','reward','gravity']);");
 s=one(s,"eq(logs,['ray','gravity']);","eq(logs,['ray','reward','gravity']);");

 return s;
});
for(const [file,s] of pending)fs.writeFileSync(file,s);
fs.copyFileSync(path.join(here,'obstacle-interaction-regression.cjs'),path.join(root,'scripts/obstacle-interaction-regression.cjs'));
const pkg=path.join(root,'package.json'),data=JSON.parse(fs.readFileSync(pkg,'utf8'));
for(const key of ['prebuild','test:build-output'])
 if(!data.scripts[key].includes('obstacle-interaction-regression'))data.scripts[key]='node scripts/obstacle-interaction-regression.cjs && '+data.scripts[key];
fs.writeFileSync(pkg,JSON.stringify(data,null,2)+'\n');
console.log('Obstacle Interaction 1.0: explicit impact provenance, ordered physical movement, descendant effects before gravity, all-mode routing.');
