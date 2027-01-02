// Original V4 visuals: pure geometry + real GameEffects methods, renderer doubles.
const assert=require('node:assert/strict'), fs=require('node:fs'), ts=require('typescript');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
require.extensions['.ts']=(m,f)=>m._compile(compile(fs.readFileSync(f,'utf8')),f);
const model=require('../src/ui/DestructionFxV2.ts'), legacy=require('../src/ui/TileBreak.ts');
const {retainInPlace}=require('../src/utils/performancePolicy.ts');
const f='src/ui/GameEffects.ts';
const source=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
const cls=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='GameEffects');
const names=['piece-dragon','piece-frog','piece-newt','piece-snake'];
let checks=0; const check=(v,m)=>{assert.ok(v,m);checks++;};
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
let reduced=false;
const bindings={...model,...legacy,retainInPlace, reducedEffects:()=>reduced, pieceArtScale:()=>0.95,
    Texture:{from:key=>key}, energyKey:k=>k, pieceColours:Object.fromEntries(names.map((n,i)=>[n,i])),
    effectLimits:{fragments:240,flights:16}, GOAL_FLIGHT_START_SCALE:.44,
    enhancedFeedbackAvailable:()=>true, matchCentres:groups=>groups.flat().slice(0,2)};
function method(name) {
    const m=cls.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);
    assert.ok(m,name);
    const code=(m.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':'')+'function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source);
    return new Function(...Object.keys(bindings),compile(code)+';return run;')(...Object.values(bindings));
}
for (const name of names) {
    check(model.supportsDestructionV2(name),'four real materials');
    const a=model.destructionPlan(name,'match',1,0,0,false,.3), b=model.destructionPlan(name,'impact',1,0,0,false,.3);
    eq(a.cuts.length,5,'five real material cuts');
    eq(b.cuts.length,3,'secondary impact remains subordinate');
    check(a.ring && a.glints===2 && !b.ring && !b.glints && b.flashOpacity<a.flashOpacity,'visual hierarchy');
    for (const mode of ['match','impact']) for (const seed of [0,.15,.37,.65,.99,1]) for (const combo of [1,2,5,100]) {
        const p=model.destructionPlan(name,mode,combo,0,0,false,seed);
        for(const cut of p.cuts) {
            check(cut.life>=218&&cut.life<=364&&cut.size>=.29&&cut.size<=.43,'compact readable cut');
            const start=model.localCutPose(cut,0,50), end=model.localCutPose(cut,cut.life,50);
            check(start.x===0&&start.y===0&&start.rotation===0&&start.alpha===1&&start.scale===1,'zero start displacement');
            check(end.alpha===0&&end.scale<1,'fully retired');
            const mid=model.localCutPose(cut,cut.life*.5,50);
            check(mid.alpha>0&&mid.alpha<1,'tail progressively retires');
            let prev=1;
            for(let t=0;t<=20;t++){
                const q=model.localCutPose(cut,cut.life*t/20,50);
                check(Object.values(q).every(Number.isFinite)&&q.alpha<=prev+1e-9&&q.alpha>=0,'finite monotone fade');
                // Each cut centre plus source offset and radius remains within one neighbouring cell.
                check(Math.abs(q.x)<18&&Math.abs(q.y)<18&&q.scale>=.72&&q.scale<=1,'local spatial bound');
                prev=q.alpha;
            }
            // In tile-normalized units, both smaller V4 and old tiles move consistently.
            const q=model.localCutPose(cut,100,35), r=model.localCutPose(cut,100,70);
            check(Math.abs(q.x*2-r.x)<1e-8&&Math.abs(q.y*2-r.y)<1e-8,'resolution-independent motion');
        }
    }
}
for(let load=0;load<=144;load++) for(const mode of ['match','impact']) {
    const p=model.destructionPlan(names[0],mode,4,load,load/3,false,.2);
    check(load+p.cuts.length<=144,'strict adaptive budget');
    const no=model.destructionPlan(names[0],mode,4,load,0,true,.2);
    check(no.cuts.length===0&&!no.ring&&!no.glints&&no.flashOpacity<=.25,'reduced motion is only a short light');
}
check(!model.destructionCascadeAccent(1,false,0).active&&!model.destructionCascadeAccent(3,false,30).active&&model.destructionCascadeAccent(5,false,0).centres===2,'cascade accent bounded');
check(model.destructionSeed(10,20,1,1)!==model.destructionSeed(10,20,1,2),'no repeated burst fan');

