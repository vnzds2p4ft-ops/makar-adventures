import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
const root=process.argv[2]||'puzzling-potions';
const source=name=>fs.readFileSync(path.join(root,'src',name),'utf8');
const make=(file,names,bindings={})=>{
    const code=source(file).replace(/^import[\s\S]*?;\s*$/gm,'').replace(/^export /gm,'');
    return new Function(...Object.keys(bindings),stripTypeScriptTypes(code,{mode:'transform'})+';return {'+names.join(',')+'}')(...Object.values(bindings));
};
const util=make('match3/Match3Utility.ts',['match3ForEach','match3GetPieceType','match3GetGroups','match3SwapPieces','match3CloneGrid','match3GetMatches','match3IncludesPosition','match3SetPieceType']);
const volley=make('match3/ColourVolley.ts',['colourVolley','colourTransformVolley','colourBeamInterval']);
const {bonusComboName}=make('ui/PremiumBonusArt.ts',['bonusComboName']);
const {Match3Combo}=make('match3/Match3Combo.ts',['Match3Combo'],{...util,...volley,bonusComboName,feedback:()=>{}});
const types={1:'apple',2:'leaf',3:'banana',4:'gem',5:'special-row',6:'special-column',7:'special-blast',8:'special-snitch-green',9:'special-snitch-gold',10:'special-colour'};
const key=p=>p.row+':'+p.column;
const origin={row:4,column:3}, partner={row:4,column:2};
function fixture({resetDuringHit=false,frozen=false}={}){
    const grid=Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>1+(r+c)%4));
    // Empty cells from both sources; include a hole at a corner.
    grid[4][3]=grid[4][2]=0;grid[0][0]=-1;
    const initial=grid.map(row=>row.slice());
    const events=[], popped=[], triggered=[], spawned=[], flights=[];
    let epoch=1, reset=false;
    const frozenPosition={row:0,column:4};
    const board={grid,typesMap:types,commonTypes:[1,2,3,4],colourBeamMs:0,
        getAnimationEpoch:()=>epoch,
        getTypeByPosition:p=>util.match3GetPieceType(grid,p),
        targetPriority:type=>type===1?100:0,
        isFrozen:p=>frozen&&key(p)===key(frozenPosition),
        specialVisual:(name,o,targets)=>events.push({name,targets:targets.map(key)}),
        waitForSpecial:async()=>{if(resetDuringHit&&!reset){epoch++;reset=true;return false;}return true;},
        popPiece:async(p)=>{const t=board.getTypeByPosition(p);if(!t)return;if(board.isFrozen(p)){events.push({name:'ice-hit',targets:[key(p)]});return;}grid[p.row][p.column]=0;popped.push(key(p));events.push({name:'pop',targets:[key(p)]});},
        popPieces:async(ps)=>{await Promise.all(ps.map(p=>board.popPiece(p)));},
        spawnPiece:async(p,t)=>{assert.ok(board.getTypeByPosition(p)>0);grid[p.row][p.column]=t;spawned.push({p:key(p),t});events.push({name:'spawn',targets:[key(p)]});},
        flySnitch:async(name,o,p,e,carry)=>{assert.equal(e,epoch);flights.push({name,p:key(p),carry});return true;}
    };
    const match3={board,special:{trigger:async(t,p)=>{triggered.push({t,p:key(p)});}}};
    return {grid,initial,board,events,popped,triggered,spawned,flights,combo:new Match3Combo(match3),frozenPosition};
}
let assertions=0;
const eq=(a,b)=>{assert.deepEqual(a,b);assertions++};
const snitch=t=>t===8||t===9, spear=t=>t===5||t===6;
const selected=(f,pred)=>{const out=[];util.match3ForEach(f.initial,(p,t)=>{if(t&&pred(p,t))out.push(key(p));});return out.sort();};
for(let a=5;a<=10;a++)for(let b=5;b<=10;b++){
    const f=fixture();
    await f.combo.trigger(a,b,origin);
    eq(new Set(f.popped).size,f.popped.length);
    eq(f.grid[0][0],-1);
    eq(f.events.filter(x=>x.name.startsWith('special-combo')).length,1);
    if(a===10&&b===10){
        eq([...f.popped].sort(),selected(f,()=>true));
        eq(f.spawned.length,0);
        eq(f.events.filter(x=>x.name==='special-colour-mark').length,f.popped.length);
    }else if(a===10||b===10){
        const other=a===10?b:a;
        eq(f.spawned.map(x=>x.p).sort(),selected(f,(_,t)=>t===1));
        eq(f.spawned.every(x=>x.t===other),true);
        eq([...f.popped].sort(),f.spawned.map(x=>x.p).sort());
        eq(f.events.some(x=>x.name==='special-colour-mark'),false);
        const first=f.events.findIndex(x=>x.name==='special-colour-hit');
        const second=f.events.findIndex((x,i)=>i>first&&x.name==='special-colour-hit');
        const firstSpawn=f.events.findIndex(x=>x.name==='spawn');
        assert.ok(first<firstSpawn&&firstSpawn<second,'first bonus appears before second beam');assertions++;
        const lastSpawn=f.events.findLastIndex(x=>x.name==='spawn');
        const firstPop=f.events.findIndex(x=>x.name==='pop');
        assert.ok(firstPop>lastSpawn,'release after all bonus creations'); assertions++;
    }else if(snitch(a)||snitch(b)){
        const gold=Number(a===9)+Number(b===9),both=snitch(a)&&snitch(b);
        const count=both?(gold===2?5:gold===1?3:2):gold?2:1;
        eq(f.flights.length,count);eq(new Set(f.flights.map(x=>x.p)).size,count);
        eq(f.popped.length,count);eq(f.triggered.length,both?0:count);
        if(!both)eq(f.triggered.every(x=>x.t===(snitch(a)?b:a)),true);
    }else{
        const expected=selected(f,p=>{
            const dr=Math.abs(p.row-origin.row),dc=Math.abs(p.column-origin.column);
            return spear(a)&&spear(b)?dr===0||dc===0:spear(a)||spear(b)?dr<=1||dc<=1:dr<=2&&dc<=2;
        });
        eq([...f.popped].sort(),expected);eq(f.spawned.length,0);
    }
}
{
    const f=fixture({resetDuringHit:true});
    await f.combo.trigger(10,7,origin);
    eq(f.spawned.length,0);eq(f.popped.length,0);
    eq(f.events.some(x=>x.name==='special-colour-release'),false);
}
{
    const f=fixture({frozen:true});
    await f.combo.trigger(10,7,origin);
    const k=key(f.frozenPosition);
    eq(f.events.filter(x=>x.name==='ice-hit'&&x.targets.includes(k)).length,1);
    eq(f.spawned.some(x=>x.p===k),false);eq(f.popped.includes(k),false);
}
// Execute the actual action dispatch too: source reservation, one move and
// one processing start for every ordered pair, regardless of chain size.
const {Match3Actions}=make('match3/Match3Actions.ts',['Match3Actions'],{...util,Match3Combo,console:{log(){}}});
for(let a=5;a<=10;a++)for(let b=5;b<=10;b++){
    const f=fixture();
    f.grid[origin.row][origin.column]=a;
    f.grid[partner.row][partner.column]=b;
    const makePiece=(p,type)=>({row:p.row,column:p.column,type,isLocked:()=>false,
        getGridPosition(){return {row:this.row,column:this.column};},animateSwap:async()=>{}});
    const pieces=[makePiece(origin,a),makePiece(partner,b)];
    let moves=0,starts=0;
    const suppressed=[];
    const rawPop=f.board.popPiece;
    Object.assign(f.board,{
        getPieceByPosition(p){return pieces.find(piece=>piece.row===p.row&&piece.column===p.column);},
        bringToFront(){},getViewPositionByGridPosition:p=>({x:p.column,y:p.row}),
        popPiece:async(p,caused,suppress,effect)=>{
            if(suppress)suppressed.push(key(p));
            await rawPop(p);
            if(effect)await effect();
        }
    });
    const match3={board:f.board,isPlaying:()=>true,process:{isProcessing:()=>false,start(){starts++;}},
        special:{isSpecial:t=>t>=5,preferredPositions:[],trigger:async()=>{}},
        onMove:data=>{if(data.valid)moves++;}};
    const actions=new Match3Actions(match3);
    await actions.actionMove(origin,partner);
    eq(moves,1);eq(starts,1);
    eq(suppressed.sort(),[key(origin),key(partner)].sort());
    eq(f.board.getTypeByPosition(origin),0);eq(f.board.getTypeByPosition(partner),0);
}
console.log('Bonus pairs: 36 ordered combinations (21 unique variants), '+assertions+' assertions passed; mock board/actual combo and volley logic.');
