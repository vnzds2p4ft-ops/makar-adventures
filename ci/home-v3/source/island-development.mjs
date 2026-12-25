// Island Development V2.2. Complete island and open ocean and separately rendered actors. Independent construction state; no mutation of the
// player's campaign, ranking, puzzle, coin, crystal or life records.
export const ISLAND_KEY='makar.island.development.v1';
export const CAMPAIGN_KEY='makar.campaign.completed.v2';
export const LEGACY_CAMPAIGN_KEY='makar.chapter1.completed';
export const WORLD_W=1024,WORLD_H=1536;
// Building/actor world coordinates are unchanged. Only the illustrated
// shore and camera bounds extend into non-buildable ocean.
export const ISLAND_ART=Object.freeze({x:-25,y:-320,w:1074,h:2080});
export const OCEAN_BOUNDS=Object.freeze({left:-1500,top:-1700,right:WORLD_W+1500,bottom:WORLD_H+1700});
const OVERVIEW_W=ISLAND_ART.w+380,OVERVIEW_H=ISLAND_ART.h+260;
export function minimumZoom(w,h){
 const base=Math.max(w/WORLD_W,h/WORLD_H);
 return Math.min(1,Math.min(w/OVERVIEW_W,h/OVERVIEW_H)/base);
}
export const START_CAMERA=Object.freeze({x:510,y:965,zoom:1.24});
const item=(id,label,cost,sprite,width)=>Object.freeze({id,label,cost,sprite,width});
const site=(id,label,zone,x,y,choices)=>Object.freeze({id,label,zone,x,y,choices:Object.freeze(choices)});
export const SITES=Object.freeze([
 site('campfire','Костёр',1,577,1161,[item('standard','Костёр',1,'campfire',99)]),
 site('bench','Скамейка',1,553,1096,[item('standard','Скамейка',1,'bench',112)]),
 site('path','Дорожка',1,503,1251,[item('standard','Каменная дорожка',2,'path',103)]),
 site('garden','Сад',1,305,921,[item('standard','Тропический сад',2,'garden',145)]),
 site('fountain','Фонтан',1,465,632,[item('standard','Каменный фонтан',3,'fountain',161),item('deluxe','Фонтан Атлантиды',4,'fountain-deluxe',178)]),
 site('pier','Причал',1,824,1254,[item('standard','Деревянный причал',4,'pier',194),item('deluxe','Причал с фонарями',5,'pier-deluxe',209)]),
 site('house','Дом Макара',1,433,1156,[item('standard','Дом исследователя',5,'house',162),item('deluxe','Дом приключений',6,'house-deluxe',190)]),
 site('workshop','Мастерская',2,689,919,[item('standard','Мастерская исследователя',4,'workshop',190)]),
]);
export const START_HUT=Object.freeze({x:433,y:1156,sprite:'hut',width:125});
export const SPRITES=Object.freeze({"hut":[42,53,302,263],"campfire":[435,110,220,176],"bench":[763,91,280,197],"path":[1129,69,272,250],"garden":[55,415,262,235],"fountain":[404,407,282,245],"fountain-deluxe":[748,370,313,291],"pier":[1122,390,283,260],"pier-deluxe":[43,726,296,317],"house":[384,735,318,280],"house-deluxe":[737,689,328,361],"workshop":[1102,713,314,329]});
// Ground-registered actor positions remain independent of construction and the
// terrain texture so a later walk controller can use the same scene coordinates.
export const ACTOR_SPRITES=Object.freeze({makar:[134,22,200,407],buddy:[570,200,144,208]});
export const ISLAND_ACTORS=Object.freeze([
 Object.freeze({id:'makar',x:488,y:1195,width:40,sprite:'makar',actor:true}),
 Object.freeze({id:'buddy',x:535,y:1199,width:33,sprite:'buddy',actor:true}),
]);
export const MOTION_FRAMES=Object.freeze({
 makar:[[62,4,110,210,1.048],[289,4,90,211,.857],[507,5,116,209,1.105],[734,5,84,209,.8],[69,225,93,215,.886],[289,224,103,215,.981],[503,224,103,216,.981],[716,225,125,215,1.19]],
 buddy:[[35,16,160,181,1.262],[272,18,143,176,1.128],[476,18,162,179,1.278],[714,20,145,168,1.144],[52,239,140,182,1.104],[266,238,142,183,1.12],[493,235,127,185,1.002],[717,236,133,184,1.049]],
});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const clock=()=>globalThis.performance?.now?.()??Date.now();
// Independent, quiet patrols around the open starter clearing. The left and
// right strolling areas are disjoint, so either actor can pause or react
// without walking through the other actor or a construction footprint.
export const ACTOR_ROUTES=Object.freeze({
 makar:Object.freeze([[488,1195],[445,1210],[480,1231],[495,1208],[453,1194],[488,1195]]),
 buddy:Object.freeze([[535,1199],[596,1195],[569,1229],[603,1212],[550,1190],[535,1199]]),
});
const WALK_STYLE=Object.freeze({
 makar:{firstRest:12000,rests:[116000,127000,113000,139000,124000],speed:27,stride:25,glanceOffset:0},
 buddy:{firstRest:24000,rests:[132000,110000,143000,119000,130000],speed:32,stride:22,glanceOffset:6500},
});
function makeSchedule(id){
 const style=WALK_STYLE[id],points=ACTOR_ROUTES[id];
 const legs=points.slice(0,-1).map((a,i)=>{
  const b=points[i+1],distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return Object.freeze({a,b,distance,walk:Math.round(distance/style.speed*1000+250),rest:style.rests[i],flip:b[0]<a[0]});
 });
 return Object.freeze({...style,legs:Object.freeze(legs),cycle:legs.reduce((sum,l)=>sum+l.walk+l.rest,0)});
}
export const ACTOR_SCHEDULES=Object.freeze({makar:makeSchedule('makar'),buddy:makeSchedule('buddy')});
export const ACTOR_CYCLE_MS=Math.max(...Object.values(ACTOR_SCHEDULES).map(s=>s.firstRest+s.cycle));
function idlePose(actor,point,flip,elapsed,visit,style,initial=false){
 // A relaxed pose is the default. Sparse glances/curiosity are deliberate
 // events, not mandatory laughter at each waypoint. Subtle breathing is
 // ground registered and only repainted during a few short idle windows.
 const offset=style.glanceOffset,variation=initial?0:((visit*7)%5)*1600;
 const peek1=initial?(actor.id==='makar'?4500:8500):13000+offset+variation;
 const peek2=initial?Infinity:55000+offset+variation;
 const peek3=initial?Infinity:91000+offset*.5-variation;
 const looking=elapsed>=peek1&&elapsed<peek1+3100||elapsed>=peek2&&elapsed<peek2+3600;
 const rareJoy=!initial&&visit%4===2&&elapsed>=peek3&&elapsed<peek3+1250;
 const glanceOther=!initial&&elapsed>=peek2&&elapsed<peek2+3600;
 const breathe=looking||rareJoy||(elapsed>2500&&elapsed<5900)||
   (!initial&&elapsed>34000+offset&&elapsed<37500+offset);
 // A tiny, foot-anchored change of height, never a floating idle sprite.
 const scale=breathe?1+0.008*Math.sin(elapsed/420):1;
 return {...actor,x:point[0],y:point[1],flip:glanceOther?!flip:flip,frame:rareJoy?5:looking?6:4,moving:false,bodyScale:scale};
}
function easeTravel(t){
 // Short acceleration/deceleration with a nearly constant middle speed.
 const a=.16,n=1-a;
 if(t<a)return t*t/(2*a*n);
 if(t>1-a)return 1-(1-t)*(1-t)/(2*a*n);
 return (t-a/2)/n;
}
export function actorPose(actor,time,animate=true){
 const style=ACTOR_SCHEDULES[actor.id];
 if(!style||!animate)return {...actor,flip:false,frame:4,moving:false,bodyScale:1};
 const elapsed=Math.max(0,time);
 if(elapsed<style.firstRest)return idlePose(actor,style.legs[0].a,false,elapsed,0,style,true);
 let t=(elapsed-style.firstRest)%style.cycle;
 const loop=Math.floor((elapsed-style.firstRest)/style.cycle);
 for(let i=0;i<style.legs.length;i++){
  const leg=style.legs[i];
  if(t<leg.walk){
   const k=easeTravel(clamp(t/leg.walk,0,1)),travel=leg.distance*k;
   // Footstep cycle is tied to actual ground distance, not to a timer.
   // Slowing down at either end therefore slows the legs as well.
   const phase=travel/style.stride+.25;
   const frame=travel<.6||leg.distance-travel<.6?4:Math.floor(phase*4)%4;
   const bodyScale=frame===4?1:1+.012*Math.sin(phase*Math.PI*4);
   return {...actor,x:leg.a[0]+(leg.b[0]-leg.a[0])*k,y:leg.a[1]+(leg.b[1]-leg.a[1])*k,flip:leg.flip,frame,moving:true,bodyScale};
  }
  t-=leg.walk;
  if(t<leg.rest)return idlePose(actor,leg.b,leg.flip,t,loop*style.legs.length+i,style);
  t-=leg.rest;
 }
 return {...actor,flip:false,frame:4,moving:false,bodyScale:1};
}