const point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
let epoch=1,allocated=0,recycled=0;
const h={game:{match3:{board:{tileSize:50,getAnimationEpoch:()=>epoch,getViewPositionByGridPosition:p=>({x:p.column*50,y:p.row*50})}}},
    fragments:[], softParticles:[], pulses:[], rockets:[], shards:[], beams:[], spritePool:[], destructionSerial:0,goalFlights:new Set(),
    fragmentLayer:{children:[],addChild(s){assert.ok(!s.parent);s.parent=this;this.children.push(s);}},
    takeSprite(texture){const s=this.spritePool.pop()??{id:++allocated,position:point(),scale:point(),anchor:point()};s.texture=texture;s.scale.set(1);s.alpha=1;s.rotation=0;return s;},
    recycleSprite(s){assert.ok(!this.spritePool.includes(s),'double release');if(s.parent){s.parent.children.splice(s.parent.children.indexOf(s),1);s.parent=undefined;}this.spritePool.push(s);recycled++;},
    rigidFragmentTexture(n,i,step){return '3d:'+n+':'+i+':'+step;},rigidFragmentOrigin(n,i){return legacy.tileFragmentAnchor(i);},
    rotateRigidFragment(){},soft(...args){this.softParticles.push({args,sprite:this.takeSprite('glow'),age:0,life:args[3],x:0,y:0,vx:0,vy:0,size:args[2],opacity:args[4],smoke:false});},
    pulse(...args){this.pulses.push({args,sprite:this.takeSprite('ring')});}
};
for(const n of ['breakTile','breakTileLocal','tickLocalCut','tickSprites','onPop','onMatch','releaseTransientSprites'])h[n]=method(n);
function data(name,row,column,overrides={}){return {piece:{name,scale:{x:.9},getGridPosition:()=>({row,column})},combo:1,isSpecial:false,formedBonus:false,absorbed:false,causedBySpecial:false,...overrides};}
(async()=>{
    await h.onPop(data(names[0],1,1));eq(h.fragments.length,5,'real ordinary pop invokes local fracture');
    check(h.fragments.every(f=>f.local&&f.sprite.texture.startsWith('3d:')&&f.life<365),'actual rigid textured fragments');
    eq([h.softParticles.length,h.pulses.length],[3,1],'real flash, microglints and wave');
    const before=h.fragments.length;
    await h.onPop(data(names[1],1,2,{formingBonus:true}));
    await h.onPop(data(names[2],1,3,{absorbed:true}));
    await h.onPop(data('special-blast',1,4,{isSpecial:true}));
    eq(h.fragments.length,before,'formation, absorption and bonus source do not falsely fracture');
    await h.onPop(data(names[1],2,2,{causedBySpecial:true}));eq(h.fragments.length,before+3,'actual bonus contact subordinate fragments');
    // Tick with a live next move: no delay or dependency on the display objects.
    const moving=h.fragments[0], oldX=moving.sprite.position.x;
    h.tickSprites(40,0,epoch);check(moving.sprite.position.x!==oldX,'real render tick advances independent cut');
    epoch++;h.tickSprites(1,0,epoch);eq(h.fragments.length,0,'stale epoch fragments immediately recycle');
    h.releaseTransientSprites();eq(h.fragmentLayer.children.length,0,'clear no remaining cut nodes');
    // Full 9 x 11 hit in the same frame, followed by a second cascade and reset.
    for(let pass=0;pass<18;pass++){
        for(let i=0;i<99;i++)await h.onPop(data(names[i%4],Math.floor(i/9),i%9,{causedBySpecial:pass%2===0,combo:5}));
        check(h.fragments.length<=144&&h.fragments.every(f=>f.local),'99 cells within strict cut budget');
        const end=h.fragments.length;
        for(let i=0;i<9;i++)await h.onPop(data(names[i%4],2,i,{combo:6}));
        check(h.fragments.length>=end&&h.fragments.length<=144,'new hits never evict another cell’s cut');
        for(let t=0;t<24;t++)h.tickSprites(16,0,epoch);
        eq(h.fragments.length,0,'all local cuts retire by 384ms under stress');
        h.releaseTransientSprites();eq(h.fragmentLayer.children.length,0,'no leaked nodes between cascades');
    }
    // Missing rigid atlas falls back to the existing same-material fragment art.
    h.rigidFragmentTexture=()=>undefined;
    await h.onPop(data(names[3],3,3));
    check(h.fragments.every(f=>f.sprite.texture.startsWith(names[3]+'-fragment-')),'approved material fallback');
    h.releaseTransientSprites();
    reduced=true;await h.onPop(data(names[2],0,0));eq(h.fragments.length,0,'reduced mode no flying cuts');
    eq(h.pulses.length,0,'reduced mode no pulse');
    h.releaseTransientSprites();
    check(allocated===h.spritePool.length&&recycled>=allocated,'all test sprite ownership returned once');
    check(fs.existsSync('public/adventure-crafted/field/chip-fragments-2502.webp'),'real shared 3D atlas shipped');
    for(const n of names)for(let i=0;i<5;i++)check(fs.existsSync('raw-assets/game{m}/game-atlas{tps}/'+n+'-fragment-'+i+'.png'),'real fallback cut asset');
    console.log('Destruction FX 2.0: '+checks+' checks — four 3D materials, compact ballistic pose, actual pop/tick/reset, 99-cell stress, reduced motion, formation/absorption exclusion and bounded reuse.');
})().catch(e=>{console.error(e);process.exitCode=1;});
