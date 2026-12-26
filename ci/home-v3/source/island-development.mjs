// Island Development V2.3. Ground-registered construction, coherent scale and living building details. Independent construction state; no mutation of the
// player's campaign, ranking, puzzle, coin, crystal or life records.
export const ISLAND_KEY='makar.island.development.v1';
export const CAMPAIGN_KEY='makar.campaign.completed.v2';
export const LEGACY_CAMPAIGN_KEY='makar.chapter1.completed';
// Existing construction coordinates remain in the unchanged 1024×1536
// land coordinate system. Only the navigable sea extends beyond it.
export const TERRAIN_W=1024,TERRAIN_H=1536;
export const WORLD_X=-1500,WORLD_Y=-1700,WORLD_W=4024,WORLD_H=4936;
const OCEAN_ART=Object.freeze({x:-384,y:-576,w:1792,h:2688});
export const MIN_ZOOM=4/7,MAX_ZOOM=1.8;
export const START_CAMERA=Object.freeze({x:510,y:965,zoom:1.16});
const item=(id,label,cost,sprite,width)=>Object.freeze({id,label,cost,sprite,width});
const site=(id,label,zone,x,y,choices)=>Object.freeze({id,label,zone,x,y,choices:Object.freeze(choices)});
export const SITES=Object.freeze([
 site('campfire','Костёр',1,578,1159,[item('standard','Костёр',1,'campfire',72)]),
 site('bench','Скамейка',1,549,1104,[item('standard','Скамейка',1,'bench',64)]),
 site('path','Дорожка',1,402,1181,[item('standard','Каменная дорожка',2,'path',113)]),
 site('garden','Сад',1,305,921,[item('standard','Тропический сад',2,'garden',102)]),
 site('fountain','Фонтан',1,465,632,[item('standard','Каменный фонтан',3,'fountain',116),item('deluxe','Фонтан Атлантиды',4,'fountain-deluxe',132)]),
 site('pier','Причал',1,804,1237,[item('standard','Деревянный причал',4,'pier',124),item('deluxe','Причал с фонарями',5,'pier-deluxe',142)]),
 site('house','Дом Макара',1,429,1159,[item('standard','Дом исследователя',5,'house',151),item('deluxe','Дом приключений',6,'house-deluxe',172)]),
 site('workshop','Мастерская',2,701,908,[item('standard','Мастерская исследователя',4,'workshop',146)]),
]);
export const START_HUT=Object.freeze({x:429,y:1159,sprite:'hut',width:136});
export const SPRITES=Object.freeze({"hut":[42,53,302,263],"campfire":[435,110,220,176],"bench":[763,91,280,197],"path":[1129,69,272,250],"garden":[55,415,262,235],"fountain":[404,407,282,245],"fountain-deluxe":[748,370,313,291],"pier":[1122,390,283,260],"pier-deluxe":[43,726,296,317],"house":[384,735,318,280],"house-deluxe":[737,689,328,361],"workshop":[1102,713,314,329]});
// A real walkway joins the existing southwest entrance at (365,1227) to
// the front/right entrance of the hut and its two house replacements.
// It is painted below ALL furniture and characters, never as a loose prop.
export const CAMP_PATH=Object.freeze([[365,1227],[354,1207],[365,1190],[389,1179],[416,1177],[437,1163],[448,1146]].map(p=>Object.freeze(p)));
export const CAMP_PATH_WIDTH=21;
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
// Visual territories follow the existing construction chain without rewriting saved purchases.
export function islandOpenTerritories(state){
 const built=state.built;
 return ['camp',...(built.path?['garden']:[]),...(built.garden?['plaza']:[]),...(built.fountain?['beach']:[]),...(built.house?['workshop']:[])];
}
const TERRITORY_CLEARINGS=Object.freeze({
 camp:[[490,1160,230,176],[410,1220,96,110]],
 garden:[[305,922,190,155],[393,1040,100,115]],
 plaza:[[465,632,155,155],[406,760,105,150]],
 beach:[[804,1237,162,155],[660,1200,120,83]],
 workshop:[[701,908,190,148],[591,912,101,103]],
});
// Only original source detail is enhanced; never upscale or alter the map's geometry.
export function polishSceneArt(art,edgeOnly=false){
 if(!globalThis.document?.createElement||!art)return art;
 try{
  const w=art.naturalWidth||art.width,h=art.naturalHeight||art.height;
  if(!w||!h||w*h>4000000)return art;
  const out=document.createElement('canvas');out.width=w;out.height=h;
  const c=out.getContext('2d',{willReadFrequently:true});if(!c)return art;c.drawImage(art,0,0);
  const d=c.getImageData(0,0,w,h),src=new Uint8ClampedArray(d.data),p=d.data;
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
   const i=(y*w+x)*4,alpha=src[i+3];
   if(edgeOnly){
    if(alpha<21){p[i+3]=0;continue;}
    const near=Math.min(src[i-4+3],src[i+4+3],src[i-w*4+3],src[i+w*4+3],src[i-8+3],src[i+8+3],src[i-w*8+3],src[i+w*8+3]);
    // Matte fringe compensation: remove only pale pixels close to transparent edges.
    const lo=Math.min(src[i],src[i+1],src[i+2]),hi=Math.max(src[i],src[i+1],src[i+2]);
    if(near<35&&lo>146&&hi-lo<66)p[i+3]=Math.round(alpha*.23);
    else if(alpha<80&&near<10)p[i+3]=Math.round(alpha*.58);
   }else if(alpha>245&&src[i-1]>245&&src[i+7]>245&&src[i-w*4+3]>245&&src[i+w*4+3]>245){
    for(let k=0;k<3;k++){const q=i+k,avg=(src[q-4]+src[q+4]+src[q-w*4]+src[q+w*4])/4;p[q]=src[q]+clamp((src[q]-avg)*.24,-12,12);}
   }
  }
  c.putImageData(d,0,0);return out;
 }catch{return art;}
}
function makeTerritoryShade(terrain,open){
 if(!globalThis.document?.createElement)return null;
 try{
  const c=document.createElement('canvas');c.width=TERRAIN_W;c.height=TERRAIN_H;
  const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
  ctx.drawImage(terrain,0,0,TERRAIN_W,TERRAIN_H);
  const d=ctx.getImageData(0,0,TERRAIN_W,TERRAIN_H);
  const clearings=open.flatMap(name=>TERRITORY_CLEARINGS[name]);
  for(let y=0;y<TERRAIN_H;y++)for(let x=0;x<TERRAIN_W;x++){
   const i=(y*TERRAIN_W+x)*4,r=d.data[i],g=d.data[i+1],b=d.data[i+2],a=d.data[i+3];
   // Blue sea retains its colour; overgrown land remains legible in cool shade.
   const sea=clamp((Math.min(g,b)-r-16)/42,0,1);
   let cleared=0;
   for(const [cx,cy,rx,ry] of clearings){
    const dx=(x-cx)/rx,dy=(y-cy)/ry,dist2=dx*dx+dy*dy;
    if(dist2>=1)continue;
    const t=clamp((1-Math.sqrt(dist2))/.22,0,1);cleared=Math.max(cleared,t*t*(3-2*t));if(cleared===1)break;
   }
   d.data[i]=10;d.data[i+1]=28;d.data[i+2]=25;d.data[i+3]=Math.round(a*.59*(1-sea*.94)*(1-cleared));
  }
  ctx.putImageData(d,0,0);return c;
 }catch{return null;}
}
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
export function minimumZoom(w,h){const base=Math.max(w/TERRAIN_W,h/TERRAIN_H);return Math.max(Math.max(w/WORLD_W,h/WORLD_H)/base,Math.min(MIN_ZOOM,Math.min(w/(TERRAIN_W+150),h/(TERRAIN_H+340))/base));}
function cameraScale(w,h,zoom){return Math.max(w/TERRAIN_W,h/TERRAIN_H)*clamp(zoom,minimumZoom(w,h),MAX_ZOOM);}
export function makeCamera(w,h,focusX=START_CAMERA.x,focusY=START_CAMERA.y,zoom=START_CAMERA.zoom){
 const z=clamp(zoom,minimumZoom(w,h),MAX_ZOOM),scale=cameraScale(w,h,z);
 const hw=w/(scale*2),hh=h/(scale*2);
 return {w,h,zoom:z,scale,cx:clamp(focusX,WORLD_X+hw,WORLD_X+WORLD_W-hw),cy:clamp(focusY,WORLD_Y+hh,WORLD_Y+WORLD_H-hh)};
}
export function mapPoint(camera,x,y){return [(x-camera.cx)*camera.scale+camera.w/2,(y-camera.cy)*camera.scale+camera.h/2];}
export function worldPoint(camera,x,y){return [(x-camera.w/2)/camera.scale+camera.cx,(y-camera.h/2)/camera.scale+camera.cy];}
export function moveCamera(camera,dx,dy){return makeCamera(camera.w,camera.h,camera.cx-dx/camera.scale,camera.cy-dy/camera.scale,camera.zoom);}
export function zoomCamera(camera,zoom,x,y,moveX=x,moveY=y){
 const [wx,wy]=worldPoint(camera,x,y),scale=cameraScale(camera.w,camera.h,zoom);
 return makeCamera(camera.w,camera.h,wx-(moveX-camera.w/2)/scale,wy-(moveY-camera.h/2)/scale,zoom);
}

