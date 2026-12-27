import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.DEVICES_2D_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_DEVICES_2D_V1',pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b,label){const re=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(re)].length,1,label||String(a));return s.replace(re,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import {loadDeviceObstacleArt,deviceObstacleTexture,deviceSeekerFlight} from './DeviceObstacleArt';\n"+s;
 s=one(s,'return Promise.all([loading, loading2515, ...extra]).then(() => undefined);','return Promise.all([loading, loading2515, ...extra,loadDeviceObstacleArt()]).then(() => undefined);');
 s=one(s,'return Promise.all([loading, loading2514, loadRewardObstacleArt()]).then(() => undefined);','return Promise.all([loading, loading2514, loadRewardObstacleArt(),loadDeviceObstacleArt()]).then(() => undefined);');
 s=one(s,'const reward = rewardObstacleTexture(kind, stage, color);','const device=deviceObstacleTexture(kind,stage);if(device)return device;const reward = rewardObstacleTexture(kind, stage, color);');
 s=one(s,"return textures.get('seekerFlight-1');","return deviceSeekerFlight()??textures.get('seekerFlight-1');");
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import {deviceMushroomFront,deviceSeekerPedestal} from './DeviceObstacleArt';\nimport {seekerFlightPose} from './DeviceObstacleMotion';\n"+s;
 s=one(s,'type SeekerFlight = { art: Sprite; marker: Graphics;',`type SeekerFlight = { art: Sprite; marker: Graphics; origin:FieldCell; pedestal?:Sprite; arrived:boolean; onArrive:()=>void;`);
 s=one(s,'public seedsGoalTarget?: () => { x: number; y: number } | undefined;', 'public seedsGoalTarget?: () => { x: number; y: number } | undefined; public dinoCageGoalTarget?:()=>{x:number;y:number}|undefined;');
 s=one(s,'flight.marker.destroy(); flight.resolve(false);','flight.marker.destroy(); flight.pedestal?.destroy(); flight.resolve(false);');
 s=one(s,"(o.kind === 'seeds' ? rewardSeedFront(o.value) : undefined) ?? harmony61Front(o.kind, o.value)","(o.kind==='glowingMushrooms'?deviceMushroomFront(o.value):o.kind === 'seeds' ? rewardSeedFront(o.value) : undefined) ?? harmony61Front(o.kind, o.value)");
 s=one(s,"private flySeeker(origin: FieldCell, target: FieldCell): Promise<boolean> { const texture = v2SeekerFlightTexture(); if (!texture || reducedEffects()) return Promise.resolve(true);",`private flySeeker(origin:FieldCell,target:FieldCell,onArrive:()=>void):Promise<boolean>{
 const texture=v2SeekerFlightTexture();
 if(!texture||reducedEffects()){onArrive();return Promise.resolve(true);}`);
 s=one(s,'this.addChild(marker); this.addChild(art); return new Promise<boolean>((resolve) => this.seekerFlights.push({',`const pedestalTexture=deviceSeekerPedestal();
 const pedestal=pedestalTexture?new Sprite(pedestalTexture):undefined;
 if(pedestal&&pedestalTexture){pedestal.anchor.set(.5);pedestal.position.set(start.x,start.y);pedestal.scale.set(s*1.02/Math.max(1,pedestalTexture.width,pedestalTexture.height));this.addChild(pedestal);}
 const mark=this.marks.get(markKey(origin,'seekerBird'));
 if(mark)mark.art.visible=false;
 this.addChild(marker); this.addChild(art);
 return new Promise<boolean>((resolve)=>this.seekerFlights.push({origin:{...origin},pedestal,arrived:false,onArrive,`);
 s=one(s,"if (!(await this.flySeeker(bird, target)) || epoch !== this.board.getAnimationEpoch()) return; if (useful(seekerGoalKind(target.kind)) && this.seekerEligible(target)) this.adapter.completeSeeker(bird, target);",`const collect=()=>{if(epoch===this.board.getAnimationEpoch()&&useful(seekerGoalKind(target.kind))&&this.seekerEligible(target))this.adapter.completeSeeker(bird,target);};
 if(!(await this.flySeeker(bird,target,collect))||epoch!==this.board.getAnimationEpoch())return;`);
 s=one(s,/const t = Math.max\(0, Math.min\(1, \(f.elapsed - 80\) \/ 300\)\);[\s\S]*?f.resolve\(true\);\s*}/,`const pose=seekerFlightPose(f.elapsed);
 if(pose.arrived&&!f.arrived){
     f.arrived=true;f.onArrive();
     const mark=this.marks.get(markKey(f.origin,'seekerBird'));if(mark)mark.art.visible=false;
     f.marker.visible=false;
 }
 f.art.position.set(f.x+(f.toX-f.x)*pose.progress,f.y+(f.toY-f.y)*pose.progress-pose.arc*this.board.tileSize*.66);
 f.art.scale.set(f.base*(1+.09*Math.sin(f.elapsed/24)));
 if(pose.finished){
     const mark=this.marks.get(markKey(f.origin,'seekerBird'));if(mark)mark.art.visible=true;
     f.art.destroy();f.marker.destroy();f.pedestal?.destroy();this.seekerFlights.splice(i,1);f.resolve(true);
 }`);
 s=one(s,"if (animate && (change.kind === 'parrot' || change.kind === 'dinoCage') && change.after === 0) {","if (animate && (change.kind === 'parrot' || change.kind === 'dinoCage') && change.after === 0) {");
 s=one(s,'art.scale.set(base * 0.35); art.position.set(p.x, p.y); this.addChild(art); this.relics.push({ art, elapsed: 0, x: p.x, y: p.y, base }); } } if ( animate &&',`art.scale.set(change.kind==='dinoCage'?base:base*.35); art.position.set(p.x,p.y); this.addChild(art);
 this.relics.push({art,elapsed:0,x:p.x,y:p.y,base,target:change.kind==='dinoCage'?this.dinoCageGoalTarget?.()??{x:0,y:-this.board.getHeight()/2-14}:undefined});
 } } if ( animate &&`);
 s=one(s,/'rotatingDisc',\s*'glowingMushrooms',\s*'sarcophagus',/,"'rotatingDisc','sarcophagus',");
 s=one(s,'if ( isProductionHazard(change.kind) && change.after === 0 && (change.action === \'damage\' || change.action === \'collect\') ) {',`if ((isProductionHazard(change.kind)&&change.after===0&&(change.action==='damage'||change.action==='collect')) || ((change.kind==='glowingMushrooms'||change.kind==='dinoCage')&&change.action==='damage')){`);
 s=one(s,"change.kind === 'magicTrap' ? [0xeaa347, 0x9e5b1d]","change.kind==='glowingMushrooms'?[0xd09afd,0x8750bc]:change.kind==='dinoCage'?[0xf8c35a,0xa9682c]:change.kind === 'magicTrap' ? [0xeaa347, 0x9e5b1d]");
 return s;
});
edit('src/screens/GameScreen.ts',s=>one(s,'this.obstaclesV2.onGoal = (name, change) => {',`this.obstaclesV2.dinoCageGoalTarget=()=>{
 const i=this.level.spec.goals.findIndex(g=>g.name===v2Goal('dinoCage'));const icon=i>=0?this.goalIcons[i]:undefined;
 return icon?this.obstaclesV2.toLocal(icon.getGlobalPosition()):undefined;
 };
 this.obstaclesV2.onGoal=(name,change)=>{`));
