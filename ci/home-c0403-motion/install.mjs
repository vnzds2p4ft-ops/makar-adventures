import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath,pathToFileURL} from 'node:url';
import {patchMotionHost} from './host-patch.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions'),home=path.join(root,'public/adventure-crafted/home-v3');
const r=p=>fs.readFileSync(p,'utf8'),w=(p,s)=>fs.writeFileSync(p,s);
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,'C04.03 motion anchor: '+a.slice(0,100));return s.replace(a,b);};
fs.copyFileSync(path.join(dir,'control-motion.mjs'),path.join(home,'control-motion.mjs'));
const glow=path.join(home,'play-glow.mjs');
w(glow,one(r(glow),'c.globalAlpha=pressed?1:.87;', "c.globalAlpha=typeof pressed==='number'?.87+.13*Math.max(0,Math.min(1,pressed)):(pressed?1:.87);"));
const ref=path.join(home,'reference-home.mjs');let refSource=one(r(ref),"./play-glow.mjs?v=1","./play-glow.mjs?v=1&motion=1");
refSource=one(refSource,'export function paintReferenceHome(c,img,badge,l,state,eventBadge){',`// Both activity notifications use the approved left-hand red jewel. The 90px
// source includes a crop of stone around the 57px jewel; clip that crop so it
// cannot transplant the left rock onto the calendar.
export const REFERENCE_BADGE_CENTERS=Object.freeze({tasks:Object.freeze([215,1316]),events:Object.freeze([771.425,1336.9])});
export const REFERENCE_BADGE_SIZE=90;
export function paintReferenceBadge(c,frame,badge,kind,ready,eventBadge){
 if(ready!==true)return false;
 const [cx,cy]=REFERENCE_BADGE_CENTERS[kind],size=REFERENCE_BADGE_SIZE;
 const [x,y,w,h]=referenceBox(frame,[cx-size/2,cy-size/2,size,size]);
 if(badge){
  c.save();c.beginPath();c.arc(x+w*.5,y+h*(46/90),w*(28.8/90),0,Math.PI*2);c.clip();
  c.drawImage(badge,x,y,w,h);c.restore();
 }else{
  // The shared missing-image fallback is also identical on both props.
  const [fx,fy]=referenceBox(frame,[cx,cy,0,0]),side=w*(28.8/90)/.087;
  eventBadge(c,[fx-side*.885,fy-side*.205,side,side],true);
 }
 return true;
}
export function paintReferenceHome(c,img,badge,l,state,eventBadge){`);
refSource=one(refSource," if(state.taskRewardReady===true){if(badge)c.drawImage(badge,...referenceBox(frame,[170,1271,90,90]));else eventBadge(c,l.tasks,true);}\n eventBadge(c,l.events,state.eventRewardReady);"," paintReferenceBadge(c,frame,badge,'tasks',state.taskRewardReady,eventBadge);\n paintReferenceBadge(c,frame,badge,'events',state.eventRewardReady,eventBadge);");
// Retire the old Events-only gold pulse for the locked artwork; both badges
// now get the same finite appearance animation in control-motion.
refSource=one(refSource,'event:[x+w*.885,y+h*.205,Math.min(w,h)*.087]','event:[x+w*.885,y+h*.205,0]');w(ref,refSource);
const controller=path.join(home,'control-motion.mjs');let c=r(controller);
c=one(c,"./reference-home.mjs?v=2","./reference-home.mjs?v=2&motion=1&badge=1");
c=one(c,'REFERENCE_HITS,LEVEL_ANCHOR,referenceBox,paintReferenceLevel','REFERENCE_BADGE_CENTERS,LEVEL_ANCHOR,referenceBox,paintReferenceLevel,paintReferenceBadge');
c=one(c,'[35,1182,780,382]','[35,1182,805,382]'); // protect right badge and its 1.08x overshoot from the feathered edge
c=one(c,'const taskBox=[170,1271,90,90];','');
c=one(c,` if(pose.actual.task){
  const drawTask=()=>badge?c.drawImage(badge,...taskBox):eventBadge(c,REFERENCE_HITS.tasks,true);
  if(pose.taskAppearing)badgeAt(c,pose.task,215,1316,drawTask);else drawTask();
 }
 if(pose.actual.event){
  const b=REFERENCE_HITS.events,drawEvent=()=>eventBadge(c,b,true);
  if(pose.eventAppearing)badgeAt(c,pose.event,b[0]+b[2]*.885,b[1]+b[3]*.205,drawEvent);else drawEvent();
 }`,` for(const [kind,flag,appearing] of [['tasks','task','taskAppearing'],['events','event','eventAppearing']]){
  if(!pose.actual[flag])continue;
  const drawBadge=()=>paintReferenceBadge(c,frame,badge,kind,true,eventBadge);
  if(pose[appearing])badgeAt(c,pose[flag],...REFERENCE_BADGE_CENTERS[kind],drawBadge);else drawBadge();
 }`);
