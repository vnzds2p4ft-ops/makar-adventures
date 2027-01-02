// Actual original spear renderer and combo ownership with renderer doubles.
const fs=require('node:fs'),assert=require('node:assert/strict'),Module=require('node:module'),ts=require('typescript');
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
require.extensions['.ts']=(m,f)=>m._compile(compile(fs.readFileSync(f,'utf8')),f);
const model=require('../src/match3/SpearFxV2.ts');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(const combo of [false,true])for(const reduced of [false,true]){
    const p=model.spearPresentation(combo,reduced);
    check(p.tailLife<=154&&p.steps<=7&&p.layers<=3&&p.exitBeyondBoard<.5,'compact wake budget');
    check(p.trailScale.length===p.layers&&p.trailColour.length===p.layers&&p.trailAlpha.length===p.layers,'consistent layer count');
    if(reduced)check(p.emberCount===0&&p.jetAlpha<=.3,'reduced motion quiet');
    for(let i=0;i<101;i++)for(const tile of [32,43,50]){
        const t=i/100,w=model.spearWakeHalfWidth(tile,i*tile/8,t,i*4,p);
        check(w>0&&w/tile<=.211,'wake full width less than half a cell');
        const q=model.spearContactPose(t,combo,reduced,i%15);
        check(Object.values(q).every(Number.isFinite)&&q.fireWidth<=1&&q.fireHeight<=.77&&q.fireAlpha<=.91,'local directional impact');
        check(q.sparkAlpha>=0&&q.sparkAlpha<=.79&&q.sparkX<=.3,'small sparks');
        if(t===1)check(q.fireAlpha===0&&q.sparkAlpha===0,'full retirement');
    }
}
for(const tile of [35,43,50])for(let edge=0;edge<11;edge++){
    const targets=Array.from({length:edge},(_,i)=>(i+1)*tile);
    const p=model.spearVisualLimits(tile*12,tile*.035,tile,targets,.34);
    check(p.limit-p.boardEdge<=tile*.34+1e-8,'board-local clipping');
    check(p.logicalLimit>=Math.max(0,...targets),'every target reachable');
    const clipped=model.spearVisualLimits(tile*.6,tile*.035,tile,targets,.34);
    check(clipped.limit<=tile*.6+1e-8&&clipped.logicalLimit>=Math.max(0,...targets),'offscreen visual clip cannot drop a real hit');
}
const point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
let made=[], peak=0, reduced=false, frame=0, smoke=0;
class Container {
    constructor(){this.position=point();this.scale=point();this.children=[];this.destroyed=false;this.visible=true;this.alpha=1;this.rotation=0;made.push(this);}
    addChild(...cs){for(const c of cs){c.parent?.removeChild(c);c.parent=this;this.children.push(c);}peak=Math.max(peak,stage.children.length);return cs[0];}
    addChildAt(c,i){c.parent?.removeChild(c);c.parent=this;this.children.splice(i,0,c);}
    removeChild(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);c.parent=undefined;}
    destroy(options){assert.ok(!this.destroyed,'double visual disposal');this.destroyed=true;this.parent?.removeChild(this);if(options?.children)for(const c of [...this.children])c.destroy(options);}
    toLocal(p){return p;}
}
class Graphics extends Container{}
for(const method of ['clear','rect','fill','circle','stroke','moveTo','lineTo','quadraticCurveTo','closePath'])Graphics.prototype[method]=function(){return this;};
class Sprite extends Container{constructor(texture){super();this.texture=texture;this.anchor=point();this.width=texture.width;this.height=texture.height;}}
const texture=key=>({key,width:192,height:192});
const stage=new Container(),app={stage,screen:{width:420,height:900}};
const load=Module._load;
Module._load=function(r,p,m){
    if(r==='pixi.js')return {Container,Graphics,Sprite,Texture:{from:texture}};
    if(r==='../main')return {app};
    if(r==='../ui/BonusEnergyVfx')return {energySprite:key=>{if(key==='smoke')smoke++;return new Sprite(texture(key));},energyFrame:()=>undefined};
    if(r==='../ui/BonusArt214')return {approvedBonusAlias:n=>n};
    if(r==='../ui/PremiumEffects')return {reducedEffects:()=>reduced};
    return load.call(this,r,p,m);
};
const {runSpearWave,isSpearImpactActive}=require('../src/match3/MatteSpearVfx.ts');
const cell=(row,column)=>({row,column}), key=p=>p.row+':'+p.column;
const flush=async()=>{for(let i=0;i<220;i++)await Promise.resolve();};
function fixture(){
    let epoch=1;
    const board={rows:11,columns:9,tileSize:43,match3:{toGlobal:q=>q},
        getAnimationEpoch:()=>epoch,getSpecialFrameDelta:()=>16,
        getViewPositionByGridPosition:p=>({x:38.5+p.column*43,y:200+p.row*43}),
        getPieceByPosition:p=>({name:'piece-dragon'}),
        getTypeByPosition:()=>1, isProtectedBonus:()=>false,isFrozen:()=>false,
        waitForSpecial:async(_,e)=>{frame++;await Promise.resolve();return e===epoch;},
        cancel(){epoch++;}};
    Object.defineProperty(board,'animationEpoch',{get:()=>epoch});
    return board;
}
function boardMethod(name,bindings){
    const f='src/match3/Match3Board.ts',ast=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
    const m=ast.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='Match3Board').members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(ast)===name);
    return new Function(...Object.keys(bindings),compile('async function run('+m.parameters.map(p=>p.getText(ast)).join(',')+') '+m.body.getText(ast))+';return run;')(...Object.values(bindings));
}
const fireCount=from=>made.slice(from).filter(x=>x.texture?.key==='fire').length;
(async()=>{
    for(const vertical of [false,true]){
        const b=fixture(),origin=cell(5,4),hits=[],start=made.length;
        const targets=Array.from({length:vertical?11:9},(_,i)=>vertical?cell(i,4):cell(5,i));
        targets.push({...targets[0]});
        // One mask gap and one covered chip: logical callback remains unchanged;
        // empty or material-owned cells get no redundant fire overlay.
        const hole=key(targets[1]),covered=key(targets[2]);
        b.getTypeByPosition=p=>key(p)===hole?0:1;b.isFrozen=p=>key(p)===covered;
        await runSpearWave(b,origin,targets,1,async p=>{check(isSpearImpactActive(),'synchronous obstacle spear context');hits.push(key(p));},vertical,false,true);
        eq(hits.length,(vertical?11:9)-1,'full V4 lane one hit per non-origin cell');
        eq(new Set(hits).size,hits.length,'duplicate target suppressed');
        check(hits.slice(0,2).every(k=>Math.abs(+k.split(':')[vertical?0:1]-(vertical?5:4))===1),'near targets before far');
        eq(fireCount(start),hits.length-2,'no fire on empty gap or covered chip');
        await flush();eq(stage.children.length,0,'all local trails and contact layers retire');
    }
    // Small screen clip: even a target beyond visible board area still gets its real hit.
    const b=fixture();app.screen.width=80;
    const hit=[];await runSpearWave(b,cell(5,0),Array.from({length:9},(_,c)=>cell(5,c)),1,async p=>hit.push(p.column),false,false,true);
    eq(hit,[1,2,3,4,5,6,7,8],'visual clipping does not truncate logical travel');
    await flush();app.screen.width=420;eq(stage.children.length,0,'clipped flight cleanup');
    // Execute real cross and wide-combo handlers. Held chips intentionally remain
    // present after pop, detecting duplicate *visual* claims at intersections.
    const comboWave=boardMethod('popSpearComboWave',{runSpearWave,BOMB_WAVE_CELL_MS:48});
    for(const radius of [0,1,2]){
        const board=fixture(), origin=cell(5,4), hits=[],start=made.length;
        board.popPiece=async p=>{hits.push(key(p));};
        const targets=[];
        for(let r=0;r<11;r++)for(let c=0;c<9;c++)if(Math.abs(r-5)<=radius||Math.abs(c-4)<=radius)targets.push(cell(r,c));
        await comboWave.call(board,origin,targets,radius>0,radius);
        eq(new Set(hits).size,targets.length,'actual combo resolves all selected targets exactly once');
        eq(hits.length,targets.length,'actual combo never double damages');
        check(fireCount(start)<=targets.length,'crossing visual contacts are shared and bounded');
        await flush();eq(stage.children.length,0,'all combo lanes cleaned');
    }
    // Explicit two-wave shared lease proof with a persistent intersection.
    const shared=fixture(),seen=new Set(),originA=cell(5,3),originB=cell(4,4),intersection=cell(5,4),from=made.length;
    const sharedHit=async p=>{seen.add(key(p));};
    await Promise.all([
        runSpearWave(shared,originA,[intersection],1,sharedHit,false,true,true,seen),
        runSpearWave(shared,originB,[intersection],1,sharedHit,true,true,true,seen),
    ]);
    eq(fireCount(from),1,'shared crossing emits exactly one contact');
    await flush();eq(stage.children.length,0,'shared crossing cleanup');
    reduced=true;const b2=fixture(),before=made.length;
    await runSpearWave(b2,cell(5,4),[cell(5,5)],1,async()=>{},false,false,true);
    await flush();check(!made.slice(before).some(x=>x.texture?.key==='spark'),'reduced motion has no contact spark');
    eq(stage.children.length,0,'reduced motion cleanup');reduced=false;
    const b3=fixture(),cancelled=[];
    await runSpearWave(b3,cell(5,4),Array.from({length:9},(_,c)=>cell(5,c)),1,async p=>{cancelled.push(key(p));b3.cancel();},false,false,true);
    await flush();check(cancelled.length===1,'epoch cancellation interrupts future impacts');eq(stage.children.length,0,'cancel releases every stage layer');
    check(fs.readFileSync('src/ui/GameEffects.ts','utf8').includes("if (name === 'special-combo-rocket-rocket')"),'physical cross owns central cue');eq(smoke,0,'no duplicate opaque per-cell smoke');check(peak<100,'bounded simultaneous stage layers in 20-front wide combo');
    console.log('Bonus FX 2.0 / spear: '+checks+' checks; local presentation, real 9×11 flight, clipping, cross/wide shared contacts, reduced motion, no smoke, cancellation and cleanup.');
})().catch(e=>{console.error(e);process.exitCode=1});
