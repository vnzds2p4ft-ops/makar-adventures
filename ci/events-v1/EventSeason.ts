// Events 1.0 — deterministic personal expeditions, separate from daily/weekly missions.
// All progress and claims are committed with the native Economy wallet.
export const WEEK=7*86400000, DAY=86400000;
export const cycleOf=(now:number)=>Math.floor((now+3*DAY)/WEEK);
export const cycleEnd=(week:number)=>(week+1)*WEEK-3*DAY;
export type Mode='race'|'challenge'|'weekend';
type Metric='wins'|'stars'|'three'|'noExtra'|'combo';
export type EventStats=Partial<Record<Metric,number>>;
export type EventKey={week:number;mode:Mode;stage:number};
type Track={value:number;claimed:number[]};
type SeasonPeriod={week:number;variant:number;race:Track;challenge:Track;weekend:Track};
export type EventSeason={version:1;start:number;current:SeasonPeriod;pending:EventKey[]};
type Rule={name:string;description:string;metric:Metric;targets:readonly number[];coins:readonly number[];crystals:readonly number[];icon:string};
const race:Rule={name:'Гонка исследователей',description:'Побеждай на новых уровнях',metric:'wins',targets:[2,4,7],coins:[30,60,100],crystals:[0,0,1],icon:'race'};
const weekend:Rule={name:'Сокровища выходных',description:'Собирай звёзды за новые победы с пятницы по воскресенье',metric:'stars',targets:[3,8,15],coins:[25,50,85],crystals:[0,0,1],icon:'chest15'};
const challenges:readonly Rule[]=[
 {name:'Звёздный маршрут',description:'Собирай звёзды за новые победы',metric:'stars',targets:[6,12,21],coins:[35,65,100],crystals:[0,0,1],icon:'star'},
 {name:'Идеальная экспедиция',description:'Побеждай на новых уровнях на 3 звезды',metric:'three',targets:[1,3,5],coins:[35,65,100],crystals:[0,0,1],icon:'magic'},
 {name:'Мастер комбинаций',description:'Соединяй бонусы в победных новых уровнях',metric:'combo',targets:[2,5,9],coins:[35,65,100],crystals:[0,0,1],icon:'target'},
 {name:'Без лишнего хода',description:'Побеждай на новых уровнях без дополнительных ходов',metric:'noExtra',targets:[2,4,6],coins:[35,65,100],crystals:[0,0,1],icon:'quest'},
];
const modes=['race','challenge','weekend'] as const;
const integer=(n:unknown,max=Number.MAX_SAFE_INTEGER):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max;
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const modeValid=(m:unknown):m is Mode=>modes.some(x=>x===m);
const freshTrack=():Track=>({value:0,claimed:[]});
const variantFor=(week:number,allowCombo:boolean)=>{const v=week%challenges.length;return v===2&&!allowCombo?0:v};
const fresh=(week:number,allowCombo:boolean):SeasonPeriod=>({week,variant:variantFor(week,allowCombo),race:freshTrack(),challenge:freshTrack(),weekend:freshTrack()});
const key=(r:EventKey)=>r.week+':'+r.mode+':'+r.stage;
const rule=(p:SeasonPeriod,m:Mode):Rule=>m==='race'?race:m==='weekend'?weekend:challenges[p.variant];
const validKey=(r:unknown):r is EventKey=>{const a=obj(r);return integer(a.week)&&modeValid(a.mode)&&integer(a.stage,2)};
export const seasonModern=(s:EventSeason|undefined,week:number)=>!!s&&week>=s.start;
export function createSeason(week:number,oldProgress:boolean,allowCombo:boolean):EventSeason{
 return {version:1,start:week+Number(oldProgress),current:fresh(week,allowCombo),pending:[]};
}
export function cloneSeason(s:EventSeason):EventSeason{
 const p=s.current,copy=(t:Track):Track=>({value:t.value,claimed:[...t.claimed]});
 return {...s,current:{...p,race:copy(p.race),challenge:copy(p.challenge),weekend:copy(p.weekend)},pending:s.pending.map(r=>({...r}))};
}
export function rollSeason(s:EventSeason,week:number,allowCombo:boolean):EventSeason{
 if(week<=s.current.week)return s;
 const next=cloneSeason(s),p=next.current,seen=new Set(next.pending.map(key));
 if(seasonModern(s,p.week))for(const mode of modes){
  const a=rule(p,mode);
  for(let stage=0;stage<3;stage++){
   const r={week:p.week,mode,stage};
   if(p[mode].value>=a.targets[stage]&&!p[mode].claimed.includes(stage)&&!seen.has(key(r))){next.pending.push(r);seen.add(key(r))}
  }
 }
 next.current=fresh(week,allowCombo);return next;
}
export function restoreSeason(raw:unknown,week:number,allowCombo:boolean):EventSeason|undefined{
 const r=obj(raw),p=obj(r.current);
 // Keep the highest saved week on clock rollback; never restart a claimed period.
 if(r.version!==1||!integer(r.start)||!integer(p.week)||r.start>p.week+1||!integer(p.variant,3))return;
 const current=fresh(p.week,allowCombo);current.variant=p.variant;
 for(const mode of modes){
  const t=obj(p[mode]),a=rule(current,mode),value=integer(t.value,a.targets[2])?t.value:0;
  current[mode]={value,claimed:Array.isArray(t.claimed)?[0,1,2].filter(i=>(t.claimed as unknown[]).includes(i)&&value>=a.targets[i]):[]};
 }
 const next:EventSeason={version:1,start:r.start,current,pending:[]};
 const seen=new Set<string>();
 if(Array.isArray(r.pending))for(const receipt of r.pending){
  if(!validKey(receipt)||receipt.week<next.start||receipt.week>=current.week||seen.has(key(receipt)))continue;
  next.pending.push({week:receipt.week,mode:receipt.mode,stage:receipt.stage});seen.add(key(receipt));
 }
 return rollSeason(next,week,allowCombo);
}
export function recordSeason(s:EventSeason,now:number,first:boolean,stars:number,stats?:EventStats):EventSeason{
 const week=cycleOf(now);
 if(!first||!integer(stars,3)||stars===0||week!==s.current.week||!seasonModern(s,week))return s;
 const next=cloneSeason(s),p=next.current;
 for(const mode of modes){
  if(mode==='weekend'&&now<cycleEnd(week)-3*DAY)continue;
  const a=rule(p,mode);
  const n=a.metric==='wins'?1:a.metric==='stars'?stars:a.metric==='three'?Number(stars===3):stats?.[a.metric];
  if(integer(n,a.metric==='noExtra'?1:1000))p[mode].value=Math.min(a.targets[2],p[mode].value+n);
 }
 return next;
}
export type Stage=EventKey & {coins:number;crystals:number;target:number;value:number;status:'ready'|'claimed'|'progress';pending?:boolean};
export type EventCard={mode:Mode;name:string;description:string;icon:string;start:number;end:number;locked:boolean;stages:Stage[]};
function payout(mode:Mode,stage:number){const a=mode==='race'?race:mode==='weekend'?weekend:challenges[0];return {coins:a.coins[stage],crystals:a.crystals[stage]}}
export function eventCards(s:EventSeason|undefined,now:number):EventCard[]{
 if(!s||!seasonModern(s,s.current.week))return [];
 const p=s.current,week=p.week,end=cycleEnd(week);
 return modes.map(mode=>{
  const a=rule(p,mode),start=end-(mode==='weekend'?3*DAY:WEEK),locked=now<start||now>=end;
  return {mode,name:a.name,description:a.description,icon:a.icon,start,end,locked,stages:a.targets.map((target,stage)=>({week,mode,stage,target,value:Math.min(target,p[mode].value),...payout(mode,stage),status:p[mode].claimed.includes(stage)?'claimed':!locked&&p[mode].value>=target?'ready':'progress'}))};
 });
}
export function pendingEventStages(s:EventSeason|undefined):Stage[]{
 return (s?.pending??[]).map(r=>({...r,...payout(r.mode,r.stage),target:1,value:1,status:'ready',pending:true}));
}
export const seasonReady=(s:EventSeason|undefined,now:number)=>pendingEventStages(s).length>0||eventCards(s,now).some(c=>c.stages.some(r=>r.status==='ready'));
export function takeSeason(s:EventSeason,r:EventKey,now:number):{season:EventSeason;coins:number;crystals:number}|undefined{
 if(!validKey(r))return;
 const next=cloneSeason(s),week=cycleOf(now);
 if(week<next.current.week)return;
 const i=next.pending.findIndex(p=>key(p)===key(r));
 if(i>=0){next.pending.splice(i,1);return {season:next,...payout(r.mode,r.stage)}}
 if(r.week!==week||r.week!==next.current.week||!seasonModern(next,week))return;
 const card=eventCards(next,now).find(c=>c.mode===r.mode);
 if(!card||card.stages[r.stage].status!=='ready')return;
 next.current[r.mode].claimed.push(r.stage);return {season:next,...payout(r.mode,r.stage)};
}
