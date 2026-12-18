import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
const compile = source => new Function(stripTypeScriptTypes(source.replace(/^export /gm,''),{mode:'transform'})+';return {match3GetGroups,match3GetMatches,match3FilterUniquePositions,match3HasLocalPattern,match3ApplyGravity,match3FillUp};')();
export function verifyMatchSearch(before,after) {
    const old=compile(before), next=compile(after);
    let seed=0x45f6a981;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const int=n=>Math.floor(rand()*n);
    let checks=0;
    const eq=(a,b,context)=>{assert.deepEqual(a,b,context);checks++;};
    const cell=(row,column)=>({row,column});
    const common=[1,2,3,4];
    const boards=[];
    // Empty, single-cell, full-colour, sparse/masked, and overlapping pattern extremes.
    for(const rows of [1,2,3,7,9])for(const cols of [1,2,3,7,9])for(const type of [-1,0,1,5])boards.push(Array.from({length:rows},()=>Array(cols).fill(type)));
    boards.push([], [[]], [[1,1,1,2],[1,1,1,2],[1,1,1,2]], [[1,2,1],[2,2,2],[1,2,1]]);
    for(let i=0;i<1700;i++){
        const rows=i%10===0?1+int(9):7, cols=i%10===0?1+int(9):9;
        const palette=i%7===0?[1,1,1,2]:i%11===0?[1,2]:[-1,0,1,2,3,4,5,6];
        boards.push(Array.from({length:rows},()=>Array.from({length:cols},()=>palette[int(palette.length)])));
    }
    for(const [i,grid] of boards.entries()){
        const r=grid.length,c=grid[0]?.length||0;
        const preferred=[cell(int(r||1),int(c||1)),cell(int(r||1),int(c||1))];
        const types=i%4===0?undefined:i%4===1?[1,2]:i%4===2?common:[];
        const size=1+i%5;
        const saved=JSON.stringify(grid);
        eq(next.match3GetGroups(grid,types,preferred,size),old.match3GetGroups(grid,types,preferred,size),'groups '+i);
        eq(next.match3GetGroups(grid,common,preferred),old.match3GetGroups(grid,common,preferred),'normal groups '+i);
        eq(next.match3GetMatches(grid,preferred,3,types),old.match3GetMatches(grid,preferred,3,types),'filtered matches '+i);
        eq(JSON.stringify(grid),saved,'input grid mutation '+i);
        const frozen=grid.map((row,y)=>row.map((t,x)=>(x+2*y+i)%7===0&&t>0?0:t));
        eq(next.match3GetGroups(frozen,common,preferred),old.match3GetGroups(frozen,common,preferred),'frozen '+i);
        if(r&&c){
            const positions=Array.from({length:70},()=>cell(int(r+2)-1,int(c+2)-1));
            const unique=next.match3FilterUniquePositions(positions);
            const expected=old.match3FilterUniquePositions(positions);
            eq(unique,expected,'dedup '+i);
            eq(unique.every((p,j)=>p===expected[j]),true,'dedup identity '+i);
        }
    }
    // Model cascade replay: gravity and random refill stay unchanged; compare exact state
    // and preferred bonus placement wave-by-wave, including voids and frozen cells.
    const originalRandom=Math.random;
    try{
        for(let trial=0;trial<100;trial++){
            const a=Array.from({length:7},()=>Array.from({length:9},()=>[-1,0,1,2,3,4][int(6)]));
            const b=a.map(row=>row.slice());
            const fixed=p=>((p.row*9+p.column+trial)%17===0);
            const view=g=>g.map((row,r)=>row.map((v,c)=>fixed(cell(r,c))?0:v));
            for(let wave=0;wave<8;wave++){
                const ga=old.match3GetGroups(view(a),common),gb=next.match3GetGroups(view(b),common);
                eq(gb,ga,'cascade matches');
                for(const g of ga)for(const p of g.cells)a[p.row][p.column]=0;
                for(const g of gb)for(const p of g.cells)b[p.row][p.column]=0;
                eq(next.match3ApplyGravity(b,undefined,fixed),old.match3ApplyGravity(a,undefined,fixed),'gravity order');
                const state=seed;Math.random=rand;
                const fillA=old.match3FillUp(a,common);
                seed=state;
                eq(next.match3FillUp(b,common),fillA,'refill order');
                eq(b,a,'cascade grid');
                if(!ga.length&&wave>0)break;
            }
        }
    }finally{Math.random=originalRandom;}
    console.log('Match search V2 differential checks passed: '+checks);
    return {old,next,checks};
}
