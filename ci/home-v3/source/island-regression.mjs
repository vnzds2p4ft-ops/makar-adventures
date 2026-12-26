import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ISLAND_KEY,CAMPAIGN_KEY,LEGACY_CAMPAIGN_KEY,SITES,SPRITES,cleanIsland,earnedStars,readIsland,spentStars,starBalance,nextSite,islandOpenTerritories,zoneUnlocked,zoneComplete,quoteBuild,purchaseBuild,makeCamera,mapPoint,worldPoint,moveCamera,zoomCamera,WORLD_W,WORLD_H,WORLD_X,WORLD_Y,TERRAIN_W,TERRAIN_H,MIN_ZOOM,MAX_ZOOM,minimumZoom,SEA_SHIP_PATH,SEA_SHIP_CYCLE_MS,shipPose,dolphinPoses,SEA_SPRITES,DOLPHIN_POOLS,DOLPHIN_JUMP_MS,ISLAND_ACTORS,ACTOR_ROUTES,MOTION_FRAMES,ACTOR_SCHEDULES,ACTOR_CYCLE_MS,actorPose,START_CAMERA,START_HUT,CAMP_PATH,CAMP_PATH_WIDTH,constructionPose,FIRE_FRAMES,FIRE_FRAME_MS} from '../public/adventure-crafted/home-v3/island-development.mjs';
const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
data.set(LEGACY_CAMPAIGN_KEY,JSON.stringify([1,1,2,'3',-4,201]));assert.equal(earnedStars(store),2);
data.set(CAMPAIGN_KEY,JSON.stringify([1,1,2]));assert.equal(earnedStars(store),2);
let state=readIsland(store);assert.equal(starBalance(state,store),2);assert.equal(spentStars(state),0);assert.equal(nextSite(state).id,'campfire');assert(!zoneUnlocked(state,2));assert.deepEqual(islandOpenTerritories(state),['camp']);
assert.equal(purchaseBuild('fountain','standard',store).reason,'locked');
assert(purchaseBuild('campfire','standard',store).ok);assert.equal(purchaseBuild('campfire','standard',store).reason,'same');
assert(purchaseBuild('bench','standard',store).ok);assert.equal(starBalance(readIsland(store),store),0);
assert.equal(purchaseBuild('path','standard',store).reason,'stars');
assert.equal(earnedStars(store),2);assert.equal(JSON.parse(store.getItem(CAMPAIGN_KEY)).length,3);
data.set(CAMPAIGN_KEY,JSON.stringify(Array.from({length:22},(_,i)=>i+1)));
for(const id of ['path','garden','fountain','pier','house'])assert(purchaseBuild(id,'standard',store).ok,id);
state=readIsland(store);assert.equal(spentStars(state),18);assert.equal(starBalance(state,store),4);
assert.deepEqual(islandOpenTerritories(state),['camp','garden','plaza','beach','workshop']);assert(zoneComplete(state,1));assert(zoneUnlocked(state,2));assert.equal(nextSite(state).id,'workshop');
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
for(const s of SITES)for(const c of s.choices){assert(SPRITES[c.sprite]);assert(Number.isInteger(c.cost));assert(s.x>=0&&s.x<=TERRAIN_W&&s.y>=0&&s.y<=TERRAIN_H);}
assert.equal(ISLAND_KEY,'makar.island.development.v1');
assert(WORLD_W>TERRAIN_W&&WORLD_H>TERRAIN_H&&WORLD_X<0&&WORLD_Y<0&&START_CAMERA.zoom>1);
const site=id=>SITES.find(s=>s.id===id);
assert(site('bench').choices[0].width<=START_HUT.width*.51);
assert(site('campfire').choices[0].width<=START_HUT.width*.56);
assert(site('house').choices.every(c=>c.width>START_HUT.width));
assert.deepEqual(CAMP_PATH[0],[365,1227]); // existing southwest stone road
assert(Math.hypot(CAMP_PATH.at(-1)[0]-START_HUT.x,CAMP_PATH.at(-1)[1]-START_HUT.y)<30);
assert(CAMP_PATH_WIDTH>=19&&CAMP_PATH_WIDTH<=23);
for(let i=1;i<CAMP_PATH.length;i++)assert(Math.hypot(CAMP_PATH[i][0]-CAMP_PATH[i-1][0],CAMP_PATH[i][1]-CAMP_PATH[i-1][1])<36);
for(const id of ['path','hut','bench','campfire','fountain']){
 const duration=constructionPose(0,id).duration;let prev=-1;
 for(let t=0;t<=duration;t+=20){const p=constructionPose(t,id);assert(p.reveal>=prev&&p.reveal<=1&&p.alpha>=0&&p.alpha<=1);prev=p.reveal;}
 assert.equal(constructionPose(duration,id).reveal,1);
}
assert(FIRE_FRAMES>=12&&FIRE_FRAME_MS>=50);
assert.equal(SITES.length,8); // Nautical props never become construction sites.
assert(SEA_SHIP_PATH.length>6&&SEA_SHIP_CYCLE_MS>120000);
for(let t=0;t<SEA_SHIP_CYCLE_MS;t+=125){
 const p=shipPose(t);
 assert(p.x>WORLD_X+100&&p.x<WORLD_X+WORLD_W-90&&p.y>WORLD_Y+150&&p.y<WORLD_Y+WORLD_H-60);
 assert(p.x<-90||p.x>TERRAIN_W+90||p.y<-90||p.y>TERRAIN_H+85);
 assert(p.sailor>=0&&p.sailor<=3);
}
assert.deepEqual(shipPose(120000,false),shipPose(0,false));
for(const p of DOLPHIN_POOLS){
 const leap=dolphinPoses(p.start+DOLPHIN_JUMP_MS/2).find(d=>DOLPHIN_POOLS[d.id]===p);
 assert(leap&&leap.air>35&&leap.frame===2);
 assert(leap.x<-90||leap.x>TERRAIN_W+80||leap.y<-90||leap.y>TERRAIN_H+80);
}
assert.equal(dolphinPoses(14000,false).length,0);
for(const list of [SEA_SPRITES.sailor,SEA_SPRITES.dolphin,[SEA_SPRITES.splash]])for(const [x,y,w,h] of list)assert(x>=0&&y>=0&&x+w<=887&&y+h<=444);
const overview=makeCamera(390,844,512,768,MIN_ZOOM),[left,top]=mapPoint(overview,-40,-35),[right,bottom]=mapPoint(overview,TERRAIN_W+40,TERRAIN_H+35);
assert(left>0&&right<390&&top>0&&bottom<844);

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
 for(const [dx,dy] of [[1e6,1e6],[-1e6,-1e6],[50,-80]]){
  c=moveCamera(c,dx,dy);
  const [x,y]=mapPoint(c,WORLD_X,WORLD_Y),[r,b]=mapPoint(c,WORLD_X+WORLD_W,WORLD_Y+WORLD_H);
  assert(x<.001&&y<.001&&r>w-.001&&b>h-.001);
  const p=worldPoint(c,w*.42,h*.63),q=mapPoint(c,...p);assert(Math.abs(q[0]-w*.42)<.001&&Math.abs(q[1]-h*.63)<.001);
 }
 c=zoomCamera(c,99,w/2,h/2);assert.equal(c.zoom,MAX_ZOOM);
 c=zoomCamera(c,0,w/2,h/2);assert.equal(c.zoom,minimumZoom(w,h));
 const full=makeCamera(w,h,TERRAIN_W/2,TERRAIN_H/2,0),[a,b]=mapPoint(full,-40,-35),[d,e]=mapPoint(full,TERRAIN_W+40,TERRAIN_H+35);
 assert(a>0&&b>0&&d<w&&e<h,"full island overview");
 const normal=makeCamera(w,h),nw=moveCamera(normal,1e6,1e6),se=moveCamera(normal,-1e6,-1e6);assert(nw.cx<0&&nw.cy<0&&se.cx>TERRAIN_W&&se.cy>TERRAIN_H);
}
const base='public/adventure-crafted/home-v3/',runtime=fs.readFileSync(base+'runtime.mjs','utf8'),home=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
assert(runtime.includes('island.enter()')&&runtime.includes('island.leave()')&&runtime.includes('island.destroy()'));
assert(runtime.includes('island.paint(ctx,l,state.showDock!==false)')&&!runtime.includes('function paintIsland(c,a,l,state)'));
assert(home.includes('globalpointermove')&&home.includes('isIslandActive?.()')&&home.includes('this.hits.addChild(islandGesture)'));
assert(runtime.includes("if(view!=='island'){const surface='sapphire';paintAction"));
assert(home.includes('this.islandHomeControls.push(')&&home.includes("node.eventMode = island ? 'none' : 'static'")&&home.includes('this.syncIslandInputMode()'));
const island=fs.readFileSync(base+'island-development.mjs','utf8');
assert(island.indexOf('if(state.built.path)')<island.indexOf('objects.sort((a,b)=>a.y-b.y)'));
assert(island.includes('paintBuildingLife(c,name,w,h,time,animated)')&&island.includes('prepareFireFrames(atlas)')&&island.includes('sceneryTime+=dt'));
assert(island.includes('function showTaskList()')&&island.includes('inside(taskButton,x,y)')&&!island.includes('nextButton'));
for(const f of ['island-terrain-v2.webp','island-buildings-v1.webp','island-actors-v2.webp','island-makar-walk-v2.webp','island-buddy-walk-v2.webp','island-ocean-v3.webp','island-terrain-core-v3.webp','island-pirate-ship-v3.webp','island-sea-actors-v3.webp']){
 const b=fs.readFileSync(base+'assets/island/'+f);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
}
console.log('Island V2.3 PASS: coherent sizes, connected ground path, construction progress, living fire and water lifecycle; navigable sea, full island overview, decorative ship and dolphin paths outside land, independent strolls, two-minute ground-registered idle pauses, distance-synced gait, sparse emotion poses, expanded terrain, task queue, puzzle-only home controls; unique real victories, no replay farming, sequential construction, exact spending, reload, upgrade difference, no re-charge for owned options, storage failure, next zone gate, camera bounds and lazy runtime lifecycle.');

