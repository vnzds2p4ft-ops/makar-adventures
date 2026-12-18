import fs from 'node:fs';
import path from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
const root=process.argv[2]||'obstacle-audit-v1/live-fixture';
const make=(file,names,bindings={})=>new Function(...Object.keys(bindings),stripTypeScriptTypes(fs.readFileSync(path.join(root,'src/match3',file+'.ts'),'utf8').replace(/^import[\s\S]*?;\s*$/gm,'').replace(/^export /gm,''),{mode:'transform'})+';return {'+names.join(',')+'}')(...Object.values(bindings));
const D=make('BoardDevices',['isBoardDevice']);
const S=make('ObstacleState',['ObstacleState','obstacleAcceptsHit','stagedObstacleHp'],D);
const C=make('Match3Config',['campaignTileNames']);
const B=make('BoardShape',['boardShapes','validBoardMask']);
const {campaignLevel,validateLevel}=make('Campaign',['campaignLevel','validateLevel'],{...D,...S,...C,...B});
const U=make('Match3Utility',['match3CreateGrid','match3GetGroups','match3HasLocalPattern','match3SwapPieces','match3ApplyGravity','match3FillUp']);
const common=[1,2,3,4], names=['','...','...','...','...','special-row','special-column','special-blast','special-colour','special-snitch-green','special-snitch-gold'];
const bonusId=n=>names.indexOf(n);
const pos=(row,column)=>({row,column});
const dist=(a,b)=>Math.abs(a.row-b.row)+Math.abs(a.column-b.column);
const cells=Array.from({length:63},(_,i)=>pos(i/7|0,i%7));
const equal=(a,b)=>a.row===b.row&&a.column===b.column;
const read=(g,p)=>g[p.row]?.[p.column]||0;
const key=p=>p.row*7+p.column;
function run(spec,seed,skill){
 let rng=seed>>>0;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const state=new S.ObstacleState();state.reset(spec.obstacles);
 let grid=U.match3CreateGrid(9,7,common,spec.mask);
 const remaining=Object.fromEntries(spec.goals.map(g=>[g.name,g.count]));
 const need=n=>remaining[n]>0;
 const collect=n=>{if(need(n))remaining[n]--};
 const frozen=p=>state.isFrozen(p);
 const active=p=>read(grid,p)>0;
 const groups=(g=grid,p=[])=>U.match3GetGroups(g.map((row,r)=>row.map((t,c)=>frozen(pos(r,c))?0:t)),common,p);
 const priority=p=>(need(C.campaignTileNames[read(grid,p)-1])&&!frozen(p)?1:0)+state.priority(p,o=>need('obstacle-'+o.kind))/25;
 function targets(p,t){
   const all=cells.filter(active);
   if(t===5)return all.filter(x=>x.row===p.row);
   if(t===6)return all.filter(x=>x.column===p.column);
   if(t===7)return all.filter(x=>Math.abs(x.row-p.row)<=1&&Math.abs(x.column-p.column)<=1);
   if(t===8){
     const choices=common.map(t=>({t,score:all.filter(x=>read(grid,x)===t).reduce((s,x)=>s+priority(x)+.2,0)})).sort((a,b)=>b.score-a.score);
     return all.filter(x=>read(grid,x)===choices[0].t);
   }
   const cross=all.filter(x=>dist(x,p)===1);
   return [...cross,...all.filter(x=>!equal(x,p)&&!cross.some(c=>equal(c,x))).sort((a,b)=>priority(b)-priority(a)).slice(0,t===10?2:1)];
 }
 function pop(p,special=false){
   const t=read(grid,p);if(t<=0)return;
   const solid=frozen(p);
   for(const o of state.hit(p,special||t>4).destroyed)collect('obstacle-'+o.kind);
   if(solid)return; // live solid impact retains the underlying chip
   grid[p.row][p.column]=0;
   if(t<=4)collect(C.campaignTileNames[t-1]);
   else for(const x of targets(p,t))pop(x,true);
 }
 function score(ps,special){
   let s=0;
   const damage=new Map();
   for(const p of ps){
     if(!frozen(p)&&need(C.campaignTileNames[read(grid,p)-1]))s+=1.4;
     for(const o of state.cells)if(need('obstacle-'+o.kind)&&S.obstacleAcceptsHit(o.kind,dist(o,p),special))damage.set(o,Math.min(o.hp,(damage.get(o)||0)+1));
   }
   for(const [o,v] of damage)s+=v*4+(v===o.hp?2:0);
   return s+ps.length*.18;
 }
 function settle(pref=[]){
   for(let round=0;round<80;round++){
     const gs=groups(grid,pref);pref=[];
     for(const group of gs){
       for(const p of group.cells)pop(p,false);
       const type=bonusId(group.bonus);
       if(type>=5){
         const at=[group.at,...group.cells].find(p=>!frozen(p)&&read(grid,p)===0);
         if(at)grid[at.row][at.column]=type;
       }
     }
     U.match3ApplyGravity(grid,undefined,frozen);
     U.match3FillUp(grid,common);
     if(!groups().length)return;
   }
   throw Error('cascade limit');
 }
 function choices(){
   const options=[];
   const masked=grid.map((row,r)=>row.map((t,c)=>frozen(pos(r,c))?0:t));
   for(const a of cells){
     const t=read(grid,a);if(t<=0||frozen(a))continue;
     if(t>4){options.push({a,score:score(targets(a,t),true)+.8});continue;}
     for(const b of [pos(a.row+1,a.column),pos(a.row,a.column+1)]){
       const u=read(grid,b);if(u<=0||u>4||u===t||frozen(b))continue;
       U.match3SwapPieces(grid,a,b);U.match3SwapPieces(masked,a,b);
       if(U.match3HasLocalPattern(masked,a,common)||U.match3HasLocalPattern(masked,b,common)){
         const gs=groups(grid,[b,a]);options.push({a,b,score:gs.reduce((v,g)=>v+score(g.cells,false)+(g.bonus?3.5:0),0)});
       }
       U.match3SwapPieces(masked,a,b);U.match3SwapPieces(grid,a,b);
     }
   }
   return options;
 }
 let reshuffles=0;
 for(let m=0;m<=100;m++){
   if(Object.values(remaining).every(x=>x===0))return {moves:m,reshuffles};
   let opts=choices();
   if(!opts.length){
     // approximate free recovery of non-frozen chips; preserve frozen slots
     for(let n=0;n<40&&!opts.length;n++){
       const fresh=U.match3CreateGrid(9,7,common,spec.mask);
       grid=grid.map((row,r)=>row.map((t,c)=>frozen(pos(r,c))?t:fresh[r][c]));
       if(groups().length)continue;
       opts=choices();
     }
     reshuffles++;
     if(!opts.length)return {moves:101,reshuffles};
   }
   opts.sort((a,b)=>b.score-a.score);
   const chosen=opts[Math.floor(Math.random()*Math.min(skill,opts.length))];
   if(chosen.b){U.match3SwapPieces(grid,chosen.a,chosen.b);settle([chosen.b,chosen.a]);}
   else {pop(chosen.a,true);settle();}
 }
 return {moves:101,reshuffles};
}
const n=Number(process.argv[3]||24);
const start=Number(process.argv[4]||1),end=Number(process.argv[5]||30);
for(let id=start;id<=end;id++){
 const spec=campaignLevel(id);validateLevel(spec);
 const samples=Array.from({length:n},(_,i)=>run(spec,Math.imul(id,2654435761)^Math.imul(i+1+Number(process.env.BALANCE_SEED_OFFSET||0),1597334677),3)).map(x=>x.moves).sort((a,b)=>a-b);
 const q=p=>samples[Math.min(n-1,Math.ceil(n*p)-1)];
 console.log(JSON.stringify({id,moves:spec.moves,hard:spec.hard,goals:spec.goals.map(g=>g.name+':'+g.count),hp:spec.obstacles.reduce((a,b)=>a+b.hp,0),win:samples.filter(s=>s<=spec.moves).length/n,p50:q(.5),p75:q(.75),p90:q(.9),max:samples.at(-1)}));
}
