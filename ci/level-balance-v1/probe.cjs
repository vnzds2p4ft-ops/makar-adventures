// Offline V1 screening, not a browser replay. The actual catalog, grouped
// matches, obstacle models, goal credits and grid rules are used. Bonus
// footprints and sequential device effects below are deliberately simplified.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{stripTypeScriptTypes}=require('node:module');
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(__dirname,'../../puzzling-potions');
const src=path.join(root,'src/match3');
// In the real build, use TypeScript's own module resolution and imports instead
// of removing imports. Later obstacle overlays share obstacleRule() across
// modules, which the recovered lightweight fixture alone does not exercise.
const projectRequire=require('node:module').createRequire(path.join(root,'package.json'));
let ts;
try{ts=projectRequire('typescript');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
if(ts)require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,f);
function runtimeModule(name){return ts?projectRequire(path.join(src,name+'.ts')):undefined;}
function load(name,bindings={}){
 if(ts)return runtimeModule(name);

 const raw=fs.readFileSync(path.join(src,name+'.ts'),'utf8');
 const exports=[...raw.matchAll(/^export\s+(?:const|let|class|function)\s+(\w+)/gm)].map(m=>m[1]);
 const source=raw.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(bindings),stripTypeScriptTypes(source,{mode:'transform'})+'\nreturn {'+exports.join(',')+'};')(...Object.values(bindings));
}
const D=load('BoardDevices'),S=load('ObstacleState',D),B=load('BoardShape'),Cfg=load('Match3Config'),U=load('Match3Utility'),B217=load('CampaignBalance217'),C200=load('Campaign200',{...B,...Cfg}),C=load('Campaign',{...D,...S,...B,...Cfg,...C200,...B217}),R=load('ObstacleRules2508'),F=load('ObstacleField2508',R),P=load('ObstaclePreview2509',F),O=load('ObstacleCampaign',{...F,...P});
const types=[1,2,3,4],names=['',...Cfg.campaignTileNames,'special-row','special-column','special-blast','special-colour','special-snitch-green','special-snitch-gold','special-tnt'];
const all=Array.from({length:63},(_,i)=>({row:i/7|0,column:i%7}));
const key=p=>p.row*7+p.column,dist=(a,b)=>Math.abs(a.row-b.row)+Math.abs(a.column-b.column);
const valid=p=>p.row>=0&&p.row<9&&p.column>=0&&p.column<7;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
function definition(id){
 const s=C.campaignLevel(id);C.validateLevel(s);
 const e=O.campaignObstacleEncounter(id,s.hard);
 return e?{...s,mask:undefined,moves:e.moves,goals:e.goals,obstacles:[],encounter:e}:s;
}
function play(spec,seed,policy,cap){
 const old=Math.random;Math.random=rng(seed);const decide=rng(seed^0x5e2f8a79);
 try{
  const legacy=new S.ObstacleState();legacy.reset(spec.obstacles);
  const field=new F.ObstacleField2508(valid);field.reset(spec.encounter?.items??[]);
  let grid=U.match3CreateGrid(9,7,types,spec.mask),sequence=0,used=0,reshuffles=0,maxCascade=0,openings=0;
  const coords=all.filter(p=>U.match3IsValidPosition(grid,p));
  const pairs=coords.flatMap(a=>[{row:a.row+1,column:a.column},{row:a.row,column:a.column+1}].filter(b=>U.match3IsValidPosition(grid,b)).map(b=>[a,b]));
  const remaining=Object.fromEntries(spec.goals.map(g=>[g.name,g.count]));
  const needs=n=>remaining[n]>0,collect=n=>{if(needs(n))remaining[n]--};
  const get=p=>grid[p.row]?.[p.column]??0;
  const held=p=>legacy.isFrozen(p)||field.isHeld(p,get(p)>4)||field.isBlocked(p);
  const blocked=p=>held(p)&&!legacy.iceMatchable(p)&&!field.isMatchableCover(p);
  const groups=(preferred=[])=>U.match3GetGroups(grid,types,preferred,3,blocked,p=>!held(p));
  const useful=o=>needs('obstacle-'+o.kind)||(o.kind==='key'&&legacy.cells.some(l=>['lock','colorLock'].includes(l.kind)&&needs('obstacle-'+l.kind)));
  const usefulV=o=>needs(P.v2Goal(F.seekerGoalKind(o.kind)))||(o.kind==='treasuryKey'&&needs(P.v2Goal('treasury')))||(o.kind==='seekerBird'&&field.snapshot().some(x=>needs(P.v2Goal(F.seekerGoalKind(x.kind)))));
  function score(ps,special,color,obstacles){
   let value=ps.reduce((sum,p)=>sum+.18+(!held(p)&&needs(names[get(p)])?1.1:0),0);
   for(const o of legacy.cells)if(useful(o)&&ps.some(p=>S.obstacleAcceptsHit(o.kind,dist(o,p),special)))value+=5;
   const colorName=F.fieldColorForChip(names[color]);
   for(const o of obstacles){
    if(!usefulV(o))continue;
    const ds=ps.map(p=>dist(p,o)),near=ds.includes(1),direct=ds.includes(0);
    if(o.kind==='magicWater'){if(!special&&direct)value+=ps.length*2;continue;}
    if(o.kind==='atlantisHeart'){if(!special&&F.heartRunes(o).some(r=>!r.charged&&ps.some(p=>dist(p,r.cell)===0)))value+=8;continue;}
    if(o.kind==='treasury')continue;
    if(o.kind==='seeds'||o.kind==='fruitVine'){if(o.value===3?direct:!special&&near)value+=6;continue;}
    if(o.kind==='pairedRune'&&(special||o.value!==1))continue;
    if(o.kind==='sandAmphoraFill'&&special)continue;
    if(o.color&&(!special||['parrot','magicCrystal','prismCrystal'].includes(o.kind))&&(special||colorName!==o.color))continue;
    if(R.acceptsObstacleImpact(o.kind,Math.min(...ds),special)||(!special&&near&&R.acceptsObstacleImpact(o.kind,1,false)))value+=5.5;
   }
   return value;
  }
  function targets(p,t){
   if(t===5)return coords.filter(q=>q.row===p.row);
   if(t===6)return coords.filter(q=>q.column===p.column);
   if(t===7||t===11){const r=t===7?1:2;return coords.filter(q=>Math.abs(q.row-p.row)<=r&&Math.abs(q.column-p.column)<=r);}
   const items=field.snapshot();
   if(t===8){const c=types.map(t=>[t,score(coords.filter(q=>get(q)===t),true,t,items)]).sort((a,b)=>b[1]-a[1])[0][0];return coords.filter(q=>get(q)===c);}
   const cross=coords.filter(q=>dist(p,q)<=1), other=coords.filter(q=>dist(p,q)>1).sort((a,b)=>score([b],true,0,items)-score([a],true,0,items));return [...cross,...other.slice(0,t===10?2:1)];
  }
  const queued=[];
  function changes(cs){
   for(const c of cs){
    const goal=P.creditedGoal(c);if(goal)collect(goal);
    if(['beam','storm','shock','lightning','refract'].includes(c.action)){
     const cells=c.action==='beam'&&c.direction?F.fieldRay(c.cell,c.direction,valid):F.strikeCells({...c.cell,kind:c.kind},valid);
     if(cells.length)queued.push(cells);
    }
    if(c.action==='absorb'&&get(c.cell)>0&&!held(c.cell))grid[c.cell.row][c.cell.column]=0;
   }
  }
  function remove(ps,special,color,origin,device=false){
   const unique=[...new Map(ps.map(p=>[key(p),p])).values()].filter(p=>get(p)>0);
   const frozen=new Set(unique.filter(held).map(key)),batch=new Set();
   if(spec.encounter)changes(field.apply({id:String(++sequence),type:special?'bonus':'match',cells:unique,color:F.fieldColorForChip(names[color]),origin,confirmedSpecial:special,device}));
   const bonuses=[];
   for(const p of unique){
    const t=get(p);if(!t)continue;
    for(const o of legacy.hit(p,special,batch).destroyed)collect('obstacle-'+o.kind);
    if(frozen.has(key(p)))continue;
    grid[p.row][p.column]=0;
    if(t<=4)collect(names[t]);else bonuses.push([p,t]);
   }
   for(const [p,t] of bonuses)remove(targets(p,t),true,0,p);
  }
  function settle(preferred=[]){
   for(let round=0;round<70;round++){
    const gs=groups(preferred);preferred=[];
    for(const g of gs){
     const type=get(g.cells[0]),at=[g.at,...g.cells].find(p=>!held(p));remove(g.cells,false,type);
     if(g.bonus&&at&&!held(at)&&get(at)===0){let bonus=names.indexOf(g.bonus);if(bonus===5||bonus===6)bonus=Math.random()<.5?5:6;if(bonus>4)grid[at.row][at.column]=bonus;}
    }
    for(let n=0;queued.length&&n<32;n++)remove(queued.shift(),true,0,undefined,true);
    queued.length=0;
    U.match3ApplyGravity(grid,undefined,held,p=>legacy.gravityBypass(p));U.match3FillUp(grid,types);
    if(!groups().length){maxCascade=Math.max(maxCascade,round+1);return true;}
   }return false;
  }
  function local(p){
   if(blocked(p))return false;const t=get(p);if(t<=0||t>4)return false;
   const eq=q=>get(q)===t&&!blocked(q);
   for(const [dr,dc] of [[1,0],[0,1]]){let n=1;for(const s of [-1,1])for(let i=1;i<=2;i++){if(!eq({row:p.row+s*i*dr,column:p.column+s*i*dc}))break;n++;}if(n>=3)return true;}
   for(const dr of [-1,1])for(const dc of [-1,1])if(eq({row:p.row+dr,column:p.column})&&eq({row:p.row,column:p.column+dc})&&eq({row:p.row+dr,column:p.column+dc}))return true;return false;
  }
  function choices(){
   const opts=[],items=field.snapshot();
   for(const p of coords){const t=get(p);if(t>4&&!held(p)&&!field.hasTrap(p))opts.push({p,t,score:score(targets(p,t),true,0,items)+1});}
   for(const [a,b] of pairs){
    const x=get(a),y=get(b);if(x<=0||y<=0||x===y||held(a)||held(b))continue;
    if(x>4||y>4){if(x>4&&y>4)continue;const p=x>4?b:a,t=x>4?x:y;if(field.hasTrap(p))continue;opts.push({a,b,p,t,score:score(targets(p,t),true,0,items)+.9});continue;}
    U.match3SwapPieces(grid,a,b);
    if(local(a)||local(b)){const gs=groups([b,a]);if(gs.length)opts.push({a,b,score:gs.reduce((s,g)=>s+score(g.cells,false,get(g.cells[0]),items)+(g.bonus?(policy==='skilled'?4.5:3):0),0)});}
    U.match3SwapPieces(grid,a,b);
   }return opts.sort((a,b)=>b.score-a.score);
  }
  const won=()=>Object.values(remaining).every(n=>n===0);
  function result(status){return {status,used,remaining:Object.values(remaining).reduce((s,x)=>s+x,0),openings,reshuffles,maxCascade};}
  for(;used<cap;){
   if(won())return result('win');
   let opts=choices();
   if(!used)openings=opts.length;
   for(let attempt=0;!opts.length&&attempt<25;attempt++){
    const fresh=U.match3CreateGrid(9,7,types,spec.mask);
    grid=grid.map((row,r)=>row.map((t,c)=>held({row:r,column:c})?t:fresh[r][c]));
    if(!groups().length)opts=choices();reshuffles++;
   }
   if(!opts.length)return result('unresolved');
   const top=opts.filter(o=>o.score>=opts[0].score*.60).slice(0,4);
   const choice=policy==='skilled'?opts[0]:top[Math.floor(decide()*top.length)];
   used++;
   if(choice.a)U.match3SwapPieces(grid,choice.a,choice.b);
   if(choice.t)remove([choice.p],true,0,choice.p);
   if(!settle(choice.a?[choice.b,choice.a]:[]))return result('unresolved');
   if(won())return result('win');
   if(spec.encounter){
    for(const o of field.readySeekers()){
     const target=field.seekerTarget(o,k=>needs(P.v2Goal(k)),()=>true);
     if(target)changes(field.completeSeeker(o,target));
    }
    changes(field.advanceTurtles((a,b)=>valid(b)&&get(b)>0&&!held(b)));
    changes(field.advanceHazards(p=>get(p)>4,p=>get(p)>0&&get(p)<=4&&!held(p)));
    changes(field.advanceRegeneration());changes(field.advanceCamouflage());
    if(!settle())return result('unresolved');
   } else legacy.spreadHoney(9,7,p=>U.match3IsValidPosition(grid,p),()=>true,p=>get(p)>0&&!held(p));
  }
  return result(won()?'win':'cap');
 }finally{Math.random=old;}
}
function main(){
 const first=+(process.env.FIRST||1),last=+(process.env.LAST||200),n=+(process.env.TRIALS||6),offset=+(process.env.SEED_OFFSET||240100),cap=+(process.env.CAP||65);
 const plan=process.env.PLAN?new Map(JSON.parse(fs.readFileSync(process.env.PLAN,'utf8')).map(r=>[r.id,r])):undefined;
 const data=[];
 for(let id=first;id<=last;id++){
  const original=definition(id), proposed=plan?.get(id);
  const d=proposed?{...original,moves:proposed.moves,goals:proposed.goals}:original;const rows=[];
  for(const policy of ['skilled','casual'])for(let i=0;i<n;i++)rows.push({policy,...play(d,(Math.imul(id,100003)+offset+i+(policy==='casual'?362437:17))>>>0,policy,cap)});
  data.push({id,hard:d.hard,moves:d.moves,goals:d.goals,mode:d.encounter?.mode??null,intro:!!d.encounter?.intro,mixed:!!d.encounter?.mixed,items:d.encounter?.items??d.obstacles,mask:d.mask??null,baseHash:hash(C.campaignLevel(id)),rows});
  if(id%10===0)console.log(id,rows.filter(r=>r.status==='win').length+'/'+rows.length);
 }
 fs.writeFileSync(process.env.OUTPUT||'level-balance-probe.json',JSON.stringify({first,last,trials:n,offset,cap,data},null,2)+'\n');
}
if(require.main===module)main();
module.exports={definition,play,hash,C,F,O,P,runtimeModule};
