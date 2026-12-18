import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
const root=process.argv[2]||'puzzling-potions';
const source=name=>fs.readFileSync(path.join(root,'src',name),'utf8');
const make=(file,names,bindings={})=>new Function(...Object.keys(bindings),
    stripTypeScriptTypes(source(file).replace(/^import[\s\S]*?;\s*$/gm,'').replace(/^export /gm,''),{mode:'transform'})+';return {'+names.join(',')+'}')(...Object.values(bindings));
const devices=make('match3/BoardDevices.ts',['isBoardDevice','planDevices','planPlatforms']);
const {ObstacleState,obstacleAcceptsHit,stagedObstacleHp,isSolidObstacle}=make('match3/ObstacleState.ts',['ObstacleState','obstacleAcceptsHit','stagedObstacleHp','isSolidObstacle'],devices);
const {FreezeZone}=make('match3/FreezeZone.ts',['FreezeZone']);
const util=make('match3/Match3Utility.ts',['match3ForEach','match3GetPieceType','match3GetGroups','match3SwapPieces','match3CloneGrid','match3GetMatches','match3IncludesPosition','match3SetPieceType']);
const cfg=make('match3/Match3Config.ts',['campaignTileNames']);
const shapes=make('match3/BoardShape.ts',['boardShapes','validBoardMask']);
const {campaignLevel,validateLevel,campaignSize,obstacleKinds}=make('match3/Campaign.ts',['campaignLevel','validateLevel','campaignSize','obstacleKinds'],{...cfg,...shapes,...devices,stagedObstacleHp,isSolidObstacle,ECONOMY_KEY:'test'});
let assertions=0;
const eq=(a,b,context)=>{assert.deepEqual(a,b,context);assertions++};
const cell=(row,column)=>({row,column});
const o=(kind,row,column,hp=1,color)=>({kind,row,column,hp,...(color?{color}:{})});
const rules={
 ice:[0,1],hidden:[0],storyItem:[0],layered:[0],key:[0],chain:[0],ball:[0],honey:[0],
 vine:[0,1],flower:[0,1],gear:[0],crate:[0,1],vegetation:[0,1],
 stone:[0],shell:[0],platform:[0],idol:[0],chest:[1],lock:[],colorLock:[],portal:[],generator:[],fountain:[]
};
const specialOnly=new Set(['stone','shell','platform','idol']);
// Approved BETA 8.2.8.4: specials hit explicit cells only; chest direct for specials.
for(const kind of obstacleKinds)for(const special of [false,true])for(const distance of [0,1,2,3]){
    let expected=rules[kind].includes(distance);
    if(specialOnly.has(kind)&&!special)expected=false;
    if(special)expected=distance===0&&([...rules[kind],...(kind==='chest'?[0]:[])].includes(0));
    eq(obstacleAcceptsHit(kind,distance,special),expected,kind+' / distance ' +distance+' / special ' +special);
    const state=new ObstacleState();state.reset([o(kind,2,2,2,kind==='colorLock'?'red':undefined)]);
    const result=state.hit(cell(2,2+distance),special);
    eq(result.damaged.length,expected?1:0);
    eq(state.cells[0]?.hp,expected?1:2);
}
{
    const state=new ObstacleState();
    state.reset([o('ice',1,1,2),o('lock',2,2,2),o('colorLock',2,3,1,'red'),o('colorLock',2,4,1,'blue'),o('key',0,0,1,'red'),o('key',0,1,1,'blue')]);
    eq(state.isFrozen(cell(1,1)),true);eq(state.hit(cell(1,1),false).destroyed.length,0);
    eq(state.isFrozen(cell(1,1)),true);eq(state.hit(cell(1,1),true).destroyed.map(x=>x.kind),['ice']);
    eq(state.isFrozen(cell(1,1)),false);
    eq(state.hit(cell(0,0),false).destroyed.map(x=>x.kind),['key','colorLock']);
    eq(state.cells.find(x=>x.kind==='lock').hp,1);
    eq(state.cells.find(x=>x.kind==='colorLock').color,'blue');
    eq(state.hit(cell(0,1),false).destroyed.map(x=>x.kind),['key','lock','colorLock']);
    eq(state.cells.length,0);eq(state.hit(cell(0,1),true).destroyed.length,0);
}
{
    const state=new ObstacleState();state.reset([o('honey',2,2,2)]);
    eq(state.hit(cell(2,2),false).damaged.length,1);
    eq(state.spreadHoney(5,5),undefined);
    const honey=state.spreadHoney(5,5,p=>!(p.row===1&&p.column===2),p=>!(p.row===2&&p.column===3));
    eq(honey,{kind:'honey',row:3,column:2,hp:1});
    eq(state.cells.length,2);
    state.hit(cell(3,2),true);eq(state.spreadHoney(5,5),undefined);
}
{
    const f=new FreezeZone();eq(f.arm(cell(2,2),()=>true),true);eq(f.arm(cell(0,0),()=>true),false);
    eq(f.contains(cell(1,1)),true);eq(f.contains(cell(4,4)),false);eq(f.finishMove(),false);
    f.markMove();eq(f.finishMove(),true);eq(f.armed,false);
    eq(f.arm(cell(0,0),()=>false),false);
}
{
    const grid=[[1,0,-1],[0,0,0],[0,0,2]];
    const state=[o('portal',0,0),o('portal',1,0),o('generator',0,1),o('fountain',2,2)];
    const original=grid.map(r=>r.slice());
    const result=devices.planDevices(grid,state,[1,2],()=>0,p=>p.row!==2||p.column!==1);
    eq(grid,original);
    eq(result.transfers,[{from:cell(0,0),to:cell(1,0)}]);
    eq(result.spawns,[{position:cell(0,1),type:1},{position:cell(1,2),type:1}]);
    eq(devices.planDevices(grid,state,[1,2],()=>0,p=>p.row!==1||p.column!==0).transfers,[]);
    eq(devices.planDevices(grid,[o('generator',0,2)],[1],()=>0).spawns,[]);
    const p=devices.planPlatforms([o('platform',1,2),o('ice',1,1)],3);
    eq(p.map(x=>x.to),[cell(1,0)]);
    eq(devices.planPlatforms([o('platform',1,2),o('crate',1,0)],3).length,0);
}
for(let id=1;id<=campaignSize;id++){
    const level=campaignLevel(id);
    assert.doesNotThrow(()=>validateLevel(level),'invalid campaign level '+id);assertions++;
}
// Real action code: invalid movement is visual-only and never starts the
// processing queue (which would move devices or spread honey for free).
const {Match3Actions}=make('match3/Match3Actions.ts',['Match3Actions'],{...util,console:{log(){}}});
const actionFixture=(grid)=>{
    const pieces=grid.flatMap((row,r)=>row.map((type,c)=>({row:r,column:c,type,isLocked:()=>false,
        getGridPosition(){return cell(this.row,this.column);},animateSwap:async()=>{}})));
    let starts=0,validMoves=0,invalidMoves=0;
    const board={grid,commonTypes:[1,2,3,4],getAnimationEpoch:()=>1,getTypeByPosition:p=>util.match3GetPieceType(grid,p),
        getPieceByPosition:p=>pieces.find(x=>x.row===p.row&&x.column===p.column),getViewPositionByGridPosition:p=>({x:p.column,y:p.row}),bringToFront(){}};
    const actions=new Match3Actions({board,isPlaying:()=>true,
        process:{isProcessing:()=>false,start:()=>starts++},
        special:{isSpecial:()=>false,preferredPositions:[]},
        onMove:d=>{if(d.valid)validMoves++;else invalidMoves++;}});
    return {actions,counts:()=>[starts,validMoves,invalidMoves]};
};
{
    const grid=[[1,2,3],[2,3,4],[3,4,1]], f=actionFixture(grid);
    const before=grid.map(r=>r.slice());await f.actions.actionMove(cell(0,0),cell(0,1));
    eq(f.counts(),[0,0,1]);eq(grid,before);
}
{
    const grid=[[1,1,2],[3,4,1],[2,3,4]],f=actionFixture(grid);
    await f.actions.actionMove(cell(0,2),cell(1,2));eq(f.counts(),[1,1,0]);
    eq(grid[0],[1,1,1]);
}
const layer=source('ui/ObstacleLayer.ts');
const advance=layer.slice(layer.indexOf('async advanceDevices()'),layer.indexOf('public finishHoneyMove()'));
eq(advance.includes('spreadHoney'),false);
eq((layer.match(/this\.state\.spreadHoney\(/g)||[]).length,1);
const screen=source('screens/GameScreen.ts');
eq(screen.includes('this.obstacles.finishHoneyMove();\n        this.obstacles.finishFreezeMove();'),true);
console.log('Obstacle audit: '+obstacleKinds.length+' obstacle kinds, '+campaignSize+' campaign definitions, '+assertions+' assertions passed. Logic tests, no GPU/device run.');
