import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ISLAND_KEY,CAMPAIGN_KEY,LEGACY_CAMPAIGN_KEY,SITES,SPRITES,cleanIsland,earnedStars,readIsland,spentStars,starBalance,nextSite,zoneUnlocked,zoneComplete,quoteBuild,purchaseBuild,makeCamera,mapPoint,worldPoint,moveCamera,zoomCamera,WORLD_W,WORLD_H,ISLAND_ACTORS,ACTOR_ROUTES,MOTION_FRAMES,ACTOR_SCHEDULES,ACTOR_CYCLE_MS,actorPose,START_CAMERA,ISLAND_ART,OCEAN_BOUNDS,minimumZoom} from '../public/adventure-crafted/home-v3/island-development.mjs';
const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
data.set(LEGACY_CAMPAIGN_KEY,JSON.stringify([1,1,2,'3',-4,201]));assert.equal(earnedStars(store),2);
data.set(CAMPAIGN_KEY,JSON.stringify([1,1,2]));assert.equal(earnedStars(store),2);
let state=readIsland(store);assert.equal(starBalance(state,store),2);assert.equal(spentStars(state),0);assert.equal(nextSite(state).id,'campfire');assert(!zoneUnlocked(state,2));
assert.equal(purchaseBuild('fountain','standard',store).reason,'locked');
assert(purchaseBuild('campfire','standard',store).ok);assert.equal(purchaseBuild('campfire','standard',store).reason,'same');
assert(purchaseBuild('bench','standard',store).ok);assert.equal(starBalance(readIsland(store),store),0);
assert.equal(purchaseBuild('path','standard',store).reason,'stars');
assert.equal(earnedStars(store),2);assert.equal(JSON.parse(store.getItem(CAMPAIGN_KEY)).length,3);
data.set(CAMPAIGN_KEY,JSON.stringify(Array.from({length:22},(_,i)=>i+1)));
for(const id of ['path','garden','fountain','pier','house'])assert(purchaseBuild(id,'standard',store).ok,id);
state=readIsland(store);assert.equal(spentStars(state),18);assert.equal(starBalance(state,store),4);
assert(zoneComplete(state,1));assert(zoneUnlocked(state,2));assert.equal(nextSite(state).id,'workshop');
assert.equal(quoteBuild(state,'fountain','deluxe',store).cost,1);
assert(purchaseBuild('fountain','deluxe',store).ok);assert.equal(starBalance(readIsland(store),store),3);
assert(purchaseBuild('fountain','standard',store).ok);assert.equal(starBalance(readIsland(store),store),3);
assert(purchaseBuild('fountain','deluxe',store).ok);assert.equal(starBalance(readIsland(store),store),3);
assert.equal(purchaseBuild('workshop','standard',store).reason,'stars');
data.set(CAMPAIGN_KEY,JSON.stringify(Array.from({length:23},(_,i)=>i+1)));
assert(purchaseBuild('workshop','standard',store).ok);assert.equal(starBalance(readIsland(store),store),0);
assert.equal(nextSite(readIsland(store)),undefined);assert(zoneComplete(readIsland(store),2));
const saved=store.getItem(ISLAND_KEY),badStore={getItem:store.getItem,setItem(){throw Error('quota');}};
data.set(CAMPAIGN_KEY,JSON.stringify(Array.from({length:24},(_,i)=>i+1)));
assert.equal(purchaseBuild('house','deluxe',badStore).reason,'storage');assert.equal(store.getItem(ISLAND_KEY),saved);
assert.deepEqual(cleanIsland({version:1,built:{fountain:{selected:'standard',highest:'deluxe'}}}).built,{});
for(const s of SITES)for(const c of s.choices){assert(SPRITES[c.sprite]);assert(Number.isInteger(c.cost));assert(s.x>=0&&s.x<=WORLD_W&&s.y>=0&&s.y<=WORLD_H);}
assert.equal(ISLAND_KEY,'makar.island.development.v1');
assert(WORLD_H>1024&&START_CAMERA.zoom>1);
for(const a of ISLAND_ACTORS){
 assert.equal(MOTION_FRAMES[a.id].length,8);
 for(const [x,y,w,h,k] of MOTION_FRAMES[a.id])assert(x>=0&&y>=0&&x+w<=887&&y+h<=444&&k>0);
 assert.deepEqual(ACTOR_ROUTES[a.id][0],[a.x,a.y]);
 assert.deepEqual(ACTOR_ROUTES[a.id][0],ACTOR_ROUTES[a.id].at(-1));
 let walking=false,emoting=false;
 for(let t=0;t<ACTOR_CYCLE_MS;t+=50){
  const p=actorPose(a,t);assert(p.x>=430&&p.x<=640&&p.y>=1170&&p.y<=1250);
  assert(p.frame>=0&&p.frame<8);walking||=p.moving;emoting||=p.frame>=5;
 }
 assert(walking&&emoting);
 const schedule=ACTOR_SCHEDULES[a.id];let time=schedule.firstRest;
 assert(schedule.firstRest>=10000&&schedule.firstRest<=25000);
 for(const leg of schedule.legs){
  assert(leg.rest>=105000&&leg.rest<=145000);
  // Each walk reaches a genuine new ground point and then stays there for
  // roughly two minutes. The idle face may change but feet cannot drift.
  const halfway=actorPose(a,time+leg.walk/2);
  assert(halfway.moving&&Math.hypot(halfway.x-leg.a[0],halfway.y-leg.a[1])>5);
  time+=leg.walk;
  let idleSamples=0,neutral=0;
  for(let dt=0;dt<leg.rest;dt+=125){
   const pose=actorPose(a,time+dt);
   assert(!pose.moving&&pose.x===leg.b[0]&&pose.y===leg.b[1]);
   idleSamples++;if(pose.frame===4)neutral++;
   assert(pose.bodyScale>=.98&&pose.bodyScale<=1.02);
  }
  assert(neutral/idleSamples>.90);
  time+=leg.rest;
 }

 const still=actorPose(a,8000,false);assert.equal(still.x,a.x);assert.equal(still.y,a.y);assert.equal(still.moving,false);
}
// Independent clocks, disjoint safe zones, and staggered arrivals.
const [boy,dog]=ISLAND_ACTORS;
assert(ACTOR_SCHEDULES.makar.firstRest!==ACTOR_SCHEDULES.buddy.firstRest);
for(let t=0;t<ACTOR_CYCLE_MS*2;t+=100){
 const a=actorPose(boy,t),b=actorPose(dog,t);
 assert(b.x-a.x>=40);
}
assert(actorPose(boy,13000).moving&&!actorPose(dog,13000).moving);
for(const [w,h] of [[390,844],[320,568],[844,390],[1024,1366]]){
 let c=makeCamera(w,h);assert(c.scale>0);
 const a=ISLAND_ART,b=OCEAN_BOUNDS;
 // At normal zoom, each side can pan fully into ocean.
 const nw=moveCamera(c,1e6,1e6),se=moveCamera(c,-1e6,-1e6);
 assert(nw.cx<0&&nw.cy<0&&se.cx>WORLD_W&&se.cy>WORLD_H);
 for(const camera of [nw,se,moveCamera(c,50,-80)]){
  const [x,y]=mapPoint(camera,b.left,b.top),[r,bot]=mapPoint(camera,b.right,b.bottom);
  assert(x<=.001&&y<=.001&&r>=w-.001&&bot>=h-.001);
  const p=worldPoint(camera,w*.42,h*.63),q=mapPoint(camera,...p);
  assert(Math.abs(q[0]-w*.42)<.001&&Math.abs(q[1]-h*.63)<.001);
 }
 c=zoomCamera(c,99,w/2,h/2);assert.equal(c.zoom,1.8);
 c=zoomCamera(c,0,w/2,h/2);assert.equal(c.zoom,minimumZoom(w,h));
 const overview=makeCamera(w,h,a.x+a.w/2,a.y+a.h/2,0);
 const [x,y]=mapPoint(overview,a.x,a.y),[r,bot]=mapPoint(overview,a.x+a.w,a.y+a.h);
 assert(x>0&&y>0&&r<w&&bot<h,'full island and sea fit on screen');
}
assert.equal(quoteBuild(readIsland(store),'ocean','standard',store).reason,'unknown');
const base='public/adventure-crafted/home-v3/',runtime=fs.readFileSync(base+'runtime.mjs','utf8'),home=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
assert(runtime.includes('island.enter()')&&runtime.includes('island.leave()')&&runtime.includes('island.destroy()'));
assert(runtime.includes('island.paint(ctx,l,state.showDock!==false)')&&!runtime.includes('function paintIsland(c,a,l,state)'));
assert(home.includes('globalpointermove')&&home.includes('isIslandActive?.()')&&home.includes('this.hits.addChild(islandGesture)'));
assert(runtime.includes("if(view!=='island'){const surface='sapphire';paintAction"));
assert(home.includes('this.islandHomeControls.push(')&&home.includes("node.eventMode = island ? 'none' : 'static'")&&home.includes('this.syncIslandInputMode()'));
const island=fs.readFileSync(base+'island-development.mjs','utf8');
assert(island.includes('function showTaskList()')&&island.includes('inside(taskButton,x,y)')&&!island.includes('nextButton'));
for(const f of ['island-terrain-v3.webp','island-terrain-v2.webp','island-buildings-v1.webp','island-actors-v2.webp','island-makar-walk-v2.webp','island-buddy-walk-v2.webp']){
 const b=fs.readFileSync(base+'assets/island/'+f);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
}
console.log('Island V2.2 PASS: complete shore, ocean pan and full island overview; independent strolls, two-minute ground-registered idle pauses, distance-synced gait, sparse emotion poses, expanded terrain, task queue, puzzle-only home controls; unique real victories, no replay farming, sequential construction, exact spending, reload, upgrade difference, no re-charge for owned options, storage failure, next zone gate, camera bounds and lazy runtime lifecycle.');


