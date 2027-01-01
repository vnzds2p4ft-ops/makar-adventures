// Test exact installed native methods with minimal grid/animation ports, not a reimplementation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.MISSIONS_ROOT||path.resolve(here,'../../puzzling-potions');
const read=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
const boardSource=read('match3/Match3Board.ts'),specialSource=read('match3/Match3Special.ts'),screen=read('screens/GameScreen.ts');
const method=(source,a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start);return source.slice(start,end).trim()};
const spawn=method(boardSource,'public async spawnPiece(','/** Join two bonus sprites');
const merge=method(boardSource,'public async mergeBonusSources(','/**\n     * Pop a piece out');
const activation=method(specialSource,'public async trigger(pieceType: Match3Type, position: Match3Position) {','/**\n     * Check if a piece type');
const valid=(grid,p)=>p.row>=0&&p.row<grid.length&&p.column>=0&&p.column<grid[p.row].length;
const set=(grid,p,t)=>{grid[p.row][p.column]=t};
const toClass=source=>{
 const js=stripTypeScriptTypes('class Subject {\n'+source+'\n}',{mode:'transform'});
 return new Function('match3IsValidPosition','match3SetPieceType','feedback',js+'; return Subject;')(valid,set,()=>{});
};
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};
const Board=toClass(spawn+'\n'+merge);const Trigger=toClass(activation);
const board=new Board();const events=[],types={1:'special-row',2:'special-column',3:'special-blast',4:'special-snitch-green',5:'piece-dragon'};
Object.assign(board,{grid:[[0,0,0],[0,0,0]],pieces:[],animationEpoch:1,
 getPieceByPosition(p){return this.pieces.find(x=>x.row===p.row&&x.column===p.column)},
 getTypeByPosition(p){return this.grid[p.row]?.[p.column]??0},
 disposePiece(p){this.pieces=this.pieces.filter(x=>x!==p)},
 getViewPositionByGridPosition(p){return {x:p.column,y:p.row}},
 bringToFront(){},
 createPiece(p,t){const piece={...p,type:t,name:types[t],scale:{set(){}},
  getGridPosition(){return {row:this.row,column:this.column}},isLocked(){return !!this.locked},lock(){this.locked=true},unlock(){this.locked=false},
  animateSpawn:async()=>{},animateBonusBirth:async()=>{},animatePop:async()=>{},animateMergeInto:async()=>{},animateMergedBonus:async()=>{}};
  this.pieces.push(piece);return piece},
 match3:{special:{isSpecial:t=>t>=1&&t<=4},onMissionFormation:name=>events.push(['formed',name]),onMissionMerge:()=>events.push(['merge']),
  onPop:data=>events.push(['pop',data.mergedSource]),stats:{registerPop(){}},process:{getProcessRound:()=>1}}
});
await board.spawnPiece({row:0,column:0},1,true);eq(events,[['formed','special-row']]);
await board.spawnPiece({row:0,column:1},2,false);eq(events,[['formed','special-row']]);
await board.spawnPiece({row:0,column:2},5,true);eq(events,[['formed','special-row']]);
await board.spawnPiece({row:-1,column:0},1,true);eq(events.length,1);
board.isFrozen=p=>p.row===1;await board.spawnPiece({row:1,column:0},1,true);eq(events.length,1);board.isFrozen=()=>false;
const a=board.getPieceByPosition({row:0,column:0}),b=board.getPieceByPosition({row:0,column:1});
let fired=0;eq(await board.mergeBonusSources(a,b,async()=>{fired++}),true);eq(fired,1);
eq(events,[['formed','special-row'],['merge'],['pop',true],['pop',true]]);
eq(await board.mergeBonusSources(a,b,async()=>{fired++}),false);eq(fired,1);
await board.spawnPiece({row:1,column:0},3,false);await board.spawnPiece({row:1,column:1},4,false);
const cancelA=board.getPieceByPosition({row:1,column:0}),cancelB=board.getPieceByPosition({row:1,column:1});
cancelA.animateMergeInto=async()=>{board.animationEpoch++};
eq(await board.mergeBonusSources(cancelA,cancelB,async()=>{fired++}),false);eq(events.length,4);
const trigger=new Trigger();let handlers=0;
Object.assign(trigger,{isSpecial:t=>t>=1&&t<=4,match3:{board:{getAnimationEpoch:()=>1,typesMap:types},onMissionActivation:name=>events.push(['activated',name])},specialHandlers:[{trigger:async()=>{handlers++}},{trigger:async()=>{handlers++}}]});
await trigger.trigger(5,{row:0,column:0});eq(handlers,0);eq(events.length,4);
await trigger.trigger(3,{row:0,column:0});eq(handlers,2);eq(events.at(-1),['activated','special-blast']);eq(events.length,5);
for(const anchor of ['this.missionGameplay.reset()','!this.attempt.practice && !this.finished && !playtestActive()','change.after === 0','this.missionGameplay.destroyed(o.kind)','this.missionGameplay.extraMoves()','missionGameplay: !playtestActive() && !this.attempt.practice ? this.missionGameplay.snapshot() : undefined']){assert.ok(screen.replace(/\s/g,'').includes(anchor.replace(/\s/g,'')),anchor);n++}
console.log('Missions 1.1 native gameplay methods: '+n+' assertions; formation (not injected), merge exactly once, invalid/epoch cancellation, activation excluding ordinary chip, screen guards PASS');
