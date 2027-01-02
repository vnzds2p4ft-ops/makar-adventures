const assert=require('node:assert/strict'), fs=require('node:fs'), Module=require('node:module'), ts=require('typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const fx=require('../src/ui/ScarabFxV2.ts'), motion=require('../src/ui/ScarabV7Motion.ts'), {scarabVolleySlots}=require('../src/ui/ScarabVolleyMotion.ts');
const atlas=JSON.parse(fs.readFileSync('public/adventure-crafted/bonuses/atlas8.json'));
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
const tile=44, width=9*tile,height=11*tile,bounds={left:-width/2+tile*.42,right:width/2-tile*.42,top:-height/2+tile*.42,bottom:height/2-tile*.42};
const point=(r,c)=>({x:(c-4)*tile,y:(r-5)*tile});
const path=(a,b,s,reduced=false)=>motion.createScarabFlight(a,b,tile,bounds.top,bounds.bottom,bounds.left,bounds.right,1,reduced,s);
const pos=(p,t,age,grouped,reduced,target)=>fx.scarabPresentation(p.sample(t),t,age,p.attackAt,p.contactTime,tile,bounds,grouped,reduced,target);
for(const origin of [point(0,0),point(0,8),point(5,4),point(10,0),point(10,8)])
for(const dests of [[point(0,8)],[point(1,8),point(9,0)],[point(2,1),point(2,7),point(9,4)],[point(0,1),point(0,7),point(6,4),point(10,0),point(10,8)]]) {
    const slots=scarabVolleySlots(origin,dests,tile,width,height);
    for(let j=0;j<dests.length;j++){
        const p=path(origin,dests[j],slots[j]);
        let last;
        for(let i=0;i<=Math.ceil(p.contactTime*120);i++){
            const t=Math.min(i/120,p.contactTime), raw=p.sample(t), q=pos(p,t,t*1000,!!slots[j],false,dests[j]);
            check(Number.isFinite(q.x+q.y+q.heading+q.scale+q.cue+q.wake)&&q.index>=0&&q.index<=124,'finite native pose');
            check(q.x>=bounds.left&&q.x<=bounds.right&&q.y>=bounds.top&&q.y<=bounds.bottom,'bounded V4 route');
            check(q.scale<=raw.scale+1e-9&&q.scale>0,'never enlarge old model');
            if(t<motion.SEPARATE_END)check(Math.abs(q.x-raw.x)<1e-9,'original departure unchanged');
            if(t<=p.attackAt)check(q.wake===0,'no trail during search');
            if(t<motion.LOOK_LEFT-.07)check(q.cue===0,'no target marker before actual aim');
            if(last)check(Math.hypot(last.x-q.x,last.y-q.y)<tile*1.55,'continuous flight');
            last=q;
            for(const colour of ['coral','aqua']){
                const [x1,y1,x2,y2]=atlas.flight[colour].bounds[q.index];
                const extent=(x2-x1)*2.1*q.scale/144;
                check(extent<=2.1&&y2>y1,'actual silhouette scale bounded');
            }
        }
        const end=pos(p,p.contactTime,2500,!!slots[j],false,dests[j]);
        check(end.x===dests[j].x&&end.y===dests[j].y&&end.contact&&end.cue===0&&end.wake===0&&end.cargoOffset===0,'exact contact; cue/cargo converge');
        check(pos(p,p.attackAt,1700,!!slots[j],false,dests[j]).scale<p.sample(p.attackAt).scale*.87,'smaller lock');
        const flap=new Set(Array.from({length:12},(_,i)=>pos(p,p.attackAt,1700+i*17,!!slots[j],false,dests[j]).index));
        check(flap.size>=10&&[...flap].every(i=>i>=103&&i<=113),'real wing frames during positive lock hold');
        const rp=path(origin,dests[j],slots[j],true), r=pos(rp,.1,100,!!slots[j],true,dests[j]);
        check(r.cue===0&&r.wake===0&&rp.contactTime===.3,'reduced timing and geometry');
    }
}
const start=point(5,4), targets=[point(2,7),point(2,1)], slots=scarabVolleySlots(start,targets,tile,width,height);
check(slots[0].visualDelayMs===110&&slots[1].visualDelayMs===0,'right follows left even with reversed targets');
const p1=path(start,targets[1],slots[1]),p2=path(start,targets[0],slots[0]);
check(pos(p1,.1,100,true,false,targets[1]).x<start.x&&pos(p2,.1,100,true,false,targets[0]).x>start.x,'opposite independent departures');
for(const style of ['scarab-land','scarab-launch','scarab-clear']){
    const spec=fx.scarabContactSpec(style);
    for(let i=0;i<=100;i++){
        const p=fx.scarabContactPose(style,i/100,spec.power,false),r=fx.scarabContactPose(style,i/100,spec.power,true);
        check(Object.values(p).every(Number.isFinite)&&p.glowSize<=1.25&&p.ringSize<=1.400001&&p.airAlpha===0,'localized burst, no haze');
        check(r.glowAlpha<=p.glowAlpha&&r.ringAlpha<=p.ringAlpha,'quiet reduced contact');
        if(style==='scarab-clear')check(p.ringAlpha===0,'no false neighbouring rings');
    }
}
for(let i=0;i<12;i++){const b=fx.scarabFlightBudget(i,false);check(b.wake===(i<4?6:i<8?3:0)&&b.cue,'bounded wake budget, everybody aims');}
for(let t=0;t<=2.5;t+=.01){const a=fx.scarabWakeSamples(t,1.7,2.2,6);check(a.every(s=>s.time<=t&&s.time>=1.7-1e-9&&s.width<=.12&&s.alpha<=.72),'wake follows actual approach');if(t<1.712||t>=2.2)check(!a.length,'no early or post-contact wake');}
const pt=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
class Container{constructor(){this.position=pt();this.scale=pt();this.scale.set(1);this.children=[];this.alpha=1;}addChild(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}destroy(o){this.destroyed=true;if(o?.children)for(const c of [...this.children])c.destroy(o);if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}}
class Sprite extends Container{constructor(t){super();this.texture=t;this.anchor=pt();}static from(t){return new Sprite(t);}}
class Graphics extends Container{constructor(){super();this.commands=0;}clear(){this.commands=0;return this;}}
for(const k of ['moveTo','lineTo','stroke','circle','fill'])Graphics.prototype[k]=function(){this.commands++;return this;};
const frames=Array.from({length:125},(_,i)=>({i})),load=Module._load;
Module._load=function(r,p,m){if(r==='pixi.js')return {Container,Sprite,Graphics,Texture:{from:n=>n}};if(r==='./ScarabV7Art')return {getScarabV7:()=>frames};if(r==='./BonusArt214')return {approvedBonusAlias:n=>n};return load.call(this,r,p,m);};
const {playScarabV7}=require('../src/ui/ScarabV7Flight.ts');
(async()=>{
    const root=new Container(), arrivals=[],clock=[],ticks=[]; let high=0,seenWake=false,seenCue=false;
    const run=Array.from({length:12},(_,i)=>{
        const target=point(i%11,(i*2)%9);let age=0;
        return playScarabV7({parent:root,tile,width,height,start,target,name:i%2?'special-snitch-green':'special-snitch-gold',extra:0,reduced:false,active:()=>true,wait:async()=>{
            age+=16;
            high=Math.max(high,root.children.length);
            if(root.children.length===12){
                const wakes=root.children.flatMap(n=>n.children.filter(c=>c instanceof Graphics && c.position.x===0&&c.position.y===0));
                check(wakes.length<=9,'bounded optional wake allocations');
                if(age>1800&&wakes.some(w=>w.commands>0))seenWake=true;
                if(age>1600&&root.children.some(n=>n.children.some(c=>c instanceof Graphics&&c.alpha>0&&c.alpha<=.62)))seenCue=true;
            }
            return true;
        },delta:()=>16,launch:()=>ticks.push(i),land:()=>{arrivals.push(i);clock.push(age);}});
    });
    check((await Promise.all(run)).every(Boolean)&&arrivals.length===12&&ticks.length===12&&high===12,'12 independent simultaneous native flyers');
    check(seenCue&&seenWake&&root.children.length===0,'active vector cue and wake, complete cleanup');
    let cancel=0,land=0;
    const host={parent:root,tile,width,height,start,target:targets[0],name:'special-snitch-gold',extra:0,reduced:false,active:()=>true,wait:async()=>++cancel<20,delta:()=>16,launch(){},land(){land++}};
    check(await playScarabV7(host)===false&&land===0&&root.children.length===0,'epoch/cancellation cleanup');
    let quietNodes=0;
    check(await playScarabV7({...host,reduced:true,wait:async()=>{quietNodes=Math.max(quietNodes,root.children[0]?.children.filter(c=>c instanceof Graphics).length??0);return true;}})===true&&land===1&&quietNodes===0,'reduced flight uses no vector effects');
    // Actual GameEffects entry dispatch, not only pure profiles.
    const source=ts.createSourceFile('fx.ts',fs.readFileSync('src/ui/GameEffects.ts','utf8'),ts.ScriptTarget.Latest,true);
    const klass=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='GameEffects');
    const m=klass.members.find(n=>ts.isMethodDeclaration(n)&&n.name?.getText(source)==='specialVisual');
    const raw='function actual('+m.parameters.map(x=>x.getText(source)).join(',')+')'+m.body.getText(source);
    const actual=new Function('scarabPalette','scarabContactSpec',ts.transpileModule(raw,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText+';return actual;')(fx.scarabPalette,fx.scarabContactSpec);
    const hits=[],grid=Array.from({length:11},()=>Array(9).fill(1));grid[5][3]=-1;
    const ctx={game:{match3:{board:{rows:11,columns:9,tileSize:tile,grid,getViewPositionByGridPosition:p=>point(p.row,p.column),getAnimationEpoch:()=>19}}},bonusEnergy:{burst:(...args)=>hits.push(args)},shakePower:0,shakeAge:0};
    actual.call(ctx,'special-snitch-gold-launch',{row:5,column:4},[{row:5,column:3},{row:5,column:5},{row:5,column:5},{row:4,column:4},{row:30,column:4}]);
    check(hits.length===3&&hits.filter(h=>h[7]==='scarab-clear').length===2&&hits.at(-1)[7]==='scarab-launch','deduplicated, actual nonvoid launch contacts');
    actual.call(ctx,'special-snitch-green-land',{row:1,column:7},[]);
    check(hits.at(-1)[7]==='scarab-land'&&hits.at(-1)[3]===19&&ctx.shakePower===0&&ctx.shakeAge===0,'actual targeted hit, independent input visual');
    console.log('Scarab FX 2.0: '+checks+' checks — smaller native poses, real wing loops, left-first paired departure, exact targets, quiet local contacts, 12 simultaneous flyers, cancellation and reduced motion.');
})().catch(e=>{console.error(e);process.exitCode=1;});
