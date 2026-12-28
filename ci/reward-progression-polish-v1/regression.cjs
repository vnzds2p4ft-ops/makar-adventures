const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ts=require(path.resolve('node_modules/typescript'));
const read=f=>fs.readFileSync(f,'utf8');
function load(file,globals,imports={}){
 const m={exports:{}},result=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 assert.equal(result.diagnostics.length,0,file);
 vm.runInNewContext(result.outputText,{module:m,exports:m.exports,require:id=>{assert.ok(id in imports,id);return imports[id];},...globals});
 return m.exports;
}
const model=load('src/ui/RewardMotionModel.ts',{});
for(const kind of model.rewardKinds)assert.ok(model.rewardIconCount(kind,1e8)<=6);
let checks=0;
for(let i=0;i<6;i++)for(let t=-50;t<=1050;t+=2){
 const p=model.rewardPose(t,{x:190,y:420},{x:95,y:80},i);
 assert.ok([p.x,p.y,p.scale,p.alpha,p.rotation].every(Number.isFinite));
 assert.ok(p.alpha>=0&&p.alpha<=1&&p.scale>=.42&&p.scale<=1.05);
 if(t>=model.rewardArrivalMs(i))assert.ok(p.arrived&&p.alpha===0&&p.x===95&&p.y===80);
 checks++;
}
for(let i=0;i<6;i++){const a=model.rewardArrivalMs(i);assert.equal(model.rewardImpactPose(a-1,a).alpha,0);assert.ok(model.rewardImpactPose(a,a).alpha>0);assert.equal(model.rewardImpactPose(a+230,a).alpha,0);}
class EventTarget{
 constructor(){this.events=new Map();}
 addEventListener(k,fn){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(fn);}
 removeEventListener(k,fn){this.events.get(k)?.delete(fn);}
 emit(k){for(const fn of [...(this.events.get(k)??[])])fn();}
}
class Node extends EventTarget{
 constructor(tag){super();this.tag=tag;this.style={};this.dataset={};this.children=[];this.isConnected=true;this.attrs={};}
 setAttribute(k,v){this.attrs[k]=v;}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
 getBoundingClientRect(){return {left:0,top:0,width:390,height:844};}
}
const document=new EventTarget();document.createElement=t=>new Node(t);document.baseURI='https://test.invalid/';document.hidden=false;
const window=new EventTarget();let reduced=false;window.matchMedia=()=>({matches:reduced});
let now=0,seq=0,sounds=0;const frames=new Map(),host=new Node('body');
const ctx={document,window,URL,console,innerWidth:390,innerHeight:844,performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++seq,f);return seq;},cancelAnimationFrame:id=>frames.delete(id)};
const {RewardFlight}=load('src/ui/RewardFlight.ts',ctx,{'../utils/gameFeedback':{feedback(){sounds++;}},'./RewardMotionModel':model});
const flight=new RewardFlight();
const tick=t=>{now=t;const f=[...frames.values()];frames.clear();for(const fn of f)fn(t);};
const origin={x:190,y:450},targets={coins:{x:80,y:100},stars:{x:30,y:80},lives:{x:290,y:100}};
flight.play({coins:1000,crystals:20,stars:3,lives:5},origin,targets,host,()=>true);
assert.equal(host.children.length,1);assert.equal(sounds,1);const root=host.children[0];assert.equal(root.dataset.authorRewardMotion,'3');
assert.equal(root.children.filter(x=>x.tag==='img').length,18);assert.ok(root.children.some(x=>x.tag==='span'&&x.textContent.includes('крист.')),'hidden wallet slot acknowledged locally');
tick(150);assert.ok(root.children.some(x=>x.tag==='img'&&Number(x.style.opacity)>0));const count=root.children.length;
for(let t=180;t<=1100;t+=20){tick(t);if(flight.active)assert.equal(root.children.length,count);}
tick(2000);assert.equal(flight.active,false);assert.equal(host.children.length,0);assert.equal(frames.size,0);
assert.equal(document.events.get('visibilitychange').size,0);assert.equal(window.events.get('pagehide').size,0);
flight.play({coins:1},origin,targets,host,()=>true);document.hidden=true;document.emit('visibilitychange');assert.equal(flight.active,false);document.hidden=false;
reduced=true;flight.play({coins:1,crystals:2},origin,targets,host,()=>true);assert.equal(host.children[0].children.filter(x=>x.tag==='img').length,0);
tick(2100);assert.ok(host.children[0].children.filter(x=>x.tag==='span').every(x=>x.style.opacity!=='0'));
flight.stop();reduced=false;
for(let i=0;i<100;i++){flight.play({coins:1},origin,targets,host,()=>true);flight.stop();}
assert.equal(frames.size,0);assert.equal(host.children.length,0);assert.equal(document.events.get('visibilitychange').size,0);
const before=sounds;flight.play({coins:-1,crystals:NaN,stars:1.2},origin,targets,host,()=>true);assert.equal(sounds,before);
const activity=read('src/ui/AdventureCraftedActivityView.ts');assert.ok(activity.includes('if (claimed) this.presentClaim(row)'));assert.ok(activity.includes('previous !== undefined && percent > previous'));assert.ok(activity.includes('row.id, row.period, !!row.pending'));assert.ok(activity.includes('card.dataset.rewardStatus = row.status'));assert.ok(activity.includes('this.progressHistory.clear()'));
assert.ok(read('scripts/economy-balance-13-regression.cjs').includes('enterNavigationSurface:()=>{}'));
assert.equal(ts.transpileModule(activity,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},reportDiagnostics:true}).diagnostics.length,0);
console.log('[Reward & Progression Polish 1.0] '+checks+' sampled poses; 18 icon cap, missing slot fallback, reduced motion, 100 lifecycle cycles, real claim/progress hooks PASS');