const previewPath=path.join(root,'scripts/ac2509-obstacle-preview-regression.cjs'),preview=fs.readFileSync(previewPath,'utf8');
if(!preview.includes(marker)){
 const start=preview.indexOf("await loadV2ObstacleArt('mixed6')");assert.ok(start>=0);
 const tail=preview.slice(start).replace(/eq\(loads,(\d+)(?=[,)])/g,(_,n)=>'eq(loads,'+(Number(n)+1));
 const next=preview.slice(0,start)+tail;
 pending.set(previewPath,marker+'\n'+one(next,"for(let i=0;i<12;i++)live.tick(50);\n await flight;eq(live.seekerFlights.length,0);eq(at(live.adapter,p(4,1),'pearlShell'),undefined);","for(let i=0;i<5;i++)live.tick(50);eq(at(live.adapter,p(4,1),'pearlShell').value,1);\n live.tick(25);eq(at(live.adapter,p(4,1),'pearlShell'),undefined);eq(live.seekerFlights.length,1,'returns after collection');\n for(let i=0;i<6;i++)live.tick(50);\n await flight;eq(live.seekerFlights.length,0);eq(at(live.adapter,p(4,1),'pearlShell'),undefined);eq(live.marks.get('2:2:seekerBird').art.visible,true);"));
}
for(const [target,s] of pending)fs.writeFileSync(target,s);
for(const f of ['DeviceObstacleArt','DeviceObstacleMotion'])fs.copyFileSync(path.join(here,f+'.ts'),path.join(root,'src/ui',f+'.ts'));
const dir=path.join(root,'public/adventure-crafted/devices-2d-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'devices-2d-regression.cjs'),path.join(root,'scripts/devices-2d-regression.cjs'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('devices-2d-regression'))pkg.scripts[key]='node scripts/devices-2d-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Devices 2D 1.0: five approved sprite families, ground cap, cage goal flight, and true seeker roundtrip.');