function storageOrDefault(store){if(store)return store;try{return globalThis.localStorage;}catch{return undefined;}}
function parse(store,key){try{return JSON.parse(store?.getItem(key)||'null');}catch{return null;}}
export function earnedStars(store){
 store=storageOrDefault(store);
 const primary=parse(store,CAMPAIGN_KEY),legacy=parse(store,LEGACY_CAMPAIGN_KEY);
 const data=Array.isArray(primary)?primary:Array.isArray(legacy)?legacy:[];
 // The campaign writes its canonical completed-level list on a real first
 // win. QA jumping and replaying levels cannot mint additional island stars.
 return new Set(data.filter(n=>Number.isInteger(n)&&n>0&&n<=200)).size;
}
export function cleanIsland(raw){
 const built={};
 if(raw?.version!==1||!raw.built||typeof raw.built!=='object')return {version:1,introduced:false,built};
 // Only a contiguous sequence is accepted. The saved highest purchased
 // variant is the receipt; spent stars are derived, never trusted directly.
 for(const s of SITES){
  const record=raw.built[s.id];
  const current=s.choices.find(c=>c.id===record?.selected),highest=s.choices.find(c=>c.id===record?.highest);
  if(!current||!highest||highest.cost<current.cost)break;
  built[s.id]={selected:current.id,highest:highest.id};
 }
 return {version:1,introduced:raw.introduced===true||Object.keys(built).length>0,built};
}
export function readIsland(store){return cleanIsland(parse(storageOrDefault(store),ISLAND_KEY));}
export function spentStars(state){
 return SITES.reduce((sum,s)=>sum+(s.choices.find(c=>c.id===state.built[s.id]?.highest)?.cost||0),0);
}
export function starBalance(state,store){return Math.max(0,earnedStars(store)-spentStars(state));}
export function nextSite(state){return SITES.find(s=>!state.built[s.id]);}
export function zoneComplete(state,number){return SITES.filter(s=>s.zone===number).every(s=>!!state.built[s.id]);}
export function zoneUnlocked(state,number){return number===1||number===2&&zoneComplete(state,1);}
export function quoteBuild(state,id,choiceId,store){
 const s=SITES.find(s=>s.id===id),choice=s?.choices.find(c=>c.id===choiceId);
 if(!s||!choice)return {ok:false,reason:'unknown',cost:0};
 const old=state.built[id];
 if(!old&&nextSite(state)?.id!==id)return {ok:false,reason:'locked',cost:choice.cost};
 if(old?.selected===choiceId)return {ok:false,reason:'same',cost:0};
 const alreadyPaid=s.choices.find(c=>c.id===old?.highest)?.cost||0,cost=Math.max(0,choice.cost-alreadyPaid);
 const balance=starBalance(state,store);
 return {ok:cost<=balance,reason:cost<=balance?'ready':'stars',cost,balance};
}
export function purchaseBuild(id,choiceId,store){
 store=storageOrDefault(store);
 const state=readIsland(store),quote=quoteBuild(state,id,choiceId,store);
 if(!quote.ok)return {...quote,state};
 if(!store)return {...quote,ok:false,reason:'storage',state};
 const s=SITES.find(s=>s.id===id),choice=s.choices.find(c=>c.id===choiceId);
 const prior=s.choices.find(c=>c.id===state.built[id]?.highest);
 const next={version:1,introduced:true,built:{...state.built,[id]:{selected:choiceId,highest:prior&&prior.cost>choice.cost?prior.id:choiceId}}};
 try{store.setItem(ISLAND_KEY,JSON.stringify(next));}
 catch{return {...quote,ok:false,reason:'storage',state};}
 return {...quote,state:next,balance:starBalance(next,store)};
}
function cameraCenter(value,lo,hi,half){
 return half*2>=hi-lo?(lo+hi)/2:clamp(value,lo+half,hi-half);
}
export function makeCamera(w,h,focusX=START_CAMERA.x,focusY=START_CAMERA.y,zoom=START_CAMERA.zoom){
 const z=clamp(zoom,minimumZoom(w,h),1.8),scale=Math.max(w/WORLD_W,h/WORLD_H)*z;
 const b=OCEAN_BOUNDS;
 return {w,h,zoom:z,scale,cx:cameraCenter(focusX,b.left,b.right,w/(scale*2)),cy:cameraCenter(focusY,b.top,b.bottom,h/(scale*2))};
}
export function mapPoint(camera,x,y){return [(x-camera.cx)*camera.scale+camera.w/2,(y-camera.cy)*camera.scale+camera.h/2];}
export function worldPoint(camera,x,y){return [(x-camera.w/2)/camera.scale+camera.cx,(y-camera.h/2)/camera.scale+camera.cy];}
export function moveCamera(camera,dx,dy){return makeCamera(camera.w,camera.h,camera.cx-dx/camera.scale,camera.cy-dy/camera.scale,camera.zoom);}
export function zoomCamera(camera,zoom,x,y,moveX=x,moveY=y){
 const [wx,wy]=worldPoint(camera,x,y),scale=Math.max(camera.w/WORLD_W,camera.h/WORLD_H)*clamp(zoom,minimumZoom(camera.w,camera.h),1.8);
 return makeCamera(camera.w,camera.h,wx-(moveX-camera.w/2)/scale,wy-(moveY-camera.h/2)/scale,zoom);
}
// Derive the water tile from the same illustration, mirroring only deep
// open water so its repeat has no hard seams. Cache both surfaces per visit.
function makeOceanSurfaces(art){
 if(!globalThis.document?.createElement)return {};
 const tile=document.createElement('canvas');tile.width=400;tile.height=320;
 const t=tile.getContext('2d');if(!t)return {};
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){
  t.save();t.translate(x*400,y*320);t.scale(x?-1:1,y?-1:1);
  t.drawImage(art,200,20,200,160,0,0,200,160);t.restore();
 }
 const shore=document.createElement('canvas');shore.width=art.naturalWidth;shore.height=art.naturalHeight;
 const c=shore.getContext('2d');if(!c)return {tile};
 c.drawImage(art,0,0);
 // The generated coast is already closed. Blend only the outermost
 // water pixels into the open sea; do not fade the cliffs or vegetation.
 c.globalCompositeOperation='destination-in';
 const w=shore.width,h=shore.height;
 let g=c.createLinearGradient(0,0,w,0);
 g.addColorStop(0,'transparent');g.addColorStop(5/w,'black');g.addColorStop(1-5/w,'black');g.addColorStop(1,'transparent');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 g=c.createLinearGradient(0,0,0,h);
 g.addColorStop(0,'transparent');g.addColorStop(95/h,'black');g.addColorStop(1-95/h,'black');g.addColorStop(1,'transparent');
 c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
 return {tile,shore};
}
function paintOcean(c,cam,art,surfaces){
 const [left,top]=worldPoint(cam,0,0),[right,bottom]=worldPoint(cam,cam.w,cam.h);
 c.fillStyle='#086a89';
 if(surfaces.tile)c.fillStyle=c.createPattern(surfaces.tile,'repeat')||c.fillStyle;
 c.fillRect(left-2,top-2,right-left+4,bottom-top+4);
 const a=ISLAND_ART;
 c.drawImage(surfaces.shore||art,a.x,a.y,a.w,a.h);
}
function round(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function plaque(c,x,y,w,h,r=10){
 c.save();c.shadowColor='#102e4785';c.shadowBlur=5;c.shadowOffsetY=2;
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#557f99');g.addColorStop(.22,'#396b88');g.addColorStop(1,'#23465f');
 round(c,x,y,w,h,r);c.fillStyle=g;c.fill();c.shadowBlur=0;c.strokeStyle='#a4bdc6';c.lineWidth=1;c.stroke();c.restore();
}
function text(c,txt,x,y,size,align='center',color='#fff3d4'){
 c.save();c.textAlign=align;c.textBaseline='middle';c.font='900 '+size+'px "Makar Sapphire Soft","Arial Rounded MT Bold",system-ui,sans-serif';c.fillStyle=color;c.strokeStyle='#15334ba8';c.lineWidth=Math.max(.6,size*.08);c.lineJoin='round';c.strokeText(String(txt),x,y);c.fillText(String(txt),x,y);c.restore();
}
function star(c,x,y,r){
 c.save();c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.46:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*d,y+Math.sin(a)*d);}c.closePath();
 const g=c.createLinearGradient(0,y-r,0,y+r);g.addColorStop(0,'#fff1a4');g.addColorStop(.48,'#f6c649');g.addColorStop(1,'#bd7d22');c.fillStyle=g;c.strokeStyle='#9c641e';c.lineWidth=Math.max(.8,r*.10);c.fill();c.stroke();c.restore();
}
function loadImage(name){
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Island art unavailable'));img.src=new URL('assets/island/'+name+'?v=3',import.meta.url).href;});
}
const inside=(b,x,y)=>b&&x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]&&y<=b[1]+b[3];
function selected(s,state){return s.choices.find(c=>c.id===state.built[s.id]?.selected);}
function paintSprite(c,atlas,name,x,y,w,k=1,alpha=1){
 const r=SPRITES[name];if(!r)return;
 const h=w*r[3]/r[2];c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(k,k);
 // A soft contact shadow anchors the alpha artwork to the shared terrain.
 if(name!=='path'){
  c.save();c.translate(0,-w*.035);c.scale(w*.49,w*.17);
  const shadow=c.createRadialGradient(0,0,0,0,0,1);shadow.addColorStop(0,'rgba(37,45,25,.36)');shadow.addColorStop(.55,'rgba(37,45,25,.19)');shadow.addColorStop(1,'rgba(37,45,25,0)');c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
 }
 // Every object is individually rendered and bottom-registered to the map.
 c.drawImage(atlas,...r,-w*.5,-h*.90,w,h);c.restore();
}
function paintActor(c,art,o,motion){
 const movingArt=motion?.[o.sprite],f=movingArt&&MOTION_FRAMES[o.sprite]?.[o.frame];
 const r=f?f.slice(0,4):ACTOR_SPRITES[o.sprite],w=f?o.width*f[4]:o.width,h=w*r[3]/r[2];
 c.save();c.translate(o.x,o.y);c.save();c.scale(w*.57,w*.21);
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(39,45,23,.36)');g.addColorStop(1,'rgba(39,45,23,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 c.scale(o.flip?-1:1,o.bodyScale??1);
 c.drawImage(f?movingArt:art,...r,-w/2,-h,w,h);c.restore();
}
function paintTaskIcon(c,x,y,d,ready){
 plaque(c,x,y,d,d,d*.24);
 c.save();c.translate(x,y);
 // Compact clipboard, native sapphire and parchment colours.
 round(c,d*.23,d*.22,d*.54,d*.64,d*.085);c.fillStyle='#eac88c';c.fill();
 c.strokeStyle='#ad7738';c.lineWidth=1;c.stroke();
 round(c,d*.35,d*.13,d*.30,d*.18,d*.065);c.fillStyle='#dbac4e';c.fill();c.stroke();
 for(let i=0;i<3;i++){
  const yy=d*(.40+.15*i);
  c.beginPath();c.moveTo(d*.30,yy);c.lineTo(d*.35,yy+d*.045);c.lineTo(d*.43,yy-d*.045);
  c.strokeStyle='#487d43';c.lineCap='round';c.lineJoin='round';c.lineWidth=d*.055;c.stroke();
  c.beginPath();c.moveTo(d*.50,yy);c.lineTo(d*.67,yy);c.strokeStyle='#a77e46';c.lineWidth=d*.035;c.stroke();
 }
 if(ready){c.beginPath();c.arc(d*.86,d*.12,d*.12,0,Math.PI*2);c.fillStyle='#f5c956';c.fill();c.strokeStyle='#825322';c.lineWidth=1;c.stroke();}
 c.restore();
}
function addNode(parent,tag,txt,styles={}){
 const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;Object.assign(el.style,styles);parent.appendChild(el);return el;
}
function reducedMotion(){return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;}
export function createIslandDevelopment({markDirty=()=>{},store,loadArt=loadImage}={}){
 store=storageOrDefault(store);
 let active=false,disposed=false,terrain,atlas,actorArt,oceanSurfaces={},motionArt={},loading=false,failed=false,l,cam,loadGeneration=0;
 let state=readIsland(store),balance=starBalance(state,store),signature='';
 let modal,animation,taskButton,upgradeTargets=[],viewTargets=[],actorTargets=[],drag=false,gesture=false,lastRefresh=0;
 const actorTimes={makar:0,buddy:0},reactionUntil={makar:0,buddy:0};
 let lastMotion=0,lastMotionPaint=0,lastActorKey='';
 const pointers=new Map();
 function repaint(){if(!disposed)markDirty();}
 function refresh(){
  const next=readIsland(store),b=starBalance(next,store),sig=JSON.stringify([next,b]);
  if(sig===signature)return false;
  state=next;balance=b;signature=sig;return true;
 }
 function ensureArt(){
  if(terrain&&atlas&&actorArt||loading||disposed)return;
  loading=true;failed=false;repaint();const generation=++loadGeneration;
  Promise.all([loadArt('island-terrain-v3.webp'),loadArt('island-buildings-v1.webp'),loadArt('island-actors-v2.webp')]).then(([t,a,actors])=>{
   if(disposed||!active||generation!==loadGeneration)return;terrain=t;atlas=a;actorArt=actors;oceanSurfaces=makeOceanSurfaces(t);failed=false;
   refresh();
   // Motion textures are optional for startup and lazy-loaded only in island
   // mode. If they fail, the same actors stay in their original idle poses.
   for(const id of ['makar','buddy'])loadArt('island-'+id+'-walk-v2.webp').then(im=>{
    if(active&&!disposed&&generation===loadGeneration){motionArt[id]=im;repaint();}
   }).catch(()=>{});
   if(!state.introduced&&!state.built.house){
    if(!reducedMotion())animation={id:'hut',start:globalThis.performance?.now?.()??Date.now()};
    // Free starter home is recorded only after its art loads. No stars spent.
    try{store?.setItem(ISLAND_KEY,JSON.stringify({...state,introduced:true}));refresh();}catch{}
   }
  }).catch(()=>{if(!disposed&&active&&generation===loadGeneration)failed=true;}).finally(()=>{if(generation===loadGeneration){loading=false;repaint();}});
 }
 function enter(){active=true;lastMotion=clock();lastMotionPaint=0;lastActorKey='';reactionUntil.makar=reactionUntil.buddy=0;refresh();ensureArt();}
 function closeDialog(){const old=modal;modal=undefined;if(old){try{old.close?.();}catch{}old.remove();}}
 function leave(){active=false;pointers.clear();drag=false;gesture=false;closeDialog();animation=undefined;loadGeneration++;loading=false;terrain=atlas=actorArt=undefined;oceanSurfaces={};motionArt={};}
 function focus(s){
  if(!cam||!s)return;
  // Keep the requested construction as close as possible to the play area,
  // with the extended camera allowed to cross the shoreline.
  cam=makeCamera(cam.w,cam.h,s.x,s.y,Math.max(1,cam.zoom));repaint();
 }
 function marker(c,s,locked=false){
  const [x,y]=mapPoint(cam,s.x,s.y-27),u=l.u,r=Math.max(12,u*.038);
  if(y<l.toggle[1]+l.toggle[3]+r||y>l.barY-r)return;
  c.save();c.globalAlpha=locked?.8:1;c.shadowColor='#15354795';c.shadowOffsetY=2;c.shadowBlur=4;
  c.beginPath();c.arc(x,y,r*1.16,0,Math.PI*2);c.fillStyle=locked?'#385260':'#295b75';c.fill();c.shadowBlur=0;c.lineWidth=1.6;c.strokeStyle=locked?'#9badb1':'#e0c170';c.stroke();
  if(locked){round(c,x-r*.42,y-r*.02,r*.84,r*.65,2);c.fillStyle='#e0d3a4';c.fill();c.beginPath();c.arc(x,y-r*.04,r*.32,Math.PI,0);c.strokeStyle='#e0d3a4';c.lineWidth=2.6;c.stroke();}
  else star(c,x,y,r*.72);
  c.restore();viewTargets.push({site:s,box:[x-r*1.4,y-r*1.4,r*2.8,r*2.8],locked});
 }
 function currentActorPose(actor,now,animate){
  const o=actorPose(actor,actorTimes[actor.id],animate);
  const remaining=Math.max(0,reactionUntil[actor.id]-now);
  if(animate&&remaining>0){
   o.frame=5;o.moving=false;o.bodyScale=1+.025*Math.sin(Math.PI*clamp(1-remaining/1700,0,1));
  }
  return o;
 }
 function paint(c,layout,showHud=true){
  l=layout;if(!cam||cam.w!==l.w||cam.h!==l.h)cam=makeCamera(l.w,l.h,cam?.cx??START_CAMERA.x,cam?.cy??START_CAMERA.y,cam?.zoom??START_CAMERA.zoom);
  viewTargets=[];upgradeTargets=[];actorTargets=[];taskButton=undefined;
  if(!terrain||!atlas||!actorArt){
   c.fillStyle='#244b65';c.fillRect(0,0,l.w,l.h);
   text(c,failed?'Не удалось загрузить остров':'Готовим остров…',l.w/2,l.h*.48,l.u*.048);
   if(failed)text(c,'Коснитесь, чтобы повторить',l.w/2,l.h*.54,l.u*.035);
   return;
  }
  const [ox,oy]=mapPoint(cam,0,0);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.translate(ox,oy);c.scale(cam.scale,cam.scale);
  paintOcean(c,cam,terrain,oceanSurfaces);
  if(!zoneUnlocked(state,2)){
   const s=SITES.find(s=>s.id==='workshop');
   const g=c.createRadialGradient(s.x,s.y-45,32,s.x,s.y-45,145);
   g.addColorStop(0,'rgba(16,35,41,.34)');g.addColorStop(1,'rgba(16,35,41,0)');
   c.fillStyle=g;c.fillRect(s.x-145,s.y-190,290,290);
  }
  const canWalk=!!motionArt.makar&&!!motionArt.buddy&&!reducedMotion();
  const poseNow=clock(),objects=ISLAND_ACTORS.map(actor=>currentActorPose(actor,poseNow,canWalk));
  if(!state.built.house)objects.push({...START_HUT,id:'hut'});
  for(const s of SITES){const v=selected(s,state);if(v)objects.push({id:s.id,x:s.x,y:s.y,sprite:v.sprite,width:v.width,site:s});}
  objects.sort((a,b)=>a.y-b.y);
  const now=globalThis.performance?.now?.()??Date.now();
  for(const o of objects){
   let k=1,alpha=1;
   if(animation?.id===o.id){
    const t=clamp((now-animation.start)/560,0,1);
    k=.28+.72*(1-Math.pow(1-t,3))+.12*Math.sin(Math.PI*t);alpha=Math.min(1,t*3);
    if(t<1)for(let i=0;i<8;i++){
     const a=Math.PI*2*i/8,rad=o.width*(.17+t*.36);c.save();c.globalAlpha=(1-t)*.65;c.beginPath();c.ellipse(o.x+Math.cos(a)*rad,o.y+Math.sin(a)*rad*.43,5+9*t,4+5*t,0,0,Math.PI*2);c.fillStyle='#e4c89b';c.fill();c.restore();
    }
   }
   if(o.actor){
    paintActor(c,actorArt,o,motionArt);
    const [x,y]=mapPoint(cam,o.x,o.y),w=o.width*cam.scale,h=w*(o.id==='makar'?2.1:1.5);
    actorTargets.push({id:o.id,box:[x-w*.72,y-h,w*1.44,h+w*.18]});
   }
   else paintSprite(c,atlas,o.sprite,o.x,o.y,o.width,k,alpha);
   if(o.site?.choices.length>1){
    const r=SPRITES[o.sprite],h=o.width*r[3]/r[2],a=mapPoint(cam,o.x-o.width*.5,o.y-h*.90);
    upgradeTargets.push({site:o.site,box:[a[0],a[1],o.width*cam.scale,h*cam.scale]});
   }
  }
  c.restore();
  if(!showHud)return;
  const next=nextSite(state);
  if(next)marker(c,next);
  if(!zoneUnlocked(state,2))marker(c,SITES.find(s=>s.id==='workshop'),true);
  // Fixed compact HUD, independent of map camera. Existing top/dock and
  // puzzle-only home controls are not rendered in island view.
  const u=l.u,tw=u*.19,th=u*.082,tx=l.x+u*.775,ty=l.toggle[1]+(l.toggle[3]-th)/2;
  plaque(c,tx,ty,tw,th,th*.46);star(c,tx+th*.58,ty+th/2,th*.30);text(c,balance,tx+tw*.65,ty+th/2,u*.043);
  // The map itself stays unobstructed: the construction queue lives in
  // a small corner control, rather than a banner over the camp.
  const d=u*.115,bx=l.x+u*.035,by=l.toggle[1]+l.toggle[3]+u*.018;
  taskButton=[bx,by,d,d];paintTaskIcon(c,bx,by,d,!!next&&balance>=next.choices[0].cost);
 }
 function showTaskList(){
  if(!active||disposed||modal||!atlas||typeof document==='undefined')return;
  refresh();
  const d=document.createElement('dialog');modal=d;d.className='makar-island-build-v1';
  Object.assign(d.style,{padding:'0',border:'1.5px solid #a1bdcb',borderRadius:'20px',width:'min(88vw, 400px)',maxHeight:'76dvh',overflow:'auto',background:'linear-gradient(155deg,#49758e,#24465f 75%)',color:'#fff2d3',boxShadow:'0 12px 38px #122f4bb5',fontFamily:'"Makar Sapphire Soft","Arial Rounded MT Bold",system-ui,sans-serif',fontWeight:'900',position:'fixed',margin:'auto',zIndex:'10000'});
  d.setAttribute('aria-label','Строительство');
  const head=addNode(d,'div',undefined,{position:'sticky',top:'0',zIndex:'1',padding:'14px 44px 12px',fontSize:'22px',textAlign:'center',background:'linear-gradient(#608da9,#345e7a)',borderBottom:'1px solid #91acba'});
  head.textContent='Строительство';
  const close=addNode(head,'button','×',{position:'absolute',right:'10px',top:'8px',borderRadius:'50%',background:'#315875',color:'#fff2d3',border:'1px solid #a7c4d3',fontSize:'25px',width:'34px',height:'34px',lineHeight:'29px',fontWeight:'900'});
  close.setAttribute('aria-label','Закрыть');close.onclick=closeDialog;
  const body=addNode(d,'div',undefined,{padding:'12px 13px 16px'});
  addNode(body,'div','★ '+balance,{textAlign:'center',fontSize:'20px',color:'#f9d57c',marginBottom:'12px'});
  const next=nextSite(state);
  for(const zone of [1,2]){
   const sites=SITES.filter(s=>s.zone===zone),done=sites.filter(s=>state.built[s.id]).length;
   const header=addNode(body,'div',zone===1?'Лагерь Макара':'Следующая территория',{display:'flex',justifyContent:'space-between',fontSize:'15px',color:'#e8d9b3',margin:'9px 0 6px'});
   addNode(header,'span',done+'/'+sites.length,{color:'#f9d57c'});
   for(const s of sites){
    const old=state.built[s.id],current=next?.id===s.id,enabled=current||!!old&&s.choices.length>1;
    const v=selected(s,state)||s.choices[0];
    const row=addNode(body,'button',undefined,{display:'grid',gridTemplateColumns:'48px minmax(0,1fr) auto',alignItems:'center',gap:'8px',padding:'5px 10px 5px 5px',margin:'0 0 6px',width:'100%',minHeight:'57px',borderRadius:'12px',border:current?'1.5px solid #e6c771':'1px solid #789aaa',background:current?'linear-gradient(#527b90,#32576e)':'#284e66',color:'#fff2d3',font:'inherit',textAlign:'left',opacity:current||old?'1':'.58',cursor:enabled?'pointer':'default'});
    row.disabled=!enabled;row.setAttribute('data-island-site',s.id);
    const img=addNode(row,'canvas',undefined,{width:'48px',height:'44px'});
    img.width=96;img.height=88;const ic=img.getContext('2d'),r=SPRITES[v.sprite],k=Math.min(92/r[2],84/r[3]);
    ic.drawImage(atlas,...r,(96-r[2]*k)/2,(88-r[3]*k)/2,r[2]*k,r[3]*k);
    const labels=addNode(row,'div',undefined,{minWidth:'0'});
    addNode(labels,'div',s.label,{fontSize:'15px',lineHeight:'1.22'});
    addNode(labels,'div',old?'Построено':current?'Следующее задание':'Закрыто',{fontSize:'11px',marginTop:'3px',color:old?'#c2deb0':current?'#f9d57c':'#b5c9d1'});
    addNode(row,'span',old?'✓':current?'★ '+s.choices[0].cost:'★ '+s.choices[0].cost,{fontSize:'16px',color:old?'#abdf9a':'#f4d37e',whiteSpace:'nowrap'});
    if(enabled)row.onclick=()=>{closeDialog();showDialog(s);};
   }
  }
  d.addEventListener('cancel',e=>{e.preventDefault();closeDialog();});d.addEventListener('close',()=>{if(modal===d)modal=undefined;d.remove();});
  document.body.appendChild(d);try{d.showModal();}catch{d.setAttribute('open','');}
 }
 function showDialog(s){
  if(!active||disposed||modal||!atlas||!s)return;
  refresh();const old=state.built[s.id];
  if(!old&&nextSite(state)?.id!==s.id&&zoneUnlocked(state,s.zone))return;
  if(typeof document==='undefined')return;
  focus(s);
  const d=document.createElement('dialog');modal=d;d.className='makar-island-build-v1';
  Object.assign(d.style,{padding:'0',border:'1.5px solid #94b4c5',borderRadius:'21px',width:'min(86vw, 390px)',maxHeight:'78dvh',overflow:'auto',background:'linear-gradient(155deg,#4c7894,#24465f 72%)',color:'#fff2d3',boxShadow:'0 12px 38px #122f4bb5',fontFamily:'"Makar Sapphire Soft","Arial Rounded MT Bold",system-ui,sans-serif',fontWeight:'900',textAlign:'center',position:'fixed',margin:'auto',zIndex:'10000'});
  d.setAttribute('aria-label',s.label);
  const head=addNode(d,'div',undefined,{padding:'15px 42px 11px',fontSize:'23px',background:'linear-gradient(#608da9,#345e7a)',borderBottom:'1px solid #91acba'});
  head.textContent=s.label;
  const close=addNode(d,'button','×',{position:'absolute',right:'12px',top:'8px',borderRadius:'50%',background:'#315875',color:'#fff2d3',border:'1px solid #a7c4d3',fontSize:'26px',width:'34px',height:'34px',lineHeight:'29px',fontWeight:'900'});
  close.setAttribute('aria-label','Закрыть');close.onclick=closeDialog;
  const body=addNode(d,'div',undefined,{padding:'13px 14px 17px'});
  const starLine=addNode(body,'div','★ '+balance,{fontSize:'19px',color:'#f9d57c',marginBottom:'10px'});
  if(!zoneUnlocked(state,s.zone)){
   addNode(body,'div','Завершите строительство лагеря Макара, чтобы открыть эту территорию.',{fontSize:'17px',lineHeight:'1.35',padding:'10px 3px 18px'});
  }else{
   const options=addNode(body,'div',undefined,{display:'grid',gridTemplateColumns:s.choices.length>1?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)',gap:'9px'});
   let choiceId=old?.selected===s.choices[0].id&&s.choices.length>1?s.choices[1].id:s.choices[0].id;
   if(s.choices.length===1)choiceId=s.choices[0].id;
   const buttons=[];
   for(const v of s.choices){
    const card=addNode(options,'button',undefined,{display:'flex',alignItems:'center',flexDirection:'column',justifyContent:'space-between',padding:'9px 5px',borderRadius:'14px',background:'#234c66',border:'1.5px solid #809faf',minWidth:'0',color:'#fff1d1',font:'inherit',cursor:'pointer'});
    const img=addNode(card,'canvas',undefined,{width:'100%',height:'112px',objectFit:'contain'});
    img.width=200;img.height=146;const ic=img.getContext('2d'),r=SPRITES[v.sprite],scale=Math.min(190/r[2],136/r[3]);
    ic.drawImage(atlas,...r,(200-r[2]*scale)/2,(146-r[3]*scale)/2,r[2]*scale,r[3]*scale);
    addNode(card,'div',v.label,{fontSize:'14px',lineHeight:'1.15',minHeight:'35px'});
    const quote=quoteBuild(state,s.id,v.id,store);
    addNode(card,'div',old?.selected===v.id?'Установлено':quote.cost===0?'Открыто':'★ '+quote.cost,{fontSize:'16px',color:'#f8d077',paddingTop:'5px'});
    card.onclick=()=>{choiceId=v.id;update();};buttons.push({card,id:v.id});
   }
   const message=addNode(body,'div','',{marginTop:'10px',fontSize:'14px',minHeight:'20px'});
   const go=addNode(body,'button','',{display:'block',width:'100%',padding:'12px 9px',border:'1px solid #b8d08d',borderRadius:'12px',font:'inherit',fontSize:'17px',background:'linear-gradient(#87b45f,#477b36)',color:'#fff7d7',boxShadow:'0 3px 0 #244a37',cursor:'pointer'});
   function update(){
    refresh();const q=quoteBuild(state,s.id,choiceId,store);starLine.textContent='★ '+balance;
    for(const {card,id} of buttons){card.style.borderColor=id===choiceId?'#ffd778':'#809faf';card.style.boxShadow=id===choiceId?'inset 0 0 0 1px #ffd778':'none';card.setAttribute('aria-pressed',String(id===choiceId));}
    message.textContent=q.reason==='stars'?'Не хватает звёзд. Пройдите новые уровни.':q.reason==='same'?'Этот вариант уже установлен.':'';
    go.disabled=!q.ok;go.style.opacity=q.ok?'1':'.55';go.textContent=q.reason==='same'?'Установлено':q.cost?(old?'Установить за ★ ':'Построить за ★ ')+q.cost:'Установить';
   }
   go.onclick=()=>{
    const result=purchaseBuild(s.id,choiceId,store);
    if(!result.ok){update();if(result.reason==='storage')message.textContent='Не удалось сохранить. Попробуйте ещё раз.';return;}
    state=result.state;refresh();closeDialog();focus(s);
    if(!reducedMotion())animation={id:s.id,start:globalThis.performance?.now?.()??Date.now()};
    repaint();
   };
   update();
  }
  d.addEventListener('cancel',e=>{e.preventDefault();closeDialog();});d.addEventListener('close',()=>{if(modal===d)modal=undefined;d.remove();});
  document.body.appendChild(d);
  try{d.showModal();}catch{d.setAttribute('open','');}
 }
 function click(x,y){
  if(failed&&!loading){ensureArt();return;}
  if(!terrain||!atlas||!actorArt)return;
  if(inside(taskButton,x,y)){showTaskList();return;}
  const target=viewTargets.find(t=>inside(t.box,x,y));if(target){showDialog(target.site);return;}
  const actor=[...actorTargets].reverse().find(t=>inside(t.box,x,y));
  if(actor){if(!reducedMotion()&&motionArt[actor.id]){reactionUntil[actor.id]=clock()+1700;repaint();}return;}
  const built=[...upgradeTargets].reverse().find(t=>inside(t.box,x,y));if(built)showDialog(built.site);
 }
 function pointer(phase,id,x,y){
  if(!active||disposed||!cam||modal)return false;
  if(phase==='down'){
   if(pointers.size===0){drag=false;gesture=false;}
   pointers.set(id,{x,y,startX:x,startY:y});if(pointers.size>1){drag=true;gesture=true;}
   return false;
  }
  const p=pointers.get(id);if(!p)return false;
  if(phase==='move'){
   const oldX=p.x,oldY=p.y;p.x=x;p.y=y;
   if(pointers.size>=2){
    const other=[...pointers.entries()].find(([key])=>key!==id)?.[1];if(!other)return false;
    const d1=Math.hypot(oldX-other.x,oldY-other.y),d2=Math.hypot(x-other.x,y-other.y);
    if(d1>3)cam=zoomCamera(cam,cam.zoom*d2/d1,(oldX+other.x)/2,(oldY+other.y)/2,(x+other.x)/2,(y+other.y)/2);
    drag=true;gesture=true;repaint();return true;
   }
   if(!drag&&Math.hypot(x-p.startX,y-p.startY)>6)drag=true;
   if(drag){cam=moveCamera(cam,x-oldX,y-oldY);repaint();return true;}return false;
  }
  pointers.delete(id);
  if(phase==='up'&&!drag&&!gesture)click(x,y);
  if(!pointers.size){drag=false;gesture=false;}
  return false;
 }
 function wheel(x,y,delta){
  if(!active||disposed||!cam||modal)return false;
  cam=zoomCamera(cam,cam.zoom*Math.exp(-delta*.0015),x,y);repaint();return true;
 }
 function tick(){
  if(!active||disposed)return false;
  const current=clock();
  let changed=false;if(current-lastRefresh>400){lastRefresh=current;changed=refresh();}
  // Cap island texture uploads to 20 fps; animation is suspended behind
  // dialogs, in background tabs, with Reduce Motion, and outside this view.
  const dt=Math.min(100,Math.max(0,current-lastMotion));lastMotion=current;
  if(!modal&&!globalThis.document?.hidden&&!reducedMotion()&&motionArt.makar&&motionArt.buddy){
   for(const actor of ISLAND_ACTORS)if(current>=reactionUntil[actor.id])actorTimes[actor.id]+=dt;
   if(current-lastMotionPaint>=50){
    lastMotionPaint=current;
    const actorKey=ISLAND_ACTORS.map(a=>{const p=currentActorPose(a,current,true);return [Math.round(p.x*2),Math.round(p.y*2),p.frame,p.flip,Math.round(p.bodyScale*160)];}).flat().join(':');
    if(actorKey!==lastActorKey){lastActorKey=actorKey;changed=true;}
   }
  }
  if(animation){const now=globalThis.performance?.now?.()??Date.now();if(now-animation.start>590)animation=undefined;return true;}
  return changed;
 }
 function paintWhenActive(c,layout,showHud){if(active)paint(c,layout,showHud);}
 function destroy(){disposed=true;leave();terrain=atlas=actorArt=undefined;oceanSurfaces={};motionArt={};}
 return {enter,leave,paint:paintWhenActive,pointer,wheel,tick,destroy};
}


