const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
require.extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const {planVictoryCharges,runVictoryFinale26}=require('../src/match3/VictoryFinale26.ts');
const util=require('../src/match3/Match3Utility.ts');
const types={1:'piece-dragon',2:'piece-frog',8:'special-blast',9:'special-row',10:'special-column',11:'special-tnt',12:'special-colour'};
const available=[8,9,10,11,12],p=(row,column)=>({row,column}),key=c=>c.row+':'+c.column;
let checks=0;const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++},ok=(v,msg)=>{assert.ok(v,msg);checks++};
function method(file,cls,name,bindings={}){
 const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const c=ast.statements.find(s=>ts.isClassDeclaration(s)&&s.name?.text===cls),m=c.members.find(s=>ts.isMethodDeclaration(s)&&s.name.getText(ast)===name);
 const async=m.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':'';
 return new Function(...Object.keys(bindings),transpile(async+'function run('+m.parameters.map(p=>p.getText(ast)).join(',')+') '+m.body.getText(ast))+';return run;')(...Object.values(bindings));
}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const cells=Array.from({length:63},(_,i)=>p(Math.floor(i/7),i%7));
for(const max of [0,1,2,4,12,31,63])for(const moves of [0,1,2,5,17,35,63,80])for(let seed=0;seed<8;seed++){
 const free=cells.slice(0,max),plan=planVictoryCharges(moves,free,cells,types,available,rng(seed));
 eq(plan.length,moves);eq(plan.filter(c=>!c.virtual).length,Math.min(max,moves));
 eq(new Set(plan.filter(c=>!c.virtual).map(c=>key(c.cell))).size,Math.min(moves,max));
 for(const c of plan){ok(available.includes(c.type));ok(cells.some(a=>key(a)===key(c.cell)));if(!c.virtual)ok(free.some(a=>key(a)===key(c.cell)));}
}
eq(planVictoryCharges(-3,cells,cells,types,available).length,0);
eq(planVictoryCharges(NaN,cells,cells,types,available).length,0);
eq(planVictoryCharges(4,cells,[],types,available).length,0);
const filtered=planVictoryCharges(2,[p(100,100),cells[1],cells[1]],cells,types,available,()=>.4);
eq(filtered.filter(c=>!c.virtual).map(c=>key(c.cell)),[key(cells[1])]);
function fixture(moves,free=12,opts={}){
 let live=true,settled=0,launched=0,done=0,activeWaves=0,high=0;
 const events=[],stored=new Map([[key(cells[60]),cells[60]],[key(cells[61]),cells[61]]]),fired=new Set();
 const plan=planVictoryCharges(moves,cells.slice(0,free),cells,types,available,()=>.5);
 const board={active:()=>live,wait:async()=>{if(opts.cancelWait){live=false;return false;}return live;},countdown:left=>events.push(['count',left]),launch:async c=>{
  launched++;events.push(['flight',key(c.cell),c.virtual]);await Promise.resolve();done++;
  if(opts.cancelFlight)live=false;
  if(c.virtual||opts.failure&&launched===1)return false;
  stored.set(key(c.cell),c.cell);return true;
 },specials:()=>[...stored.values()],playable:c=>stored.has(key(c))&&(!opts.held||key(c)!==key(cells[61])||fired.size>0),activate:async c=>{
  ok(done===moves,'every countdown flight lands before first activation');
  ok(stored.delete(key(c)),'only a live actual bonus fires');ok(!fired.has(key(c)));fired.add(key(c));events.push(['fire',key(c)]);activeWaves++;high=Math.max(high,activeWaves);
  if(opts.chain){const [k]=stored.keys();if(k){stored.delete(k);fired.add(k);events.push(['chain',k]);}}
  await Promise.resolve();activeWaves--;if(opts.cancelActivate)live=false;
 },detonate:async c=>{ok(done===moves);events.push(['virtual',key(c.cell)]);},settle:async()=>{settled++;events.push(['settle']);}};
 return {board,plan,events,stored,fired,result:()=>({settled,launched,done,high})};
}
async function main(){
 for(const moves of [0,1,5,12,35,63,80])for(const free of [0,1,7,35])for(const chain of [false,true]){
  const f=fixture(moves,free,{chain,held:true});await runVictoryFinale26(f.board,moves,f.plan);
  eq(f.events.filter(e=>e[0]==='count').map(e=>e[1]),Array.from({length:moves},(_,i)=>moves-1-i));
  eq(f.events.filter(e=>e[0]==='flight').length,moves);eq(f.events.filter(e=>e[0]==='virtual').length,Math.max(0,moves-free));
  eq(f.fired.size,2+Math.min(moves,free));eq(f.stored.size,0);eq(f.result().settled,1);ok(f.result().high<=16);
 }
 // Every countdown is readable, last landing has an anticipation beat, and
 // the entire ordinary volley starts before the first animation resolves.
 {
  const f=fixture(5,5),pending=[],waits=[];
  f.board.wait=async ms=>{waits.push(ms);return true;};
  f.board.activate=c=>{ok(f.stored.delete(key(c)));pending.push(key(c));return new Promise(resolve=>{
    if(release.length===0) setTimeout(()=>{if(!firstWave)firstWave=pending.length;while(release.length)release.shift()();},0);
    release.push(resolve);
  });};
  const release=[];let firstWave=0;
  await runVictoryFinale26(f.board,5,f.plan);
  eq(firstWave,7);eq(waits.slice(0,5),[225,225,225,225,340]);eq(waits.slice(5),[30]);eq(f.result().settled,1);
 }
 const f=fixture(8,7,{failure:true});await runVictoryFinale26(f.board,8,f.plan);eq(f.events.filter(x=>x[0]==='virtual').length,2,'failed physical placement also gets one payload');
 for (const option of ['cancelFlight','cancelWait','cancelActivate']){
  const f=fixture(5,5,{[option]:true});await runVictoryFinale26(f.board,5,f.plan);eq(f.result().settled,0,'cancelled attempt never refills');
  if(option!=='cancelActivate')eq(f.fired.size,0,'no activation after cancellation during placement');
 }
 const held=fixture(0,0);
 const heldCell=cells[61],normal=held.board.playable;
 held.board.playable=c=>key(c)!==key(heldCell)&&normal(c);
 held.board.held=c=>held.stored.has(key(c))&&key(c)===key(heldCell);
 held.board.activateHeld=async c=>{ok(held.stored.delete(key(c)));held.fired.add(key(c));held.events.push(['held',key(c)]);};
 await runVictoryFinale26(held.board,0,[]);eq(held.fired.size,2);eq(held.events.filter(x=>x[0]==='held').length,1);eq(held.result().settled,1);
 // Actual held-release method: remove just the special and invoke the real
 // handler contract; no source obstacle hit, ordinary pop event or duplicated payload.
 const release=method('src/match3/Match3Board.ts','Match3Board','popFinaleHeldBonus',{...util});
 for(const cancel of [false,true]){
  const heldPosition=p(0,0),fixtureGrid=[[8]],events=[];
  const board={grid:fixtureGrid,animationEpoch:1,getTypeByPosition:()=>fixtureGrid[0][0],isFrozen:()=>true,isProtectedBonus:()=>false,
   getPieceByPosition:()=>piece,disposePiece:()=>events.push('dispose'),onCellHit:()=>{throw Error('source blocker credit');},
   match3:{special:{isSpecial:t=>t===8,trigger:async(t,c)=>{eq(t,8);eq(c,heldPosition);events.push('fire');}}}};
  const piece={animateCharge:async()=>{events.push('charge');if(cancel)board.animationEpoch++;}};
  await release.call(board,heldPosition);if(!cancel)await release.call(board,heldPosition);
  if(cancel){eq(fixtureGrid[0][0],8);ok(!events.includes('fire'));}else {eq(fixtureGrid[0][0],0);eq(events,['charge','dispose','fire']);}
 }
 const none={active:()=>true,wait:async()=>true,countdown:()=>{},launch:async()=>false,specials:()=>[],playable:()=>false,activate:async()=>{throw Error('no bonus')},detonate:async()=>{throw Error('no payload')},settle:async()=>{throw Error('no refill')}};
 await runVictoryFinale26(none,0,[]);
 // Execute actual process entry with a controlled board and verify no match
 // formation/ordinary match processing or repeat rewards; only ordinary refill.
 const celebrate=method('src/match3/Match3Process.ts','Match3Process','celebrateVictory',{...util,planVictoryCharges,runVictoryFinale26});
 const grid=[[1,1,-1,8],[1,1,1,1]], pieces=new Map(),countdown=[],events=[];
 for(let r=0;r<grid.length;r++)for(let c=0;c<grid[r].length;c++)if(grid[r][c]>0)pieces.set(key(p(r,c)),{getGridPosition:()=>p(r,c),isLocked:()=>false});
 const frozen=c=>key(c)==='1:1',protectedCell=c=>key(c)==='1:2';
 const board={grid,typesMap:types,commonTypes:[1,2],getAnimationEpoch:()=>1,getTypeByPosition:c=>grid[c.row]?.[c.column]||0,isFrozen:frozen,isProtectedBonus:protectedCell,getPieceByPosition:c=>pieces.get(key(c)),get pieces(){return [...pieces.values()]},waitForSpecial:async()=>true,
  spawnPiece:async(c,t,fromMatch,origin)=>{ok(!fromMatch&&origin===undefined,'real bonus grows at impact without a second HUD flight');ok(events.at(-1)?.[0]==='impact');ok(!frozen(c)&&!protectedCell(c)&&grid[c.row][c.column]===1,'replaces only ordinary free chips');grid[c.row][c.column]=t;events.push(['spawn',key(c)]);},
  popPiece:async c=>{ok(events.filter(e=>e[0]==='spawn').length===4,'all physical charges before popping');ok(grid[c.row][c.column]>=8);grid[c.row][c.column]=0;events.push(['fire',key(c)]);}};
 const process={match3:{board,special:{specialTypes:available,isSpecial:t=>available.includes(t),trigger:async(t,c)=>events.push(['virtual',t,key(c)])}},
  applyGravity:async()=>events.push(['gravity']),refillGrid:async()=>events.push(['refill']),
  processRegularMatches(){throw Error('post-win match')},processSpecialMatches(){throw Error('post-win bonus creation')}};
 await celebrate.call(process,()=>true,7,n=>countdown.push(n),async (c,live,land)=>{ok(live());events.push(['impact',key(c.cell)]);if(c.virtual)events.push(['overflowFlight',key(c.cell)]);return await land();});
 eq(countdown,[6,5,4,3,2,1,0]);eq(events.filter(e=>e[0]==='spawn').length,4);eq(events.filter(e=>e[0]==='impact').length,7);eq(events.filter(e=>e[0]==='overflowFlight').length,3);eq(events.filter(e=>e[0]==='virtual').length,3);eq(events.filter(e=>e[0]==='fire').length,5);eq(events.slice(-2).map(e=>e[0]),['gravity','refill']);
 eq(grid[0][2],-1);eq(grid[1][1],1);eq(grid[1][2],1);
 const screen=fs.readFileSync('src/screens/GameScreen.ts','utf8'),src=fs.readFileSync('src/match3/Match3Process.ts','utf8');
 ok(screen.includes('this.movesLabel.text = this.finaleMoves ?? this.level.moves'));
 ok(screen.indexOf('economy.finish(this.attempt')<screen.indexOf('void this.showVictory(spec.id'),'persist win first');
 ok(screen.includes('this.finaleMoves = undefined'),'reset countdown on cancellation/hide');
 ok(screen.includes('private async flyFinaleCharge')&&/reveal\s*=\s*land\(\)/.test(screen)&&/fx\.destroy\(\);\s*art\?\.destroy\(\)/.test(screen),'comet impact and real local reveal; cleanup');
 const body=src.slice(src.indexOf('public async celebrateVictory('),src.indexOf('/** A forming bonus holds only'));
 ok(!/processSpecialMatches|processRegularMatches|onMove\?\.|runProcessRound/.test(body),'no post-win cascades or move spending');
 ok(/await this\.applyGravity\(\);\s*if \(active\(\)\) await this\.refillGrid\(\)/.test(body),'one sequential common refill');
 console.log('AC.26: '+checks+' assertions — countdown, distinct landings, overflow, chain deduplication, cancellation, actual process, no post-win combinations or move spending.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