c=one(c,"./play-glow.mjs?v=1","./play-glow.mjs?v=1&motion=1");w(controller,c);
const runtime=path.join(home,'runtime.mjs');let s=r(runtime);
s=one(s,"from './reference-home.mjs?v=2';","from './reference-home.mjs?v=2&motion=1&badge=1';\nimport {createHomeControlMotion} from './control-motion.mjs?v=1&badge=1';");
s=one(s,'const bannerMotion=createBannerMotion();','const bannerMotion=createBannerMotion();\n const homeControlMotion=createHomeControlMotion();');
s=one(s,'  bannerFrame(now,enabled){',`  homeControlMotionFrame(enabled){
   if(disposed||lost)return;
   const active=!!enabled&&view==='home'&&state?.showDock!==false&&!globalThis.document?.hidden;
   const reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   return homeControlMotion.frame(globalThis.performance?.now()??Date.now(),active,reduced,l,state,reference,badge,paintEventRewardBadge);
  },
  bannerFrame(now,enabled){`);
s=one(s,'bannerMotion.destroy();island.destroy();','homeControlMotion.destroy();bannerMotion.destroy();island.destroy();');w(runtime,s);
const host=path.join(root,'src/ui/AdventureCraftedHome.ts');let h=one(r(host),'home-v3/runtime.mjs?v=43','home-v3/runtime.mjs?v=44&badge=1');w(host,patchMotionHost(h));
const pp=path.join(root,'package.json'),pkg=JSON.parse(r(pp));for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/home-c0403-motion/regression.mjs && '+pkg.scripts[k];w(pp,JSON.stringify(pkg,null,2)+'\n');
const {REFERENCE_BADGE_CENTERS,paintReferenceBadge,referenceLifeSpec}=await import(pathToFileURL(ref).href+'?check=badge1');
const {CONTROL_BOX}=await import(pathToFileURL(controller).href+'?check=badge1');
const jewel={},calls=[],fallback=[];
const ctx={save(){},restore(){},beginPath(){},clip(){},arc(...args){calls.push(['arc',...args]);},drawImage(...args){calls.push(['draw',...args]);}};
const failSafe=(ctx,box,ready)=>fallback.push({box,ready});
for(const width of [320,390,420,768,850]){
 const frame=[0,0,width,width*1850/850];calls.length=0;
 for(const kind of ['tasks','events'])assert(paintReferenceBadge(ctx,frame,jewel,kind,true,failSafe));
 const [a,b,c,d]=calls;assert(a[3]===c[3]&&b[1]===jewel&&d[1]===jewel&&b[4]===d[4]&&b[5]===d[5],'same jewel, size and clipping');
 assert.equal(calls.length,4);assert.equal(paintReferenceBadge(ctx,frame,jewel,'events',false,failSafe),false);assert.equal(calls.length,4);
 fallback.length=0;for(const kind of ['tasks','events'])paintReferenceBadge(ctx,frame,null,kind,true,failSafe);
 assert.equal(fallback[0].box[2],fallback[1].box[2]);assert.equal(fallback[0].box[3],fallback[1].box[3]);
}
for(const [cx,cy] of Object.values(REFERENCE_BADGE_CENTERS)){
 const [x,y,w,h]=CONTROL_BOX,extent=45*1.08+10;assert(cx-extent>=x&&cx+extent<=x+w&&cy-extent>=y&&cy+extent<=y+h,'badge bounce clears mask feather');
}
assert.equal(referenceLifeSpec({events:[590,1300,205,180],w:850,h:1850,referenceScene:[0,0,850,1850]}).event[2],0);
console.log('[Home Badge] PASS same source, same dimensions, same animation anchors; hidden badge stays hidden.');
console.log('[Home C04.03 Motion] finite Play press, true level transition and new reward badges; one small transient texture, reduced motion and navigation preserved.');

// C2 is a late, asset-only harmony pass, after the locked home/motion installers.
await import('../visual-harmony-c2/install.mjs');