// Decorative nautical life. All routes are outside the land rectangle;
// these have no SITES, quests, prices, hit areas, or saved state.
export const SEA_SHIP_PATH=Object.freeze([[925,1665],[1175,1585],[1260,1040],[1250,360],[1250,-130],[910,-350],[220,-355],[-235,-255],[-255,390],[-260,1110],[-205,1635],[240,1790],[650,1790]]);
const SHIP_BOX=[103,1,555,501],SHIP_WIDTH=192;
export const SEA_SPRITES=Object.freeze({
 sailor:[[69,39,88,174],[264,47,157,166],[496,39,110,174],[714,39,122,174]],
 dolphin:[[56,297,98,121],[252,266,144,127],[457,263,175,98],[685,270,151,108]],
 splash:[787,378,68,35],
});
const SEA_SHIP_LEGS=SEA_SHIP_PATH.map((a,i)=>{
 const b=SEA_SHIP_PATH[(i+1)%SEA_SHIP_PATH.length];return {a,b,length:Math.hypot(b[0]-a[0],b[1]-a[1])};
});
const SHIP_LENGTH=SEA_SHIP_LEGS.reduce((sum,l)=>sum+l.length,0),SHIP_SPEED=13.5;
export const SEA_SHIP_CYCLE_MS=SHIP_LENGTH/SHIP_SPEED*1000;
function catmull(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);}
function catmullD(a,b,c,d,t){return .5*((-a+c)+2*(2*a-5*b+4*c-d)*t+3*(-a+3*b-3*c+d)*t*t);}
export function shipPose(time,animate=true){
 const ms=animate?Math.max(0,time):0,n=SEA_SHIP_PATH.length;
 let dist=(ms/1000*SHIP_SPEED)%SHIP_LENGTH,index=0;
 while(index<n-1&&dist>=SEA_SHIP_LEGS[index].length){dist-=SEA_SHIP_LEGS[index].length;index++;}
 const l=SEA_SHIP_LEGS[index],t=clamp(dist/l.length,0,1),a=SEA_SHIP_PATH[(index+n-1)%n],b=l.a,c=l.b,d=SEA_SHIP_PATH[(index+2)%n];
 const x=catmull(a[0],b[0],c[0],d[0],t),y=catmull(a[1],b[1],c[1],d[1],t);
 const dx=catmullD(a[0],b[0],c[0],d[0],t),dy=catmullD(a[1],b[1],c[1],d[1],t);
 const turn=Math.abs(dx)/Math.max(1,Math.hypot(dx,dy)),phase=ms%29000;
 const sailor=phase<10500?0:phase<14500?1:phase<19000?0:phase<25500?2:3;
 return {x,y,flip:dx<0,angle:animate ? .028*Math.sin(ms/1500)+.045*dy/Math.max(1,Math.hypot(dx,dy)):0,widthScale:.88+.12*turn,bob:animate ? 2*Math.sin(ms/1050):0,sailor,deckShift:animate?2.5*Math.sin(ms/3200):0,phase:ms};
}
export const DOLPHIN_POOLS=Object.freeze([
 {x:1135,y:1420,start:4600,period:33000,dir:-1},
 {x:620,y:1645,start:12500,period:39000,dir:1},
 {x:-175,y:980,start:8000,period:47000,dir:1},
 {x:1220,y:570,start:17000,period:41000,dir:-1},
 {x:460,y:-200,start:22000,period:51000,dir:1},
 {x:-195,y:260,start:31000,period:54000,dir:1},
]);
export const DOLPHIN_JUMP_MS=2350;
export function dolphinPoses(time,animate=true){
 if(!animate)return [];
 const t=Math.max(0,time),result=[];
 for(let i=0;i<DOLPHIN_POOLS.length;i++){
  const p=DOLPHIN_POOLS[i];if(t<p.start)continue;
  const phase=(t-p.start)%p.period;
  if(phase>DOLPHIN_JUMP_MS+700)continue;
  const k=clamp(phase/DOLPHIN_JUMP_MS,0,1),x=p.x+(k-.5)*82*p.dir;
  result.push({id:i,x,y:p.y,air:Math.sin(Math.PI*k)*43,phase,k,dir:p.dir,frame:Math.min(3,Math.floor(k*4))});
 }
 return result;
}
export function seaVisible(camera,x,y,width=200,height=200){
 if(!camera)return false;const [px,py]=mapPoint(camera,x,y);
 return px+width*camera.scale/2>=0&&px-width*camera.scale/2<=camera.w&&py+height*.25*camera.scale>=0&&py-height*camera.scale<=camera.h;
}
function paintShip(c,art,actors,p){
 const w=SHIP_WIDTH,h=w*SHIP_BOX[3]/SHIP_BOX[2];c.save();c.translate(p.x,p.y);
 // Ship wake and reflected foam sit on the water, not on the hull.
 c.save();c.scale(p.flip?-1:1,1);
 for(let i=0;i<3;i++){
  const a=(p.phase/2300+i/3)%1;c.beginPath();c.ellipse(-w*.35-a*68,5+a*9,18+32*a,4+5*a,-.08,1.05,5.25);
  c.strokeStyle='rgba(200,249,247,'+(.28*(1-a))+')';c.lineWidth=2.2*(1-a)+.7;c.stroke();
 }
 c.beginPath();c.ellipse(0,8,w*.43,13,0,0,2*Math.PI);c.strokeStyle='rgba(184,240,245,.25)';c.lineWidth=2;c.stroke();
 c.restore();
 c.translate(0,p.bob);c.rotate(p.angle);c.scale((p.flip?-1:1)*p.widthScale,1);
 c.drawImage(art,...SHIP_BOX,-w/2,-h*.92,w,h);
 if(actors){
  const r=SEA_SPRITES.sailor[p.sailor],dh=25,dw=dh*r[2]/r[3];
  c.drawImage(actors,...r,31+p.deckShift-dw/2,-33-dh,dw,dh);
 }
 c.restore();
}
function paintDolphin(c,art,p){
 const r=SEA_SPRITES.dolphin[p.frame],scale=46/Math.max(r[2],r[3]),w=r[2]*scale,h=r[3]*scale;
 if(p.phase<DOLPHIN_JUMP_MS){
  c.save();c.beginPath();c.rect(p.x-100,p.y-180,200,180);c.clip();
  c.translate(p.x,p.y+8-p.air);c.scale(p.dir,1);
  c.globalAlpha=clamp(Math.min(p.k*9,(1-p.k)*9),0,1);
  c.drawImage(art,...r,-w/2,-h/2,w,h);c.restore();
 }
 // First breach and final splash/ripples are short and fade away.
 const startSplash=p.phase<350?p.phase/350:-1;
 const endSplash=p.phase>DOLPHIN_JUMP_MS-200?clamp((p.phase-(DOLPHIN_JUMP_MS-200))/900,0,1):-1;
 for(const a of [startSplash,endSplash])if(a>=0&&a<1){
  const sx=SEA_SPRITES.splash,x=startSplash===a?p.x-(p.k*82)*p.dir:p.x;
  c.save();c.globalAlpha=(1-a)*.88;c.drawImage(art,...sx,x-12-8*a,p.y-10-6*a,24+16*a,12+8*a);
  c.beginPath();c.ellipse(x,p.y+2,12+28*a,4+10*a,0,0,Math.PI*2);c.strokeStyle='#d4f9fa';c.lineWidth=1.1;c.stroke();c.restore();
 }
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
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Island art unavailable'));img.src=new URL('assets/island/'+name+'?v=2',import.meta.url).href;});
}
const inside=(b,x,y)=>b&&x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]&&y<=b[1]+b[3];
function selected(s,state){return s.choices.find(c=>c.id===state.built[s.id]?.selected);}
// Sample a gentle spline at near-uniform world-space intervals. The off-axis
// paver seams and tapered join use the original island road palette.
function sampleCampPath(){
 const pts=[];
 for(let i=0;i<CAMP_PATH.length-1;i++){
  const a=CAMP_PATH[Math.max(0,i-1)],b=CAMP_PATH[i],c=CAMP_PATH[i+1],d=CAMP_PATH[Math.min(CAMP_PATH.length-1,i+2)];
  for(let j=0;j<20;j++){const t=j/20;pts.push([catmull(a[0],b[0],c[0],d[0],t),catmull(a[1],b[1],c[1],d[1],t)]);}
 }
 pts.push([...CAMP_PATH.at(-1)]);
 const distances=[0];for(let i=1;i<pts.length;i++)distances.push(distances.at(-1)+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const len=distances.at(-1);
 function at(distance,offset=0){
  const t=clamp(distance,0,len);let i=1;while(i<distances.length-1&&distances[i]<t)i++;
  const a=pts[i-1],b=pts[i],seg=distances[i]-distances[i-1],v=(t-distances[i-1])/seg;
  const nx=-(b[1]-a[1])/seg,ny=(b[0]-a[0])/seg;
  return [a[0]+v*(b[0]-a[0])+nx*offset,a[1]+v*(b[1]-a[1])+ny*offset];
 }
 return {len,at};
}
const ROAD=sampleCampPath();
function paintedPolygon(c,points,color){
 c.beginPath();points.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.closePath();c.fillStyle=color;c.fill();
}
export function paintCampPath(c,progress=1){
 const d=ROAD.len*clamp(progress,0,1);if(d<.1)return;
 c.save();c.lineJoin='round';c.lineCap='butt';
 for(const [width,color] of [[23.5,'#bc9668'],[21.4,'#b99168'],[19.5,'#c79e74']]){
  c.beginPath();c.moveTo(...ROAD.at(0));for(let i=3;i<d;i+=3)c.lineTo(...ROAD.at(i));c.lineTo(...ROAD.at(d));
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
 }
 const palette=['#f0c79e','#e8b98e','#f0caa4','#e7b68b','#edbf96','#e7b78d'];
 for(let side=0;side<2;side++)for(let i=0;;i++){
  const a=Math.max(0,i*10.7-(side?4.9:0)),b=Math.min(d,(i+1)*10.7-(side?4.9:0));
  if(a>=d||a>=ROAD.len)break;if(b-a<.7)continue;
  const inner=side?.65:-.65,outer=side?9.5:-9.5,med=(a+b)/2;
  const corners=[ROAD.at(a+.28,inner),ROAD.at(a+.40,outer),ROAD.at(med,outer+.08),ROAD.at(b-.40,outer),ROAD.at(b-.28,inner),ROAD.at(med,inner-.05)];
  const color=palette[(i*7+side*3)%palette.length];
  const cy=corners.reduce((sum,p)=>sum+p[1],0)/corners.length;
  const stone=c.createLinearGradient(0,cy-5,0,cy+5);
  stone.addColorStop(0,'#f4d1a8');stone.addColorStop(.28,color);stone.addColorStop(.82,color);stone.addColorStop(1,'#d4a67d');
  paintedPolygon(c,corners,stone);
  c.strokeStyle='#b98960';c.lineWidth=.54;c.stroke();
  // A couple of tiny irregular marks echo the original painted sandstone,
  // without drawing a high contrast tile grid.
  const q=ROAD.at(med,side?5:-5);
  c.beginPath();c.moveTo(q[0]-1.6,q[1]+.55);c.lineTo(q[0]+.3,q[1]-.3+(i%3)*.24);c.strokeStyle='#9d79522c';c.lineWidth=.48;c.stroke();
  c.beginPath();c.moveTo(...corners[0]);c.lineTo(...corners[1]);c.lineTo(...corners[2]);c.strokeStyle='#fff0c54c';c.lineWidth=.65;c.stroke();
 }
 c.restore();
}
const ROAD_ART=Object.freeze({x:330,y:1125,w:150,h:125});
function cacheCampPath(){
 try{
  if(!globalThis.document?.createElement)return null;
  const a=ROAD_ART,canvas=document.createElement('canvas');canvas.width=a.w*2;canvas.height=a.h*2;
  const c=canvas.getContext('2d');if(!c)return null;c.scale(2,2);c.translate(-a.x,-a.y);paintCampPath(c);return canvas;
 }catch{return null;}
}
// One compact sheet of deformed frames is derived from the original campfire
// art at load. Only a small, tapered flame region is displaced; the logs,
// stones, vegetation and contact anchor are identical in every frame.
export const FIRE_FRAMES=14,FIRE_FRAME_MS=65;
export function prepareFireFrames(atlas){
 try{
  if(!globalThis.document?.createElement)return null;
  const r=SPRITES.campfire,[,,w,h]=r,src=document.createElement('canvas'),sheet=document.createElement('canvas');
  src.width=w;src.height=h;sheet.width=w*FIRE_FRAMES;sheet.height=h;
  const sc=src.getContext('2d'),out=sheet.getContext('2d');if(!sc||!out)return null;
  sc.drawImage(atlas,...r,0,0,w,h);const original=sc.getImageData(0,0,w,h),raw=original.data;
  function sample(x,y,k){const x0=Math.floor(x),y0=Math.floor(y),tx=x-x0,ty=y-y0,x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1);
   return (raw[(y0*w+x0)*4+k]*(1-tx)+raw[(y0*w+x1)*4+k]*tx)*(1-ty)+(raw[(y1*w+x0)*4+k]*(1-tx)+raw[(y1*w+x1)*4+k]*tx)*ty;
  }
  for(let f=0;f<FIRE_FRAMES;f++){
   const angle=f/FIRE_FRAMES*Math.PI*2,frame=out.createImageData(w,h);frame.data.set(raw);
   for(let y=4;y<82;y++)for(let x=64;x<151;x++){
    const height=clamp((83-y)/64,0,1),radius=23+12*(1-height);
    const mask=clamp(1-Math.abs(x-108)/radius,0,1),blend=mask*mask*(3-2*mask)*clamp((82-y)/12,0,1);
    if(blend<.003)continue;
    const dx=blend*height*(13*Math.sin(angle+y*.074)+4*Math.sin(angle*2-y*.081)),dy=blend*height*(13*Math.sin(angle+.6)+4*Math.sin(angle*3));
    const sx=clamp(x+dx,0,w-1),sy=clamp(y+dy,0,h-1),k=(y*w+x)*4;
    for(let j=0;j<4;j++)frame.data[k+j]=sample(sx,sy,j);
    const warm=clamp((frame.data[k]-frame.data[k+1])*.035,0,1)*clamp((frame.data[k+1]-frame.data[k+2])*.025,0,1)*blend;
    frame.data[k+1]=clamp(frame.data[k+1]+warm*(11*Math.sin(angle*2+.9)),0,255);
    frame.data[k+2]=clamp(frame.data[k+2]+warm*(6*Math.sin(angle*2+.9)),0,255);
   }
   out.putImageData(frame,f*w,0);
  }
  return sheet;
 }catch{return null;}
}
export function constructionPose(elapsed,id){
 const duration=id==='path'?1080:940,t=clamp(elapsed/duration,0,1),eased=t*t*(3-2*t);
 return {duration,t,reveal:id==='path'?t:eased,alpha:clamp(t*5,0,1),dust:t<1?Math.sin(Math.PI*t)*.40:0};
}
function softGlow(c,x,y,rx,ry,color,alpha){
 if(alpha<=0)return;c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(1,'rgba(255,190,62,0)');c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function paintBuildingLife(c,name,w,h,time,animated){
 if(!animated)return;
 // Coordinates below are in the original cropped artwork, so the
 // light, water and sparks stay registered when the map is zoomed.
 const r=SPRITES[name],sx=w/r[2],sy=h/r[3];
 c.save();c.translate(-w*.5,-h*.90);c.scale(sx,sy);
 if(name==='campfire'){
  const flicker=.60+.15*Math.sin(time/93)+.12*Math.sin(time/47);
  c.globalCompositeOperation='screen';
  softGlow(c,108,71,48,37,'rgba(255,155,28,.64)',flicker*.50);
  softGlow(c,108,112,60,30,'rgba(255,174,48,.28)',flicker*.31);
  c.globalCompositeOperation='source-over';
  for(let i=0;i<6;i++){
   const u=(time*(.00078+i*.000019)+i*.337)%1,alpha=Math.sin(Math.PI*u)*.82;
   const x=107+Math.sin(i*13.7+u*3.1)*(6+u*16),y=65-u*(43+7*(i%3));
   c.save();c.globalAlpha=alpha;c.fillStyle=i%2?'#ffe19a':'#ffb32c';c.beginPath();c.arc(x,y,1.1+(1-u)*1.15,0,Math.PI*2);c.fill();c.restore();
  }
 }else if(name==='fountain'||name==='fountain-deluxe'){
  const deluxe=name==='fountain-deluxe';
  const streams=deluxe?[[89,112,174,-3],[106,112,179,0],[201,112,178,4],[218,109,174,6]]:[[89,72,135,-6],[108,74,143,-2],[173,73,143,2],[192,72,134,6]];
  for(let i=0;i<streams.length;i++){
   const [x,top,base,slant]=streams[i],u=(time/565+i*.31)%1,yy=top+(base-top)*u,xx=x+slant*u;
   c.save();c.globalAlpha=.12+Math.sin(Math.PI*u)*.32;c.strokeStyle='#e4ffff';c.lineWidth=2.1;c.lineCap='round';c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+slant*.1,Math.min(base,yy+9));c.stroke();c.restore();
  }
  const impacts=deluxe?[[100,177],[211,177]]:[[105,139],[178,139]];
  for(let i=0;i<impacts.length;i++){const [x,y]=impacts[i],p=(time/880+i*.4)%1;
   c.save();c.globalAlpha=.29*(1-p);c.strokeStyle='#d4fbff';c.lineWidth=1.6;c.beginPath();c.ellipse(x,y,4+p*12,2+p*5,0,0,Math.PI*2);c.stroke();c.restore();}
 }else{
  const lights={hut:[[208,112]],house:[[110,178]],'house-deluxe':[[113,133],[200,194]],'pier-deluxe':[[65,63],[264,98]],workshop:[[272,110]]}[name];
  if(lights)for(let i=0;i<lights.length;i++){const [x,y]=lights[i];c.globalCompositeOperation='screen';softGlow(c,x,y,37,30,'rgba(255,185,67,.42)',.35+.11*Math.sin(time/350+i));}
  if(name==='garden'){
   // A small, intermittent petal-coloured butterfly; no wobbling furniture.
   const p=(time%9300)/9300;if(p>.63&&p<.96){const u=(p-.63)/.33,fade=Math.sin(Math.PI*u),x=105+60*Math.sin(u*3.4),y=57+9*Math.sin(u*6);
    c.save();c.translate(x,y);c.globalAlpha=.85*fade;c.scale(.36+.64*Math.abs(Math.sin(time/46)),1);c.fillStyle='#f8b8ca';for(const side of [-1,1]){c.beginPath();c.ellipse(side*4,-1,4,3,side*.36,0,Math.PI*2);c.fill();}c.restore();}
  }
 }
 c.restore();
}
const ANIMATED_BUILDINGS=new Set(['campfire','fountain','fountain-deluxe','garden','hut','house','house-deluxe','pier-deluxe','workshop']);
function paintSprite(c,atlas,name,x,y,w,options={}){
 const r=SPRITES[name];if(!r)return;
 const h=w*r[3]/r[2],{reveal=1,alpha=1,fireSheet,time=0,animated=false}=options;
 c.save();c.globalAlpha*=alpha;c.translate(x,y);
 // Shadows stay stationary while the structure grows from its foundation.
 c.save();c.translate(0,-w*.035);c.scale(w*.49,w*.17);
 const shadow=c.createRadialGradient(0,0,0,0,0,1);shadow.addColorStop(0,'rgba(37,45,25,.31)');shadow.addColorStop(.55,'rgba(37,45,25,.16)');shadow.addColorStop(1,'rgba(37,45,25,0)');c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
 c.save();if(reveal<1){const visible=h*reveal;c.beginPath();c.rect(-w*.6,h*.1-visible,w*1.2,visible+.3);c.clip();}
 if(name==='campfire'&&fireSheet&&animated){const idx=Math.floor(time/FIRE_FRAME_MS)%FIRE_FRAMES;c.drawImage(fireSheet,idx*r[2],0,r[2],r[3],-w*.5,-h*.90,w,h);}
 else c.drawImage(atlas,...r,-w*.5,-h*.90,w,h);
 if(reveal>.90)paintBuildingLife(c,name,w,h,time,animated);
 c.restore();c.restore();
}
function paintConstructionDust(c,o,p){
 if(!p||p.dust<=0)return;
 c.save();for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7,dist=o.width*(.16+p.t*.19),x=o.x+Math.cos(a)*dist,y=o.y+Math.sin(a)*dist*.36-p.t*4;
  c.globalAlpha=p.dust*(.35+.45*Math.sin(i*9)**2);
  c.beginPath();c.ellipse(x,y,2.5+p.t*4,1.6+p.t*2.4,0,0,Math.PI*2);c.fillStyle='#e7c898';c.fill();
 }c.restore();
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
// Use an open-water patch from the original illustration for further sea.
function waterSurfaces(art){
 if(!art||!globalThis.document?.createElement)return {};
 try{
  const tile=document.createElement('canvas');tile.width=700;tile.height=700;
  const t=tile.getContext('2d');
  if(!t)return {};
  for(let iy=0;iy<2;iy++)for(let ix=0;ix<2;ix++){
   t.save();t.translate(ix*700,iy*700);t.scale(ix?-1:1,iy?-1:1);t.drawImage(art,60,30,200,200,0,0,350,350);t.restore();
  }
  const coast=document.createElement('canvas');coast.width=art.naturalWidth||art.width;coast.height=art.naturalHeight||art.height;
  const c=coast.getContext('2d');if(!c)return {tile};
  const w=coast.width,h=coast.height;c.drawImage(art,0,0);c.globalCompositeOperation='destination-in';
  for(const axis of ['x','y']){
   const span=axis==='x'?w:h,g=c.createLinearGradient(0,0,axis==='x'?w:0,axis==='y'?h:0);
   g.addColorStop(0,'transparent');g.addColorStop(90/span,'#000');g.addColorStop(1-90/span,'#000');g.addColorStop(1,'transparent');
   c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  c.globalCompositeOperation='source-over';return {tile,coast};
 }catch{return {};}
}
function addNode(parent,tag,txt,styles={}){
 const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;Object.assign(el.style,styles);parent.appendChild(el);return el;
}
function reducedMotion(){return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;}
export function createIslandDevelopment({markDirty=()=>{},store,loadArt=loadImage}={}){
 store=storageOrDefault(store);
 let active=false,disposed=false,terrain,ocean,atlas,actorArt,fireSheet,roadSurface,water={},motionArt={},seaArt={},loading=false,failed=false,l,cam,loadGeneration=0;
 let state=readIsland(store),balance=starBalance(state,store),signature='';
 let shade,shadeOld,shadeKey='',shadeStart=0;
 let modal,animation,taskButton,upgradeTargets=[],viewTargets=[],actorTargets=[],drag=false,gesture=false,lastRefresh=0;
 const actorTimes={makar:0,buddy:0},reactionUntil={makar:0,buddy:0};
 let lastMotion=0,lastMotionPaint=0,lastActorKey='',seaTime=0,lastSeaKey='',sceneryTime=0,lastSceneryKey='';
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
  Promise.all([loadArt('island-terrain-core-v3.webp').catch(()=>loadArt('island-terrain-v2.webp')),loadArt('island-ocean-v3.webp').catch(()=>null),loadArt('island-buildings-v1.webp'),loadArt('island-actors-v2.webp')]).then(([t,sea,a,actors])=>{
   if(disposed||!active||generation!==loadGeneration)return;terrain=polishSceneArt(t);ocean=sea;water=waterSurfaces(sea);atlas=a;actorArt=polishSceneArt(actors,true);fireSheet=undefined;failed=false;
   refresh();
   // Motion textures are optional for startup and lazy-loaded only in island
   // mode. If they fail, the same actors stay in their original idle poses.
   for(const id of ['makar','buddy'])loadArt('island-'+id+'-walk-v2.webp').then(im=>{
    if(active&&!disposed&&generation===loadGeneration){motionArt[id]=id==='makar'?polishSceneArt(im,true):im;repaint();}
   }).catch(()=>{});
   for(const [id,file] of [['ship','island-pirate-ship-v3.webp'],['actors','island-sea-actors-v3.webp']])loadArt(file).then(im=>{
    if(active&&!disposed&&generation===loadGeneration){seaArt[id]=im;repaint();}
   }).catch(()=>{});
   if(!state.introduced&&!state.built.house){
    if(!reducedMotion())animation={id:'hut',elapsed:0};
    // Free starter home is recorded only after its art loads. No stars spent.
    try{store?.setItem(ISLAND_KEY,JSON.stringify({...state,introduced:true}));refresh();}catch{}
   }
  }).catch(()=>{if(!disposed&&active&&generation===loadGeneration)failed=true;}).finally(()=>{if(generation===loadGeneration){loading=false;repaint();}});
 }
 function enter(){active=true;lastMotion=clock();lastMotionPaint=0;lastActorKey='';lastSeaKey='';lastSceneryKey='';reactionUntil.makar=reactionUntil.buddy=0;refresh();ensureArt();}
 function closeDialog(){const old=modal;modal=undefined;if(old){try{old.close?.();}catch{}old.remove();}}
 function leave(){active=false;pointers.clear();drag=false;gesture=false;closeDialog();animation=undefined;loadGeneration++;loading=false;terrain=ocean=atlas=actorArt=fireSheet=roadSurface=undefined;water={};motionArt={};seaArt={};shade=shadeOld=undefined;shadeKey='';}
 function focus(s){
  if(!cam||!s)return;
  // Keep the requested construction as close as possible to the play area,
  // bounded by actual terrain (no exposed blank strips).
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
  const [left,top]=worldPoint(cam,0,0),[right,bottom]=worldPoint(cam,l.w,l.h);
  c.fillStyle='#087da0';
  if(water.tile)c.fillStyle=c.createPattern(water.tile,'repeat')||c.fillStyle;
  c.fillRect(left-2,top-2,right-left+4,bottom-top+4);
  const a=OCEAN_ART;
  if(ocean)c.drawImage(water.coast||ocean,a.x,a.y,a.w,a.h);
  c.drawImage(terrain,0,0,TERRAIN_W,TERRAIN_H);
  const seaAnimate=!reducedMotion();
  if(seaArt.ship){const ship=shipPose(seaTime,seaAnimate);if(seaVisible(cam,ship.x,ship.y,300,200))paintShip(c,seaArt.ship,seaArt.actors,ship);}
  if(seaArt.actors)for(const dolphin of dolphinPoses(seaTime,seaAnimate))if(seaVisible(cam,dolphin.x,dolphin.y,140,100))paintDolphin(c,seaArt.actors,dolphin);
  const open=islandOpenTerritories(state),key=open.join(':');
  if(key!==shadeKey){
   shadeOld=shade;shade=makeTerritoryShade(terrain,open);shadeKey=key;shadeStart=clock();
  }
  const reveal=reducedMotion()?1:clamp((clock()-shadeStart)/950,0,1);
  if(shadeOld&&reveal<1){c.save();c.globalAlpha=1-reveal;c.drawImage(shadeOld,0,0);c.restore();}
  else shadeOld=undefined;
  if(shade){c.save();c.globalAlpha=shadeOld?reveal:1;c.drawImage(shade,0,0);c.restore();}
  const sceneryAnimated=!reducedMotion(),canWalk=!!motionArt.makar&&!!motionArt.buddy&&sceneryAnimated;
  const fireSite=SITES[0];
  if(sceneryAnimated&&state.built.campfire&&fireSheet===undefined&&seaVisible(cam,fireSite.x,fireSite.y,72,90))
   fireSheet=prepareFireFrames(atlas)||false; // only allocate when visible and actually built
  // Always lay the constructed surface before any sprites; the finished
  // road is connected to the terrain road and extends under the doorstep.
  if(state.built.path){
   const p=animation?.id==='path'?constructionPose(animation.elapsed,'path'):undefined;
   if(p)paintCampPath(c,p.reveal);
   else{
    if(roadSurface===undefined)roadSurface=cacheCampPath()||false;
    const a=ROAD_ART;if(roadSurface)c.drawImage(roadSurface,a.x,a.y,a.w,a.h);else paintCampPath(c);
   }
  }
  const poseNow=clock(),objects=ISLAND_ACTORS.map(actor=>currentActorPose(actor,poseNow,canWalk));
  if(!state.built.house)objects.push({...START_HUT,id:'hut'});
  for(const s of SITES){const v=selected(s,state);if(v&&s.id!=='path')objects.push({id:s.id,x:s.x,y:s.y,sprite:v.sprite,width:v.width,site:s});}
  objects.sort((a,b)=>a.y-b.y);
  for(const o of objects){
   const p=animation?.id===o.id?constructionPose(animation.elapsed,o.id):undefined;
   if(o.actor){
    paintActor(c,actorArt,o,motionArt);
    const [x,y]=mapPoint(cam,o.x,o.y),w=o.width*cam.scale,h=w*(o.id==='makar'?2.1:1.5);
    actorTargets.push({id:o.id,box:[x-w*.72,y-h,w*1.44,h+w*.18]});
   }else{
    paintSprite(c,atlas,o.sprite,o.x,o.y,o.width,{reveal:p?.reveal??1,alpha:p?.alpha??1,fireSheet,time:sceneryTime,animated:sceneryAnimated});
    paintConstructionDust(c,o,p);
   }
   if(o.site?.choices.length>1){
    const r=SPRITES[o.sprite],h=o.width*r[3]/r[2],a=mapPoint(cam,o.x-o.width*.5,o.y-h*.90);
    upgradeTargets.push({site:o.site,box:[a[0],a[1],o.width*cam.scale,h*cam.scale]});
   }
  }
  c.restore();
  if(!showHud)return;
  const next=nextSite(state);
  if(next)marker(c,next);
  // No lock markers: shaded regions communicate territory progression.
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
    if(v.sprite==='path'){ic.save();ic.translate(100,73);ic.scale(1.23,1.23);ic.translate(-408,-1192);paintCampPath(ic);ic.restore();}
    else ic.drawImage(atlas,...r,(200-r[2]*scale)/2,(146-r[3]*scale)/2,r[2]*scale,r[3]*scale);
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
    if(!reducedMotion())animation={id:s.id,elapsed:0};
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
  if(!modal&&!globalThis.document?.hidden&&!reducedMotion()){
   const canWalk=!!motionArt.makar&&!!motionArt.buddy;
   if(canWalk)for(const actor of ISLAND_ACTORS)if(current>=reactionUntil[actor.id])actorTimes[actor.id]+=dt;
   if(seaArt.ship||seaArt.actors)seaTime+=dt;
   sceneryTime+=dt;
   if(animation){animation.elapsed+=dt;if(animation.elapsed>=constructionPose(animation.elapsed,animation.id).duration){animation=undefined;changed=true;}}
   if(current-lastMotionPaint>=50){
    lastMotionPaint=current;
    if(canWalk){
     const actorKey=ISLAND_ACTORS.map(a=>{const p=currentActorPose(a,current,true);return seaVisible(cam,p.x,p.y,80,100)?[Math.round(p.x*2),Math.round(p.y*2),p.frame,p.flip,Math.round(p.bodyScale*160)].join(':'):'off';}).join('|');
     if(actorKey!==lastActorKey){lastActorKey=actorKey;changed=true;}
    }
    const keys=[];
    if(seaArt.ship){
     const p=shipPose(seaTime);if(seaVisible(cam,p.x,p.y,300,200))keys.push('ship',Math.round(p.x*2),Math.round(p.y*2),p.flip,p.sailor,Math.floor(seaTime/70));
    }
    if(seaArt.actors)for(const p of dolphinPoses(seaTime))if(seaVisible(cam,p.x,p.y,140,100))keys.push('d',p.id,Math.floor(p.phase/50));
    const seaKey=keys.join(':');if(seaKey!==lastSeaKey){lastSeaKey=seaKey;changed=true;}
    // Redraw at most 20 fps, and only for visible living scenery. Static
    // decorations and the road never require an animation repaint.
    const lively=[];
    if(!state.built.house&&seaVisible(cam,START_HUT.x,START_HUT.y,START_HUT.width,140))lively.push('hut');
    for(const s of SITES){const v=selected(s,state);if(v&&ANIMATED_BUILDINGS.has(v.sprite)&&seaVisible(cam,s.x,s.y,v.width,v.width*1.2))lively.push(v.sprite);}
    const sceneryKey=lively.length?lively.join(':')+':'+Math.floor(sceneryTime/(cam?.scale<.45?145:65)):'';
    if(sceneryKey!==lastSceneryKey){lastSceneryKey=sceneryKey;changed=true;}
    if(animation)changed=true;
   }
  }
  if(shadeOld){changed=true;if(reducedMotion()||current-shadeStart>=950){shadeOld=undefined;}}
  if(animation&&reducedMotion()){animation=undefined;changed=true;}
  return changed;
 }
 function paintWhenActive(c,layout,showHud){if(active)paint(c,layout,showHud);}
 function destroy(){disposed=true;leave();terrain=ocean=atlas=actorArt=fireSheet=roadSurface=undefined;water={};motionArt={};seaArt={};}
 return {enter,leave,paint:paintWhenActive,pointer,wheel,tick,destroy};
}

