/* Approved V1: anchored icon menu -> opaque V5 page.
 * No replacement reward service: all live rows and claims use the existing economy. */
import { craftedActivityRows, claimCraftedActivity, type ActivityRow } from '../match3/AdventureCraftedActivities';
import { EVENTS } from '../match3/Events';
import { eventCountdown } from '../match3/PremiumEvents';
import { economy } from '../utils/economy';
import { rewardQueue } from './RewardMotionModel';
import { missionRows, modernMissionPeriod, type MissionKind, type MissionRow } from '../match3/MissionModel';
import { destinations, menus, routeRows, placeMenu, type HubSection, type MenuRoute, type Route, type Source, type Tab } from './ActivityHubModel.mjs';
export type ActivityAnchor = { x:number; y:number };
type Navigate = (id:'puzzle'|'island')=>void;
type Entry = {section:Source;tab:Tab;row:ActivityRow};
const base='adventure-crafted/';
const art=(file:string)=>new URL(base+file,document.baseURI).href;
const icons:Record<string,string>={
 missionSpear:'loading-motion-v1/spear-horizontal.webp',missionBomb:'loading-motion-v1/bomb.webp',missionCrate:'obstacles2509/crate-1.webp',missionIce:'obstacles2509/iceV2-2.webp',
 tasks:'home-v3/assets/icons/tasks.webp',magic:'activities/magic.webp',chest15:'activities/chest15.webp',
 race:'activities/race.webp',target:'activities-v1/target.png',wheel:'activities-v1/wheel.png',
 team:'home-v3/assets/visual-harmony-c2/dock-team.webp',puzzle:'home-v3/assets/icons/puzzle.webp',island:'home-v3/assets/icons/island.webp',
 quest:'activities/quest.webp',star:'popups/star.webp',dayChest:'treasure-region-v2/chest-aqua-closed.webp',weekChest:'treasure-region-v2/chest-gold-closed.webp',coin:'home-v3/assets/icons/coin.webp',gem:'../golden-adventure/assets/gem.webp'
};
let active:HTMLDialogElement|undefined;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',value=''):HTMLElementTagNameMap[K]{
 const n=document.createElement(tag);n.className=cls;if(value)n.textContent=value;return n;
}
function button(label:string,fn:()=>void,cls=''){
 const n=el('button',cls,label);n.type='button';n.addEventListener('click',fn);return n;
}
function picture(id:string,cls='',file?:string){
 const img=el('img',cls);img.src=art(file??icons[id]??('activities/'+id+'.webp'));img.alt='';img.draggable=false;img.decoding='async';return img;
}
function dialog(cls:string,title:string){
 const d=el('dialog',cls);d.setAttribute('aria-label',title);d.setAttribute('aria-modal','true');
 return d;
}
function attach(d:HTMLDialogElement,onClosed:()=>void){
 const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
 let finished=false;
 const finish=()=>{if(finished)return;finished=true;if(active===d)active=undefined;d.remove();onClosed();if(previous?.isConnected)previous.focus({preventScroll:true})};
 const close=()=>{if(d.open)d.close();finish()};
 d.addEventListener('cancel',e=>{e.preventDefault();close()});
 d.addEventListener('close',finish,{once:true});
 document.body.append(d);active=d;
 try{d.showModal()}catch(err){finish();throw err}
 return close;
}
const full=()=>!active&&!document.querySelector('dialog[open]');
export function openActivityHubV1(section:HubSection,anchor:()=>ActivityAnchor,navigate?:Navigate) {
 if(!full())return;
 const title=section==='tasks'?'Задания':'События',d=dialog('activity-v1-menu',title);
 d.dataset.hub=section;
 const frame=el('div','av1-menu-frame'),heading=el('h2','av1-menu-title',title),rows=el('div','av1-menu-rows');
 frame.append(heading,rows);d.append(frame,el('div','av1-menu-point'));
 let selecting=false;
 const select=(id:MenuRoute)=>{
  if(selecting||!d.open)return;selecting=true;close();
  if(id==='puzzle'||id==='island'){navigate?.(id);return}
  if(id!=='wheel')showPage(id);
 };
 for(const [id,label,icon] of menus[section]){
  const b=button('',()=>select(id),'av1-menu-row');b.dataset.route=id;
  b.append(picture(icon,'av1-menu-icon'),el('span','av1-menu-label',label));
  if(id==='wheel'||((id==='puzzle'||id==='island')&&!navigate)){
   b.disabled=true;b.append(el('span','av1-soon','Скоро'));
  }else b.append(el('span','av1-chevron','›'));
  rows.append(b);
 }
 const position=()=>{
  if(!d.isConnected)return;
  const a=anchor(),vw=window.innerWidth,vh=window.innerHeight;
  const scale= Math.min(vw,540)/420;
  const w=(section==='events'?232:259)*scale;
  const count=menus[section].length;
  // Respect the 42px minimum touch target even on compact iPhones.
  const h=Math.ceil(Math.max(30,Math.min(vw,540)*.081)+count*Math.max(42,Math.min(vw,540)*.103)+(count-1)*5+21);
  const p=placeMenu(a,vw,vh,w,h,section);
  d.style.setProperty('--av1-x',p.x+'px');d.style.setProperty('--av1-y',p.top+'px');
  d.style.setProperty('--av1-width',p.width+'px');d.style.setProperty('--av1-height',p.height+'px');
  d.style.setProperty('--av1-arrow',p.arrow+'px');d.toggleAttribute('data-point',p.point);
 };
 const close=attach(d,()=>{window.removeEventListener('resize',position);window.visualViewport?.removeEventListener('resize',position)});
 position();window.addEventListener('resize',position);window.visualViewport?.addEventListener('resize',position);
 // A touch pointertap can open the dialog before its synthesized click.
 // Listen to a new pointerdown only, so the opening tap cannot dismiss its own menu.
 d.addEventListener('pointerdown',e=>{
  if(e.target!==d)return;const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 });
 rows.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});
}
function dailyClock(day:number,now:number){
 if(Math.floor(now/86400000)<day)return 'Проверьте дату устройства';
 const seconds=Math.max(0,Math.ceil(((day+1)*86400000-now)/1000));
 return 'До нового дня  '+[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function makeProgress(row:ActivityRow){
 const p=el('div','av1-progress');p.setAttribute('role','progressbar');p.setAttribute('aria-label',row.title);
 p.setAttribute('aria-valuemin','0');p.setAttribute('aria-valuemax',String(row.target));p.setAttribute('aria-valuenow',String(Math.min(row.value,row.target)));
 if(row.target>0&&row.target<=5&&Number.isInteger(row.target)){
  const track=el('div','av1-steps');
  const rail=el('div','av1-steps-rail'),fill=el('span');
  fill.style.width=(row.target<=1?(row.value>=1?100:0):Math.max(0,Math.min(100,(row.value-1)*100/(row.target-1))))+'%';
  rail.append(fill);track.append(rail);
  for(let i=1;i<=row.target;i++){const step=el('span','av1-step',i<=row.value?'':String(i));if(i<=row.value){step.dataset.done='true';step.append(el('i','av1-check'))}track.append(step)}
  p.append(track);
 }else{
  const progress=el('div','av1-progress-well'),bar=el('span');
  bar.style.width=(row.target>0?Math.max(0,Math.min(100,row.value*100/row.target)):0)+'%';progress.append(bar);p.append(progress);
 }
 p.append(el('strong','av1-progress-label',row.value+' / '+row.target));return p;
}
function reward(row:Pick<ActivityRow,'coins'|'crystals'>){
 const r=el('div','av1-reward');
 for(const [id,amount,label] of [['coin',row.coins,' монет'],['gem',row.crystals,' кристаллов']] as const){
  if(!amount)continue;const c=el('span','av1-currency');c.setAttribute('aria-label',String(amount)+label);
  c.append(picture(id),el('b','',String(amount)));r.append(c);
 }
 return r;
}
function showPage(initial:Route){
 if(!full())return;
 if(initial==='daily'||initial==='weekly'){showMissions(initial);return}
 let route:Route=initial,closed=false,busy=false,interval:number|undefined,last='',timerNodes:{n:HTMLElement;daily:boolean}[]=[];
 const title=destinations[route].title,d=dialog('activity-v1-page',title);
 d.dataset.route=route;
 const header=el('header','av1-page-header'),h=el('h1','',title),closeButton=button('×',()=>close(),'av1-close');
 closeButton.setAttribute('aria-label','Закрыть '+title);header.append(h,closeButton);
 const body=el('main','av1-page-body'),notice=el('p','av1-notice');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');notice.hidden=true;
 d.append(header,body,notice);
 const close=attach(d,()=>{closed=true;if(interval!==undefined)window.clearInterval(interval)});
 function timer(daily:boolean){
  const n=el('div','av1-timer');timerNodes.push({n,daily});return n;
 }
 function updateClocks(now:number,day:number,week:number){for(const {n,daily} of timerNodes){const v=daily?dailyClock(day,now):'До конца недели  '+eventCountdown(week,now);if(n.textContent!==v)n.textContent=v}}
 function card(e:Entry){
  const row=e.row,a=el('article','av1-card');a.dataset.rewardRow=[row.id,row.period,!!row.pending].join(':');a.dataset.rewardStatus=row.status;
  const hero=route==='race'&&!row.pending;
  if(hero){const banner=el('div','av1-race-banner');banner.append(picture('','', 'activities/tournament-banner.webp'));a.append(banner)}
  if(row.pending)a.append(el('p','av1-pending','Незабранная награда'));
  if(route!=='daily'&&route!=='race')a.append(el('h2','av1-card-title',row.title));
  if(!hero&&(route==='daily'||row.id==='team'||row.id==='secret')){
   const f=el('div',route==='daily'?'av1-feature-art':'av1-event-art');f.append(picture(row.id,'',row.id==='team'||row.id==='secret'?'activities/'+row.id+'.webp':undefined));a.append(f);
  }else if(!hero){const f=el('div','av1-feature-art av1-small-art');f.append(picture(row.id));a.append(f)}
  if(row.description)a.append(el('p','av1-description',row.description));
  if(hero){const f=el('div','av1-feature-art av1-small-art');f.append(picture('race'));a.append(f)}
  a.append(makeProgress(row));
  const actions=el('div','av1-actions'),r=reward(row);
  const claim=button(row.status==='ready'?'Забрать':row.status==='claimed'?'Получено':'В процессе',()=>{
   if(busy||closed||!d.open||!claim.isConnected||claim.disabled)return;busy=true;claim.disabled=true;
   try{notice.textContent=claimCraftedActivity(economy,Date.now(),e.section,e.tab,row)?'Награда получена':'Награда пока недоступна'}
   catch{notice.textContent='Не удалось сохранить награду'}
   finally{busy=false;notice.hidden=false;refresh(true)}
  },'av1-claim');claim.disabled=row.status!=='ready';
  actions.append(r,claim);a.append(actions);return a;
 }
 function refresh(force=false){
  if(closed)return;
  const now=Date.now(),state=economy.snapshot();
  const entries=routeRows(route,(section,tab)=>craftedActivityRows(state,now,section,tab));
  const ids=new Set(destinations[route].sources.map(s=>s[2]).filter(Boolean));
  const history=(state.events.history??[]).filter(r=>ids.has(r.id)).slice(-5).reverse();
  const key=JSON.stringify([route,entries,history,state.rewards.day,state.events.week]);
  if(force||last!==key){
   last=key;const offset=body.scrollTop;timerNodes=[];body.replaceChildren();
   if(route==='treasures'||route==='gift'){
    const tabs=el('div','av1-page-tabs');
    for(const [id,label] of [['treasures','Сундуки'],['gift','Ежедневный подарок']] as const){
     const b=button(label,()=>{if(route===id)return;route=id;d.dataset.route=id;notice.hidden=true;refresh(true);body.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()},'av1-page-tab');
     b.setAttribute('aria-pressed',String(route===id));tabs.append(b);
    }body.append(tabs);
    if(route==='treasures'){
     const stars=Object.values(state.bestStars).reduce((sum,v)=>sum+v,0);body.append(el('p','av1-star-total','Звёзды: '+stars));
    }
   }
   if(route!=='treasures')body.append(timer(route==='daily'||route==='gift'));
   if(route==='team')body.append(el('p','av1-scope','Личная командная тренировка'));
   if(!entries.length)body.append(el('p','av1-empty','Пока нет доступных заданий'));
   for(const entry of entries)body.append(card(entry));
   if(history.length){
    const details=el('details','av1-history');details.append(el('summary','','Последние награды'));
    for(const record of history)details.append(el('p','',EVENTS[record.id].name+' · +'+record.coins+' монет · +'+record.crystals+' кристаллов'));
    body.append(details);
   }
   body.scrollTop=offset;
  }
  updateClocks(now,state.rewards.day,state.events.week);
 }
 try{refresh(true);closeButton.focus({preventScroll:true});interval=window.setInterval(()=>{try{refresh()}catch(e){console.warn('[Activities V1] refresh skipped',e)}},1000)}
 catch(e){close();throw e}
}

// Compact daily/weekly pages from approved Missions R3A V1. All claims go to Economy.
function showMissions(initial:MissionKind){
 if(!full())return;
 let kind=initial,closed=false,busy=false,interval:number|undefined,last='';
 const d=dialog('activity-v1-page mission-v1-page','Задания');
 d.dataset.route=kind;
 const header=el('header','av1-page-header'),h=el('h1','','Задания'),closeButton=button('×',()=>close(),'av1-close');
 closeButton.setAttribute('aria-label','Закрыть задания');header.append(h,closeButton);
 const body=el('main','av1-page-body'),notice=el('p','av1-notice');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');notice.hidden=true;
 d.append(header,body,notice);
 const close=attach(d,()=>{closed=true;if(interval!==undefined)window.clearInterval(interval)});
 let timerNode:HTMLElement|undefined;
 function meter(title:string,value:number,target:number){
  const p=el('div','mv1-meter');p.setAttribute('role','progressbar');p.setAttribute('aria-label',title);
  p.setAttribute('aria-valuemin','0');p.setAttribute('aria-valuemax',String(target));p.setAttribute('aria-valuenow',String(Math.min(value,target)));
  const fill=el('span','mv1-fill');fill.style.width=(target>0?Math.max(0,Math.min(100,value*100/target)):0)+'%';
  p.append(fill,el('b','mv1-meter-label',Math.min(value,target)+' / '+target));return p;
 }
 function actions(row:Pick<MissionRow,'coins'|'crystals'|'status'>,claimFn:()=>boolean,chest=false){
  const a=el('div','mv1-actions');
  const claim=button(row.status==='ready'?'Забрать':row.status==='claimed'?'Получено':chest?'Закрыт':'В процессе',()=>{
   if(busy||closed||!d.open||!claim.isConnected||claim.disabled)return;busy=true;claim.disabled=true;
   try{notice.textContent=claimFn()?'Награда получена':'Награда пока недоступна'}
   catch{notice.textContent='Не удалось сохранить награду'}
   finally{busy=false;notice.hidden=false;refresh(true)}
  },'mv1-claim');
  claim.disabled=row.status!=='ready';claim.dataset.state=row.status; a.append(reward(row),claim);return a;
 }
 function modernCard(row:MissionRow){
  const a=el('article',row.chest?'mv1-chest':'mv1-card');a.dataset.mission=[row.kind,row.period,row.slot].join(':');a.dataset.rewardStatus=row.status;
  const icon=el('div','mv1-icon');
  if(row.icon==='missionScarab'){const scarab=el('span','mv1-scarab-frame');scarab.setAttribute('aria-hidden','true');icon.append(scarab)}
  else icon.append(picture(row.icon));
  const info=el('div','mv1-info');info.append(el('h2','mv1-title',row.title));
  if(row.pending)info.append(el('p','mv1-subtitle','Незабранная награда'));
  else if(row.chest)info.append(el('p','mv1-subtitle','Выполни все задания'));
  info.append(meter(row.title,row.value,row.target),actions(row,()=>{
   const before=economy.snapshot();
   if(!economy.claimMission({kind:row.kind,period:row.period,slot:row.slot}))return false;
   const after=economy.snapshot();rewardQueue.add('home',{coins:after.coins-before.coins,crystals:after.crystals-before.crystals});return true;
  },!!row.chest));
  a.append(icon,info);return a;
 }
 function legacyCard(entry:Entry){
  const row=entry.row,a=el('article','mv1-card');a.dataset.legacy='true';a.dataset.rewardStatus=row.status;
  const icon=el('div','mv1-icon');icon.append(picture(row.id));
  const info=el('div','mv1-info');info.append(el('h2','mv1-title',row.description||row.title));
  if(row.pending)info.append(el('p','mv1-subtitle','Незабранная награда'));
  info.append(meter(row.title,row.value,row.target),actions(row,()=>claimCraftedActivity(economy,Date.now(),entry.section,entry.tab,row)));a.append(icon,info);return a;
 }
 function refresh(force=false){
  if(closed)return;
  const now=Date.now(),state=economy.snapshot(),rowState=state.missions;
  const rows=missionRows(rowState,kind);
  const period=kind==='daily'?state.rewards.day:state.events.week;
  const legacy=routeRows(kind,(section,tab)=>craftedActivityRows(state,now,section,tab));
  const modern=modernMissionPeriod(rowState,kind,period);
  const k=JSON.stringify([kind,rows,legacy,modern,period]);
  if(force||k!==last){
   last=k;const offset=body.scrollTop;body.replaceChildren();
   const tabs=el('nav','mv1-tabs');tabs.setAttribute('aria-label','Период заданий');
   for(const [id,label] of [['daily','Ежедневные'],['weekly','Еженедельные']] as const){
    const b=button(label,()=>{if(kind===id)return;kind=id;d.dataset.route=id;notice.hidden=true;body.scrollTop=0;refresh(true);body.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()},'mv1-tab');
    b.setAttribute('aria-pressed',String(kind===id));tabs.append(b);
   }
   body.append(tabs);
   timerNode=el('div','av1-timer');body.append(timerNode);
   for(const row of legacy.filter(e=>e.row.pending))body.append(legacyCard(row));
   for(const row of rows.filter(r=>r.pending))body.append(modernCard(row));
   if(!modern){
    if(rowState)body.append(el('p','mv1-transition',kind==='daily'?'Новый набор откроется после сброса дня. Текущий прогресс сохранён.':'Новый набор откроется после сброса недели. Текущий прогресс сохранён.'));
    else body.append(el('p','mv1-transition','Не удалось включить новые задания. Прежние задания доступны.'));
    for(const entry of legacy.filter(e=>!e.row.pending))body.append(legacyCard(entry));
   }else{
    const current=rows.filter(r=>!r.pending);
    for(const row of [...current.filter(r=>r.chest),...current.filter(r=>!r.chest)])body.append(modernCard(row));
   }
   if(modern)body.append(el('p','mv1-hint','Прогресс засчитывается за победы на новых уровнях'));
   body.scrollTop=offset;
  }
  const v=kind==='daily'?dailyClock(state.rewards.day,now):'До конца недели  '+eventCountdown(state.events.week,now);
  if(timerNode&&timerNode.textContent!==v)timerNode.textContent=v;
 }
 try{
  economy.activateMissions();refresh(true);closeButton.focus({preventScroll:true});
  interval=window.setInterval(()=>{try{refresh()}catch(e){console.warn('[Missions V1] refresh skipped',e)}},1000);
 }catch(e){close();throw e}
}
