/** Production V4 explosive display paths and exact footprint; renderer doubles, no FPS claims. */
const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript'),Module=require('node:module');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
require.extensions['.ts']=(m,f)=>m._compile(compile(fs.readFileSync(f,'utf8')),f);
const fx=require('../src/match3/BlastFxV2.ts'),clock=require('../src/match3/BombWaveMotion.ts');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);n++;};
const kinds=['bomb','tnt','bomb-bomb','bomb-tnt','tnt-tnt'],radii=[1,2,2,3,4];
for(let k=0;k<kinds.length;k++)for(const tile of [35,43,50])for(const reduced of [false,true])for(const load of [0,4,8,20]){
    const extent=radii[k]*Math.SQRT2,plan=fx.focusedBlastPlan(kinds[k],extent,load,reduced);
    const last=extent*clock.BOMB_WAVE_CELL_MS;
    check(plan.duration>=last+82&&plan.duration<=430,'short presentation through last real target');
    check(plan.core<=3.82&&plan.lobes<=8&&plan.sparks<=24,'bounded hot body and particle budget');
    if(reduced||load>=8)check(!plan.lobes&&!plan.sparks&&!plan.smoke,'crowded/reduced decor stays quiet');
    if(load>=4)check(!plan.smoke&&plan.lobes<=3&&plan.sparks<=6,'adaptive quality');
    for(const age of [0,10,30,45,64,90,130,180,last,plan.duration]){
        const p=fx.focusedBlastPose(age,tile,plan);
        check(Object.values(p).every(Number.isFinite)&&p.shockRadius<=tile*(extent+.22)+1e-8,'finite pressure envelope');
        check(p.coreSize<=tile*3.82+1e-8&&p.coreAlpha>=0&&p.coreAlpha<=1&&p.smokeAlpha<=.115,'local luminous mass');
        if(age===last)check(p.shockRadius>=extent*tile-1e-8&&p.shockAlpha>0,'front reaches actual corner on the damage clock');
        for(let i=0;i<plan.lobes;i++){
            const q=fx.focusedLobePose(age,tile,plan,i);
            check(q.alpha>=0&&q.alpha<=1&&Math.hypot(q.x,q.y)<tile*(plan.core*.29+.11),'bounded independent tongues');
        }
        for(let i=0;i<plan.sparks;i++){
            const q=fx.focusedEmberPose(age,tile,plan,i);
            check(Object.values(q).every(Number.isFinite)&&q.alpha>=0&&q.alpha<=1,'finite glowing embers');
        }
    }
    const p=fx.focusedBlastPose(plan.duration,tile,plan);
    check([p.coreAlpha,p.flashAlpha,p.haloAlpha,p.shockAlpha,p.secondAlpha,p.smokeAlpha].every(x=>x===0),'clean fade before disposal');
}
const b=fx.focusedBlastPlan('bomb',Math.SQRT2,0,false), t=fx.focusedBlastPlan('tnt',2*Math.SQRT2,0,false);
check(t.core>b.core*1.3&&t.heat>b.heat&&t.lobes>b.lobes&&t.sparks>b.sparks&&t.secondBand&&!b.secondBand,'TNT distinct larger pulse');
for(const kind of kinds){
    check(fx.blastNeighbourResponse(kind,1,2,false).amplitude>0&&fx.blastNeighbourResponse(kind,1,2,false).amplitude<=.185,'adjacent survivor only');
    eq(fx.blastNeighbourResponse(kind,1,2,false).delay,90,'unchanged pressure arrival');
    check(!fx.blastNeighbourResponse(kind,2,2,false).amplitude&&!fx.blastNeighbourResponse(kind,1,2,true).amplitude,'no distant/reduced-motion bounce');
}
const pt=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
let nodes=[],peak=0,reduced=false;
class Container{
    constructor(){this.children=[];this.position=pt();this.scale=pt();this.alpha=1;this.destroyed=false;nodes.push(this);}
    addChild(...cs){for(const c of cs){c.parent?.removeChild(c);this.children.push(c);c.parent=this;}peak=Math.max(peak,stage.children.length);return cs[0];}
    removeChild(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);c.parent=undefined;}
    destroy(options){assert.ok(!this.destroyed,'no double release');this.destroyed=true;this.parent?.removeChild(this);if(options?.children)for(const c of [...this.children])c.destroy(options);}
    toLocal(p){return p;}toGlobal(p){return p;}
}
class Sprite extends Container{constructor(key){super();this.texture=key;}}
class Graphics extends Container{constructor(){super();this.commands=[];}clear(){this.commands=[];return this;}}
for(const k of ['rect','fill','circle','stroke','moveTo','lineTo'])Graphics.prototype[k]=function(...a){this.commands.push([k,...a]);return this;};
const stage=new Container(),app={stage};
const load=Module._load;
Module._load=function(r,p,m){
    if(r==='pixi.js')return {Container,Graphics};
    if(r==='../main')return {app};
    if(r==='../ui/BonusEnergyVfx')return {energySprite:k=>new Sprite(k),energyFrame:()=>undefined};
    if(r==='../ui/PremiumEffects')return {reducedEffects:()=>reduced};
    return load.call(this,r,p,m);
};
const {playBombBurst}=require('../src/match3/MatteBombVfx.ts');
const cell=(row,column)=>({row,column}),key=p=>p.row+':'+p.column;
const flush=async()=>{for(let i=0;i<100;i++)await Promise.resolve();};
function fixture(){
    let epoch=1;
    const board={rows:11,columns:9,tileSize:43,grid:Array.from({length:11},()=>Array(9).fill(1)),
        match3:new Container(),getAnimationEpoch:()=>epoch,getSpecialFrameDelta:()=>16,
        getViewPositionByGridPosition:p=>({x:40+43*p.column,y:210+43*p.row}),
        waitForSpecial:async(_,e)=>{await Promise.resolve();return e===epoch;},cancel(){epoch++;}};
    return board;
}
function targets(origin,r){
    const cells=[];
    for(let dr=-r;dr<=r;dr++)for(let dc=-r;dc<=r;dc++)if(dr||dc)cells.push(cell(origin.row+dr,origin.column+dc));
    return cells;
}
function gameEffectsMethod(name,bindings){
    const f='src/ui/GameEffects.ts',ast=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true),
        m=ast.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='GameEffects').members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(ast)===name);
    return new Function(...Object.keys(bindings),compile('function run('+m.parameters.map(p=>p.getText(ast)).join(',')+') '+m.body.getText(ast))+';return run;')(...Object.values(bindings));
}
(async()=>{
    for(let k=0;k<kinds.length;k++)for(const origin of [cell(5,4),cell(0,0)]){
        const board=fixture(),list=targets(origin,radii[k]);const hole=origin.row===0?cell(0,1):cell(5,5);
        board.grid[hole.row][hole.column]=-1;
        list.push({...list[0]});
        const result=playBombBurst(board,origin,list,kinds[k]);
        eq(result,undefined,'real blast returns immediately; no gameplay promise');
        eq(stage.children.length,1,'one coherent ignition');
        const layer=stage.children[0],content=layer.children[0],mask=layer.children[1];
        check(content.mask===mask&&mask instanceof Graphics,'actual renderer masks entire visual footprint');
        const rects=mask.commands.filter(x=>x[0]==='rect');
        const expected=new Set([origin,...list].filter(p=>p.row>=0&&p.column>=0&&p.row<11&&p.column<9&&board.grid[p.row][p.column]!==-1).map(key));
        eq(rects.length,expected.size,'exact valid mask, no duplicate/outside/hole');
        for(const [,x,y,w,h] of rects){
            const p=cell(origin.row+Math.round((y+h/2)/43),origin.column+Math.round((x+w/2)/43));
            check(expected.has(key(p))&&w===43&&h===43,'mask cell matches real coordinate');
        }
        eq(content.children.filter(x=>x.texture==='fire').length,1,'single coherent fire core');
        check(content.children.find(x=>x.texture==='fire').alpha>0,'actual first frame hot');
        await flush();eq(stage.children.length,0,'all transient mask and layers cleaned');
        check(layer.destroyed&&mask.destroyed&&content.destroyed,'owned clip tree retired');
    }
    const busy=fixture(),origin=cell(5,4);let release=[];
    busy.waitForSpecial=()=>new Promise(r=>release.push(r));
    for(let i=0;i<12;i++)playBombBurst(busy,origin,targets(origin,i%2?2:1),i%2?'tnt':'bomb');
    eq(stage.children.length,12,'all simultaneous ignitions start without serial wait');
    const roots=[...stage.children];
    const fronts=roots.map(layer=>layer.children[0].children.find(x=>!(x instanceof Sprite)&&!(x instanceof Graphics)));
    eq(fronts.map(x=>x.children.length),[4,6,4,6,3,3,3,3,0,0,0,0],'decorative load degrades predictably');
    check(roots.slice(4).every(l=>!l.children[0].children.some(x=>x.texture==='smoke')),'crowded board no smoke');
    for(let i=0;i<8;i++){const pending=release;release=[];pending.forEach(r=>r(true));await Promise.resolve();await Promise.resolve();}
    busy.cancel();release.forEach(r=>r(false));await flush();
    eq(stage.children.length,0,'all simultaneous roots released on epoch');
    reduced=true;const br=fixture();
    playBombBurst(br,origin,targets(origin,2),'tnt');
    check(!stage.children[0].children[0].children.some(x=>x.texture==='smoke'),'reduced mode no lingering smoke');
    await flush();eq(stage.children.length,0,'reduced root cleared');reduced=false;
    // Real GameEffects dispatcher: only adjacent idle survivors respond; no
    // full-board shove or animation dependence on the compact fire.
    const effects=gameEffectsMethod('specialVisual',{...fx,playBombBurst:(...a)=>calls.push(a),reducedEffects:()=>reduced,enhancedFeedbackAvailable:()=>true});
    const calls=[],waves=[],bo=fixture();
    bo.getTypeByPosition=p=>bo.grid[p.row]?.[p.column]??0;
    bo.pieces=[cell(5,5),cell(5,6),cell(5,8),cell(6,6),cell(4,6)].map((p,i)=>({getGridPosition:()=>p,isLocked:()=>i===4,receiveBlastWave:(...args)=>waves.push({p,...{args}})}));
    const ctx={game:{match3:{board:bo}},shakePower:0,shakeAge:0};
    effects.call(ctx,'special-blast',origin,targets(origin,1),false);
    eq(waves.map(x=>key(x.p)),['5:6','6:6'],'only adjacent stable surviving cells receive impulse');
    check(waves.every(x=>x.args[1]<=43*.115&&x.args[0]===Math.hypot(x.p.row-origin.row,x.p.column-origin.column)*45),'gentle local push on real radial clock');
    eq(calls[0][3],'bomb','actual dispatch retains profile');
    eq(ctx.shakePower,.85,'subtle camera impulse');
    for(const [name,kind] of [['special-tnt','tnt'],['special-combo-bomb-bomb','bomb-bomb'],['special-combo-tnt-bomb','bomb-tnt'],['special-combo-tnt-tnt','tnt-tnt']]){
        effects.call(ctx,name,origin,targets(origin,2),false);eq(calls.at(-1)[3],kind,'distinct profile dispatch');
    }
    check(ctx.shakePower<=2.15,'compound shake bounded');
    reduced=true;waves.length=0;ctx.shakePower=0;effects.call(ctx,'special-tnt',origin,targets(origin,2),false);
    eq(waves.length,0,'reduced-motion survivor no shove');eq(ctx.shakePower,0,'reduced no camera shake');
    check(peak<=12,'finite peak layer count under simultaneous effects');
    console.log('Bonus FX 2.0 / blast: '+n+' checks — five original profiles, exact masked targets, real pressure clock, local survivor impulse, reduced motion, 12 simultaneous ignitions and epoch cleanup.');
})().catch(e=>{console.error(e);process.exitCode=1});
