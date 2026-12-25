// Island Development V1. Independent construction state; no mutation of the
// player's campaign, ranking, puzzle, coin, crystal or life records.
export const ISLAND_KEY='makar.island.development.v1';
export const CAMPAIGN_KEY='makar.campaign.completed.v2';
export const LEGACY_CAMPAIGN_KEY='makar.chapter1.completed';
export const WORLD_W=1536,WORLD_H=1024;
const item=(id,label,cost,sprite,width)=>Object.freeze({id,label,cost,sprite,width});
const site=(id,label,zone,x,y,choices)=>Object.freeze({id,label,zone,x,y,choices:Object.freeze(choices)});
export const SITES=Object.freeze([
 site('campfire','Костёр',1,530,673,[item('standard','Костёр',1,'campfire',99)]),
 site('bench','Скамейка',1,544,574,[item('standard','Скамейка',1,'bench',112)]),
 site('path','Дорожка',1,470,755,[item('standard','Каменная дорожка',2,'path',103)]),
 site('garden','Сад',1,682,409,[item('standard','Тропический сад',2,'garden',145)]),
 site('fountain','Фонтан',1,714,222,[item('standard','Каменный фонтан',3,'fountain',161),item('deluxe','Фонтан Атлантиды',4,'fountain-deluxe',178)]),
 site('pier','Причал',1,1037,880,[item('standard','Деревянный причал',4,'pier',194),item('deluxe','Причал с фонарями',5,'pier-deluxe',209)]),
 site('house','Дом Макара',1,390,664,[item('standard','Дом исследователя',5,'house',162),item('deluxe','Дом приключений',6,'house-deluxe',190)]),
 site('workshop','Мастерская',2,1215,430,[item('standard','Мастерская исследователя',4,'workshop',190)]),
]);
export const START_HUT=Object.freeze({x:390,y:664,sprite:'hut',width:120});
export const SPRITES=Object.freeze({"hut":[42,53,302,263],"campfire":[435,110,220,176],"bench":[763,91,280,197],"path":[1129,69,272,250],"garden":[55,415,262,235],"fountain":[404,407,282,245],"fountain-deluxe":[748,370,313,291],"pier":[1122,390,283,260],"pier-deluxe":[43,726,296,317],"house":[384,735,318,280],"house-deluxe":[737,689,328,361],"workshop":[1102,713,314,329]});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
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
export function makeCamera(w,h,focusX=445,focusY=525,zoom=1){
 const scale=Math.max(w/WORLD_W,h/WORLD_H)*clamp(zoom,1,1.8);
 return {w,h,zoom:clamp(zoom,1,1.8),scale,cx:clamp(focusX,w/(scale*2),WORLD_W-w/(scale*2)),cy:clamp(focusY,h/(scale*2),WORLD_H-h/(scale*2))};
}
export function mapPoint(camera,x,y){return [(x-camera.cx)*camera.scale+camera.w/2,(y-camera.cy)*camera.scale+camera.h/2];}
export function worldPoint(camera,x,y){return [(x-camera.w/2)/camera.scale+camera.cx,(y-camera.h/2)/camera.scale+camera.cy];}
export function moveCamera(camera,dx,dy){return makeCamera(camera.w,camera.h,camera.cx-dx/camera.scale,camera.cy-dy/camera.scale,camera.zoom);}
export function zoomCamera(camera,zoom,x,y,moveX=x,moveY=y){
 const [wx,wy]=worldPoint(camera,x,y),scale=Math.max(camera.w/WORLD_W,camera.h/WORLD_H)*clamp(zoom,1,1.8);
 return makeCamera(camera.w,camera.h,wx-(moveX-camera.w/2)/scale,wy-(moveY-camera.h/2)/scale,zoom);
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
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Island art unavailable'));img.src=new URL('assets/island/'+name+'?v=1',import.meta.url).href;});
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
function addNode(parent,tag,txt,styles={}){
 const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;Object.assign(el.style,styles);parent.appendChild(el);return el;
}
function reducedMotion(){return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;}
export function createIslandDevelopment({markDirty=()=>{},store,loadArt=loadImage}={}){
 store=storageOrDefault(store);
 let active=false,disposed=false,terrain,atlas,loading=false,failed=false,l,cam,loadGeneration=0;
 let state=readIsland(store),balance=starBalance(state,store),signature='';
 let modal,animation,nextButton,upgradeTargets=[],viewTargets=[],drag=false,gesture=false,lastRefresh=0;
 const pointers=new Map();
 function repaint(){if(!disposed)markDirty();}
 function refresh(){
  const next=readIsland(store),b=starBalance(next,store),sig=JSON.stringify([next,b]);
  if(sig===signature)return false;
  state=next;balance=b;signature=sig;return true;
 }
 function ensureArt(){
  if(terrain&&atlas||loading||disposed)return;
  loading=true;failed=false;repaint();const generation=++loadGeneration;
  Promise.all([loadArt('island-terrain-v1.webp'),loadArt('island-buildings-v1.webp')]).then(([t,a])=>{
   if(disposed||!active||generation!==loadGeneration)return;terrain=t;atlas=a;failed=false;
   refresh();
   if(!state.introduced&&!state.built.house){
    if(!reducedMotion())animation={id:'hut',start:globalThis.performance?.now?.()??Date.now()};
    // Free starter home is recorded only after its art loads. No stars spent.
    try{store?.setItem(ISLAND_KEY,JSON.stringify({...state,introduced:true}));refresh();}catch{}
   }
  }).catch(()=>{if(!disposed&&active&&generation===loadGeneration)failed=true;}).finally(()=>{if(generation===loadGeneration){loading=false;repaint();}});
 }
 function enter(){active=true;refresh();ensureArt();}
 function closeDialog(){const old=modal;modal=undefined;if(old){try{old.close?.();}catch{}old.remove();}}
 function leave(){active=false;pointers.clear();drag=false;gesture=false;closeDialog();animation=undefined;loadGeneration++;loading=false;terrain=atlas=undefined;}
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
 function paint(c,layout,showHud=true){
  l=layout;if(!cam||cam.w!==l.w||cam.h!==l.h)cam=makeCamera(l.w,l.h,cam?.cx??445,cam?.cy??525,cam?.zoom??1);
  viewTargets=[];upgradeTargets=[];nextButton=undefined;
  if(!terrain||!atlas){
   c.fillStyle='#244b65';c.fillRect(0,0,l.w,l.h);
   text(c,failed?'Не удалось загрузить остров':'Готовим остров…',l.w/2,l.h*.48,l.u*.048);
   if(failed)text(c,'Коснитесь, чтобы повторить',l.w/2,l.h*.54,l.u*.035);
   return;
  }
  const [ox,oy]=mapPoint(cam,0,0);
  c.drawImage(terrain,ox,oy,WORLD_W*cam.scale,WORLD_H*cam.scale);
  c.save();c.translate(ox,oy);c.scale(cam.scale,cam.scale);
  if(!zoneUnlocked(state,2)){
   const g=c.createLinearGradient(930,0,1240,0);g.addColorStop(0,'rgba(16,44,56,0)');g.addColorStop(1,'rgba(20,38,46,.43)');
   c.save();c.beginPath();c.moveTo(920,0);c.lineTo(1536,0);c.lineTo(1536,710);c.lineTo(1070,690);c.lineTo(940,480);c.closePath();c.clip();c.fillStyle=g;c.fillRect(920,0,616,710);c.restore();
  }
  const objects=[];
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
   paintSprite(c,atlas,o.sprite,o.x,o.y,o.width,k,alpha);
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
  // standard Play/Tasks/Events controls are painted above this layer.
  const u=l.u,tw=u*.19,th=u*.082,tx=l.x+u*.775,ty=l.toggle[1]+(l.toggle[3]-th)/2;
  plaque(c,tx,ty,tw,th,th*.46);star(c,tx+th*.58,ty+th/2,th*.30);text(c,balance,tx+tw*.65,ty+th/2,u*.043);
  const w=u*.66,h=u*.086,x=l.x+(u-w)/2,y=Math.min(l.tasks[1],l.events[1])-h-u*.025;
  if(next){
   const v=next.choices[0];nextButton=[x,y,w,h];plaque(c,x,y,w,h,h*.32);
   text(c,next.label,x+w*.43,y+h/2,u*.038);star(c,x+w*.76,y+h/2,h*.27);text(c,v.cost,x+w*.90,y+h/2,u*.036);
  }else{
   plaque(c,x,y,w,h,h*.32);text(c,'Новые участки скоро',x+w/2,y+h/2,u*.036);
  }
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
  if(!terrain||!atlas)return;
  const s=nextSite(state);
  if(s&&inside(nextButton,x,y)){showDialog(s);return;}
  const target=viewTargets.find(t=>inside(t.box,x,y));if(target){showDialog(target.site);return;}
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
  const current=globalThis.performance?.now?.()??Date.now();
  let changed=false;if(current-lastRefresh>400){lastRefresh=current;changed=refresh();}
  if(animation){const now=globalThis.performance?.now?.()??Date.now();if(now-animation.start>590)animation=undefined;return true;}
  return changed;
 }
 function paintWhenActive(c,layout,showHud){if(active)paint(c,layout,showHud);}
 function destroy(){disposed=true;leave();terrain=atlas=undefined;}
 return {enter,leave,paint:paintWhenActive,pointer,wheel,tick,destroy};
}
