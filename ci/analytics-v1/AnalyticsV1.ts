// Local, explicitly enabled diagnostic analytics. No identifier, raw event trail or network.
export const ANALYTICS_KEY = 'makar.analytics.local.v1';
const DAY = 86_400_000;
const daysKept = 45;
const levelLimit = 200;
const cap = 1_000_000_000;
const counterKeys = ['starts','replays','wins','losses','exits','cancelled','seconds','timed','stars','firstWins','assisted','tutorialShown','tutorialAccepted','tutorialSkipped','combinations'] as const;
const bonusKeys = ['spear','bomb','tnt','sphere','scarab','crystalSphere'] as const;
const sources = ['victory','continue','daily','mission','event','milestone','painting','treasure','shop','frame'] as const;
export type CurrencySource = typeof sources[number];
export type Outcome = 'wins'|'losses'|'exits'|'cancelled';
type Counters = Record<typeof counterKeys[number],number>;
type BonusCounts = Record<typeof bonusKeys[number],number>;
type Flow = { coinsIn:number;coinsOut:number;crystalsIn:number;crystalsOut:number;transactions:number };
type Daily = { visits:number;starts:number;wins:number;losses:number;exits:number;cancelled:number;errors:number };
type Data = { firstDay:number|null;maxDay:number;retained:Record<'1'|'7'|'30',boolean>;days:Record<string,Daily>;levels:Record<string,Counters>;formed:BonusCounts;activated:BonusCounts;currency:Record<CurrencySource,Flow> };
type Active = {level:number;started:number;replay:boolean;shown:boolean;answered:boolean;formed:BonusCounts;activated:BonusCounts;combinations:number;assisted:boolean};
type Store = Pick<Storage,'getItem'|'setItem'|'removeItem'>;
type Wallet = { coins:number;crystals:number };
type Win = { stars:number;first:boolean;assisted:boolean };
const limit = (n:unknown) => typeof n==='number' && Number.isSafeInteger(n) && n>=0 ? Math.min(n,cap):0;
const plus = (a:number,b=1) => Math.min(cap,a+limit(b));
const obj = (v:unknown):Record<string,unknown> => v && typeof v==='object' && !Array.isArray(v) ? v as Record<string,unknown> : {};
function counts<K extends string>(keys:readonly K[],input?:unknown):Record<K,number>{
 const source=obj(input);return Object.fromEntries(keys.map(k=>[k,limit(source[k])])) as Record<K,number>;
}
const flowKeys = ['coinsIn','coinsOut','crystalsIn','crystalsOut','transactions'] as const;
const dailyKeys = ['visits','starts','wins','losses','exits','cancelled','errors'] as const;
const dayOf=(now:number)=>Math.floor(now/DAY);
function restore(input:unknown,now:number):Data{
 const r=obj(input),maxDay=Math.max(dayOf(now),limit(r.maxDay));
 const firstDay=typeof r.firstDay==='number'&&Number.isSafeInteger(r.firstDay)&&r.firstDay>=0&&r.firstDay<=maxDay?r.firstDay:null;
 const rawDays=obj(r.days),rawLevels=obj(r.levels),rawRetention=obj(r.retained),rawCurrency=obj(r.currency);
 const days:Data['days']={},levels:Data['levels']={};
 for(let d=Math.max(0,maxDay-daysKept+1);d<=maxDay;d++)if(Object.hasOwn(rawDays,String(d)))days[d]=counts(dailyKeys,rawDays[d]);
 for(let level=1;level<=levelLimit;level++)if(Object.hasOwn(rawLevels,String(level)))levels[level]=counts(counterKeys,rawLevels[level]);
 return {firstDay,maxDay,retained:{'1':rawRetention['1']===true,'7':rawRetention['7']===true,'30':rawRetention['30']===true},days,levels,formed:counts(bonusKeys,r.formed),activated:counts(bonusKeys,r.activated),currency:Object.fromEntries(sources.map(s=>[s,counts(flowKeys,rawCurrency[s])])) as Data['currency']};
}
function bonusName(name:string):typeof bonusKeys[number]|undefined{
 switch(name){
  case 'special-row':case 'special-column':return 'spear';
  case 'special-blast':return 'bomb';
  case 'special-tnt':return 'tnt';
  case 'special-colour':return 'sphere';
  case 'special-snitch-green':case 'special-snitch-gold':return 'scarab';
  case 'special-super-colour':return 'crystalSphere';
  default:return undefined;
 }
}
function dayRow(data:Data,now:number):Daily|undefined{
 const day=dayOf(now);if(day<data.maxDay-daysKept+1)return undefined;
 return data.days[day]??=(counts(dailyKeys));
}
function levelRow(data:Data,level:number){return data.levels[level]??=counts(counterKeys)}
export class AnalyticsV1 {
 private active?:Active;
 private failureCount=0;
 private visitedDay?:number;
 constructor(private readonly store:Store,private readonly clock=Date.now){}
 private read(now:number){return restore(JSON.parse(this.store.getItem(ANALYTICS_KEY)||'null'),now)}
 private change(action:(data:Data,now:number)=>void):boolean{
  try{const now=this.clock();const data=this.read(now);action(data,now);this.store.setItem(ANALYTICS_KEY,JSON.stringify(data));return true}
  catch{this.failureCount=plus(this.failureCount);return false}
 }
 visit():void{
  const today=dayOf(this.clock());if(this.visitedDay===today)return;
  if(this.change((data,now)=>{
   const d=dayRow(data,now);if(!d)return;
   d.visits=plus(d.visits);
   const day=dayOf(now);data.firstDay??=day;
   for(const n of [1,7,30] as const)if(day-data.firstDay===n)data.retained[n]=true;
  }))this.visitedDay=today;
 }
 start(level:number,replay:boolean):void{
  if(!Number.isSafeInteger(level)||level<1||level>levelLimit||this.active)return;
  this.visit();
  this.active={level,started:this.clock(),replay,shown:false,answered:false,formed:counts(bonusKeys),activated:counts(bonusKeys),combinations:0,assisted:false};
  this.change((data,now)=>{const row=levelRow(data,level),d=dayRow(data,now);row.starts=plus(row.starts);if(replay)row.replays=plus(row.replays);if(d)d.starts=plus(d.starts)});
 }
 bonus(kind:'formed'|'activated',name:string):void{
  const key=bonusName(name);if(this.active&&key)this.active[kind][key]=plus(this.active[kind][key]);
 }
 combined():void{if(this.active)this.active.combinations=plus(this.active.combinations)}
 assist():void{if(this.active)this.active.assisted=true}
 tutorial(action:'shown'|'accepted'|'skipped'):void{
  const a=this.active;if(!a)return;
  if(action==='shown'){if(a.shown)return;a.shown=true}
  else{if(!a.shown||a.answered)return;a.answered=true}
  const key=action==='shown'?'tutorialShown':action==='accepted'?'tutorialAccepted':'tutorialSkipped';
  this.change(data=>{const row=levelRow(data,a.level);row[key]=plus(row[key])});
 }
 finish(level:number,outcome:Outcome,win?:Win):void{
  const a=this.active;if(!a||a.level!==level)return;this.active=undefined;
  this.change((data,now)=>{
   const row=levelRow(data,level),d=dayRow(data,now);row[outcome]=plus(row[outcome]);if(d)d[outcome]=plus(d[outcome]);
   // Elapsed wall-clock duration including pauses, bounded; technical cancellations are separate.
   if(outcome!=='cancelled'&&now>=a.started){row.seconds=plus(row.seconds,Math.min(7200,Math.round((now-a.started)/1000)));row.timed=plus(row.timed)}
   if(outcome==='wins'&&win){row.stars=plus(row.stars,Math.min(3,limit(win.stars)));if(win.first)row.firstWins=plus(row.firstWins)}
   if(a.assisted||win?.assisted)row.assisted=plus(row.assisted);
   row.combinations=plus(row.combinations,a.combinations);
   for(const key of bonusKeys){data.formed[key]=plus(data.formed[key],a.formed[key]);data.activated[key]=plus(data.activated[key],a.activated[key])}
  });
 }
 currency(source:CurrencySource,before:Wallet,after:Wallet):void{
  if(!sources.includes(source))return;
  const coins=after.coins-before.coins,crystals=after.crystals-before.crystals;
  if(!Number.isSafeInteger(coins)||!Number.isSafeInteger(crystals)||(!coins&&!crystals))return;
  this.change(data=>{const f=data.currency[source];f.transactions=plus(f.transactions);f.coinsIn=plus(f.coinsIn,Math.max(0,coins));f.coinsOut=plus(f.coinsOut,Math.max(0,-coins));f.crystalsIn=plus(f.crystalsIn,Math.max(0,crystals));f.crystalsOut=plus(f.crystalsOut,Math.max(0,-crystals))});
 }
 error():void{this.change((data,now)=>{const d=dayRow(data,now);if(d)d.errors=plus(d.errors)})}
 clear():boolean{
  try{this.store.removeItem(ANALYTICS_KEY);this.active=undefined;this.visitedDay=undefined;this.failureCount=0;return true}
  catch{this.failureCount=plus(this.failureCount);return false}
 }
 report(){
  const now=this.clock();let data:Data;
  try{data=this.read(now)}catch{data=restore(null,now);this.failureCount=plus(this.failureCount)}
  const total=counts(counterKeys);
  for(const row of Object.values(data.levels))for(const k of counterKeys)total[k]=plus(total[k],row[k]);
  const settled=total.wins+total.losses+total.exits;
  const retention=Object.fromEntries(([1,7,30] as const).map(n=>['D'+n,data.firstDay===null||dayOf(now)<data.firstDay+n?null:data.retained[n]]));
  return {schema:'makar-analytics-local-v1',scope:'one opted-in browser; no player identity or server aggregation',dayBasis:'UTC',durationBasis:'elapsed seconds including pauses, cap 7200',retentionBasis:'exact return day since first observed diagnostic visit, not population retention',storageFailures:this.failureCount,activeAttempt:this.active!==undefined,totals:total,winRate:total.wins+total.losses?total.wins/(total.wins+total.losses):null,exitRate:settled?total.exits/settled:null,meanSeconds:total.timed?total.seconds/total.timed:null,retention,...data};
 }
}
