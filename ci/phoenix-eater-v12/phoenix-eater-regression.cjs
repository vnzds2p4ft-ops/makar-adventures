const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {PhoenixEaterVault,livePhoenixEaters,releaseEatenPhoenixes,canReleaseEatenPhoenixes}=require('../src/match3/PhoenixEaterState.ts');
const {ObstacleState}=require('../src/match3/ObstacleState.ts'),C=require('../src/match3/Campaign.ts');
const p=(row,column)=>({row,column}),a={...p(1,1),kind:'generator',hp:1},b={...p(1,4),kind:'generator',hp:1};
const items=livePhoenixEaters([a,b]);assert.equal(a.hp,1);assert.deepEqual(items.map(x=>[x.kind,x.hp]),[['phoenixEater',3],['phoenixEater',3]]);
const vault=new PhoenixEaterVault(),coral='special-snitch-green',aqua='special-snitch-gold';
assert.equal(vault.capture(items,p(0,1),'special-blast'),undefined);assert.equal(vault.capture(items,p(0,1),'special-row'),undefined);
assert.deepEqual(vault.capture(items,p(0,1),coral),p(1,1));assert.deepEqual(vault.capture(items,p(0,4),aqua),p(1,4));
assert.deepEqual(vault.capture(items,p(0,0),aqua),p(1,1));assert(!vault.hasPending());
const s=new ObstacleState();s.reset(items);assert(s.isFrozen(a));assert(!s.iceMatchable(a));
assert.equal(s.hit(p(1,0),true).damaged.length,0);
assert.equal(s.hit(p(1,0),false).damaged[0].hp,2);
assert.equal(s.hit(a,true).damaged[0].hp,1);
const dead=s.hit(a,true).destroyed[0];assert.equal(dead.kind,'phoenixEater');assert(!s.isFrozen(a));
vault.destroy(dead);vault.destroy(dead);assert(vault.hasPending());assert.equal(vault.peek(5).length,2);
const launches=[],impacts=[];let epoch=1;const grid=Array.from({length:5},()=>Array(6).fill(1));
const board={grid,commonTypes:[1],getAnimationEpoch:()=>epoch,getTypeByPosition:q=>grid[q.row][q.column],isProtectedBonus:q=>q.row===0&&q.column===0,
 targetPriority:(_t,q)=>q.row===3?100:0,flySnitch:async(name,origin,to)=>{launches.push({name,origin,to});return true;},
 popPiece:async(q,special)=>{assert(special);impacts.push(q);grid[q.row][q.column]=0;}};
(async()=>{
 assert(canReleaseEatenPhoenixes(board,vault,()=>true));
 await releaseEatenPhoenixes(board,vault,()=>true);
 assert.deepEqual(launches.map(x=>x.name).sort(),[coral,aqua].sort());assert.equal(new Set(impacts.map(JSON.stringify)).size,2);assert(impacts.every(q=>q.row===3));assert(!vault.hasPending());
 // Second eater stores its own bird, and the native release never invokes a new grid spawn.
 vault.destroy(b);await releaseEatenPhoenixes(board,vault,()=>true);assert.equal(launches.length,3);assert.deepEqual(launches[2].origin,p(1,4));
 for(let i=0;i<9;i++)vault.capture(items,p(0,1),i%2?aqua:coral);vault.destroy(a);
 await releaseEatenPhoenixes(board,vault,()=>false);assert(vault.hasPending());
 await releaseEatenPhoenixes(board,vault,()=>true);assert.equal(launches.length,12);assert(!vault.hasPending());
 vault.capture(items,p(0,1),coral);vault.destroy(a);vault.clear();assert(!vault.hasPending());
 let count=0;for(let i=1;i<=C.campaignSize;i++){const spec=C.campaignLevel(i),live=livePhoenixEaters(spec.obstacles);count+=live.filter(o=>o.kind==='phoenixEater').length;assert.equal(spec.obstacles.length,live.length);}
 assert(count>0);
 const root=path.join(__dirname,'..',process.argv.includes('--dist')?'dist':'public','adventure-crafted','phoenix-eater-v12');
 for(const n of ['closed','open','damaged','critical']){const bytes=fs.readFileSync(path.join(root,n+'.webp'));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(12,16).toString(),'VP8L');const bits=bytes.readUInt32LE(21);assert.equal((bits&0x3fff)+1,256);assert.equal(((bits>>>14)&0x3fff)+1,256);assert(bits&(1<<28));}
 console.log('Phoenix Eater 1.2 PASS: both colors only, nearest eater, private independent inventory, 3 HP, native distinct actual target impacts, bounded large volley, no repeat release, reset and four original matte textures.');
})().catch(e=>{console.error(e);process.exitCode=1;});
