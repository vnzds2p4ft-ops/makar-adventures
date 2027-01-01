// Missions 1.1. Original daily/weekly goals and immutable gameplay rotation.
// No independent reward store; this state is part of the existing EconomyState.
export type MissionKind = 'daily' | 'weekly';
export const gameplayMetrics = ['spear','bomb','scarab','combo','crate','ice','noExtra','hard'] as const;
export type GameplayMetric = typeof gameplayMetrics[number];
export type GameplayStats = Partial<Record<GameplayMetric,number>>;
export type MissionAvailability = Record<MissionKind,readonly GameplayMetric[]>;
type Metric = 'wins' | 'stars' | 'three' | 'streak' | 'days' | GameplayMetric;
type Goal = { metric: Metric; target: number; coins: number; title: string; icon: string };
type Period = { period: number; wins: number; stars: number; three: number; streak: number; bestStreak: number; days: number; lastDay: number; claimed: number[]; variant?: GameplayMetric; gameplay?: number };
export type MissionReceipt = { kind: MissionKind; period: number; slot: number; variant?: GameplayMetric };
export type MissionState = { version: 1; dayStart: number; weekStart: number; daily: Period; weekly: Period; pending: MissionReceipt[] };
export type MissionRow = MissionReceipt & { title: string; icon: string; value: number; target: number; coins: number; crystals: number; status: 'ready' | 'claimed' | 'progress'; pending?: boolean; chest?: boolean };
const dayMs=86400000;
export const missionDay=(now:number)=>Math.floor(now/dayMs);
const natural=(n:unknown,cap=Number.MAX_SAFE_INTEGER):number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=cap?n:0;
const object=(n:unknown):Record<string,unknown>=>n&&typeof n==='object'&&!Array.isArray(n)?n as Record<string,unknown>:{};
const validPeriod=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
const legacyGoals=(kind:MissionKind,period:number):Goal[]=>{
 if(kind==='weekly')return [
  {metric:'wins',target:8,coins:40,title:'Пройди 8 новых уровней',icon:'quest'},
  {metric:'stars',target:18,coins:55,title:'Заработай 18 новых звёзд',icon:'star'},
  {metric:'days',target:4,coins:50,title:'Побеждай в 4 разных дня',icon:'tasks'},
  {metric:'three',target:3,coins:65,title:'3 новых победы на 3 звезды',icon:'magic'},
 ];
 const base:Goal={metric:'wins',target:2,coins:15,title:'Пройди 2 новых уровня',icon:'quest'};
 const stars=(target:number,coins:number):Goal=>({metric:'stars',target,coins,title:'Заработай '+target+' '+(target===4?'новые звезды':'новых звёзд'),icon:'star'});
 const three=(target:number,coins:number):Goal=>({metric:'three',target,coins,title:target===1?'Новая победа на 3 звезды':'2 новые победы на 3 звезды',icon:'magic'});
 const streak=(target:number,coins:number):Goal=>({metric:'streak',target,coins,title:'Выиграй '+target+' новых уровня подряд',icon:'race'});
 // Unix epoch was a Thursday; Monday = 0. Same schedule for everyone.
 const weekday=(period+3)%7;
 if(weekday===0||weekday===3)return [base,stars(4,25),streak(3,30)];
 if(weekday===1||weekday===4)return [base,three(1,25),stars(6,30)];
 if(weekday===2||weekday===5)return [base,streak(2,25),stars(6,30)];
 return [base,stars(4,25),three(2,30)];
};
// Gameplay objectives replace only the highest-value regular slot. The chest and currency cap stay identical.
const targets:Record<GameplayMetric,readonly [number,number]> = {
 spear:[4,12],bomb:[3,8],scarab:[2,5],combo:[2,5],crate:[8,16],ice:[12,24],noExtra:[2,5],hard:[1,2],
};
export const gameplayTarget=(kind:MissionKind,metric:GameplayMetric)=>targets[metric][kind==='daily'?0:1];
const actionTitles:Record<GameplayMetric,readonly [string,string]> = {
 spear:['Создай 4 копья','Создай 12 копий'],
 bomb:['Активируй 3 бомбы','Активируй 8 бомб'],
 scarab:['Активируй 2 скарабея','Активируй 5 скарабеев'],
 combo:['Соедини бонусы 2 раза','Соедини бонусы 5 раз'],
 crate:['Разрушь 8 ящиков','Разрушь 16 ящиков'],
 ice:['Разбей 12 клеток льда','Разбей 24 клетки льда'],
 noExtra:['2 победы без доп. ходов','5 побед без доп. ходов'],
 hard:['Выиграй сложный уровень','Выиграй 2 сложных уровня'],
};
const actionIcons:Record<GameplayMetric,string> = {
 spear:'missionSpear',bomb:'missionBomb',scarab:'missionScarab',combo:'magic',crate:'missionCrate',ice:'missionIce',noExtra:'race',hard:'quest',
};
const validVariant=(n:unknown):n is GameplayMetric=>typeof n==='string'&&(gameplayMetrics as readonly string[]).includes(n);
function goals(kind:MissionKind,period:number,variant?:GameplayMetric):Goal[]{
 const all=legacyGoals(kind,period);
 if(variant)all[all.length-1]={metric:variant,target:gameplayTarget(kind,variant),coins:all[all.length-1].coins,
  title:actionTitles[variant][kind==='daily'?0:1],icon:actionIcons[variant]};
 return all;
}
function rotation(kind:MissionKind,period:number,available?:MissionAvailability):GameplayMetric|undefined{
 const eligible=available?.[kind]??[];
 // Starting offset advances by one every period; no rerolls inside a period.
 for(let i=0;i<gameplayMetrics.length;i++){
  const candidate=gameplayMetrics[(period+i+(kind==='weekly'?3:0))%gameplayMetrics.length];
  if(eligible.includes(candidate))return candidate;
 }
 return undefined;
}
const slots=(kind:MissionKind)=>kind==='daily'?3:4;
const empty=(period:number,variant?:GameplayMetric):Period=>({period,wins:0,stars:0,three:0,streak:0,bestStreak:0,days:0,lastDay:-1,claimed:[],...(variant?{variant,gameplay:0}:{})});
const start=(state:MissionState,kind:MissionKind)=>kind==='daily'?state.dayStart:state.weekStart;
export function modernMissionPeriod(state:MissionState|undefined,kind:MissionKind,period:number){
 return !!state&&period>=start(state,kind);
}
export function createMissions(day:number,week:number,legacyDay:boolean,legacyWeek:boolean):MissionState{
 return {version:1,dayStart:day+Number(legacyDay),weekStart:week+Number(legacyWeek),daily:empty(day),weekly:empty(week),pending:[]};
}
function value(p:Period,m:Metric){if(validVariant(m))return p.variant===m?p.gameplay??0:0;return m==='streak'?p.bestStreak:p[m]}
function goalRow(kind:MissionKind,p:Period,slot:number):MissionRow{
 const all=goals(kind,p.period,p.variant),chest=slot===all.length;
 const goal=chest?null:all[slot];
 const target=goal?.target??all.length;
 const amount=goal?value(p,goal.metric):all.filter(g=>value(p,g.metric)>=g.target).length;
 const complete=amount>=target;
 return {kind,period:p.period,slot,...(p.variant?{variant:p.variant}:{}),title:goal?.title??(kind==='daily'?'Сундук дня':'Сундук недели'),icon:goal?.icon??(kind==='daily'?'dayChest':'weekChest'),value:Math.min(target,amount),target,
  coins:goal?.coins??(kind==='daily'?20:50),crystals:chest&&kind==='weekly'?3:0,status:p.claimed.includes(slot)?'claimed':complete?'ready':'progress',...(chest?{chest:true}:{})};
}
function pendingRow(r:MissionReceipt):MissionRow{
 const g=goalRow(r.kind,empty(r.period,r.variant),r.slot);
 return {...g,value:g.target,status:'ready',pending:true};
}
export function missionRows(state:MissionState|undefined,kind:MissionKind):MissionRow[]{
 if(!state)return [];
 const p=state[kind],history=state.pending.filter(x=>x.kind===kind).map(pendingRow);
 if(!modernMissionPeriod(state,kind,p.period))return history;
 const rows=Array.from({length:slots(kind)+1},(_,slot)=>goalRow(kind,p,slot));
 return [...history,...rows];
}
export const missionReady=(state:MissionState|undefined)=>missionRows(state,'daily').some(r=>r.status==='ready')||missionRows(state,'weekly').some(r=>r.status==='ready');
export function cloneMissions(state:MissionState):MissionState{
 return {...state,daily:{...state.daily,claimed:[...state.daily.claimed]},weekly:{...state.weekly,claimed:[...state.weekly.claimed]},pending:state.pending.map(r=>({...r}))};
}
const key=(r:MissionReceipt)=>r.kind+':'+r.period+':'+r.slot;
export function rollMissions(state:MissionState,day:number,week:number,available?:MissionAvailability):MissionState{
 if(day<=state.daily.period&&week<=state.weekly.period)return state;
 const next=cloneMissions(state),seen=new Set(next.pending.map(key));
 for(const [kind,period] of [['daily',day],['weekly',week]] as const){
  if(period<=next[kind].period)continue;
  const prev=next[kind];
  if(modernMissionPeriod(next,kind,prev.period)){
   for(let slot=0;slot<=slots(kind);slot++){
    const row=goalRow(kind,prev,slot),receipt={kind,period:prev.period,slot,...(prev.variant?{variant:prev.variant}:{})};
    if(row.status==='ready'&&!seen.has(key(receipt))){next.pending.push(receipt);seen.add(key(receipt))}
   }
  }
  next[kind]=empty(period,rotation(kind,period,available));
 }
 return next;
}
function restorePeriod(raw:unknown,kind:MissionKind,now:number):Period{
 const r=object(raw),period=validPeriod(r.period)&&r.period<=now?r.period:now;
 const p=empty(period,validVariant(r.variant)?r.variant:undefined);
 p.wins=natural(r.wins,1000000);
 p.stars=Math.min(p.wins*3,natural(r.stars,3000000));
 p.three=Math.min(p.wins,Math.floor(p.stars/3),natural(r.three,1000000));
 p.bestStreak=Math.min(p.wins,natural(r.bestStreak,1000000));
 p.streak=Math.min(p.bestStreak,natural(r.streak,1000000));
 p.days=kind==='weekly'?Math.min(p.wins,natural(r.days,7)):0;
 p.lastDay=kind==='weekly'&&p.days>0&&validPeriod(r.lastDay)?r.lastDay:-1;
 if(p.variant)p.gameplay=Math.min(gameplayTarget(kind,p.variant),natural(r.gameplay,1000000),p.wins*(p.variant==='hard'||p.variant==='noExtra'?1:1000));
 if(Array.isArray(r.claimed))p.claimed=Array.from({length:slots(kind)+1},(_,i)=>i).filter(i=>(r.claimed as unknown[]).includes(i)&&goalRow(kind,p,i).status==='ready');
 return p;
}
export function restoreMissions(raw:unknown,day:number,week:number,available?:MissionAvailability):MissionState|undefined{
 const r=object(raw);
 if(r.version!==1||!validPeriod(r.dayStart)||!validPeriod(r.weekStart)||r.dayStart>day+1||r.weekStart>week+1)return;
 const state:MissionState={version:1,dayStart:r.dayStart,weekStart:r.weekStart,daily:restorePeriod(r.daily,'daily',day),weekly:restorePeriod(r.weekly,'weekly',week),pending:[]};
 if(Array.isArray(r.pending)){
  const seen=new Set<string>();
  for(const raw of r.pending){
   const a=object(raw),kind=a.kind;
   if((kind!=='daily'&&kind!=='weekly')||!validPeriod(a.period)||!validPeriod(a.slot)||a.slot>slots(kind)||!modernMissionPeriod(state,kind,a.period)||a.period>=state[kind].period)continue;
   const receipt:MissionReceipt={kind,period:a.period,slot:a.slot,...(validVariant(a.variant)?{variant:a.variant}:{})};
   if(!seen.has(key(receipt))){seen.add(key(receipt));state.pending.push(receipt)}
  }
 }
 return rollMissions(state,day,week,available);
}
/** Called only inside genuine campaign settlement, after authentic first-win validation. */
export function recordMissionOutcome(state:MissionState,day:number,week:number,outcome:'win'|'loss'|'abandon',first:boolean,stars:number,stats?:GameplayStats):MissionState{
 if(day<state.daily.period||week<state.weekly.period)return state;
 const next=cloneMissions(rollMissions(state,day,week));
 for(const [kind,period] of [['daily',day],['weekly',week]] as const){
  const p=next[kind];
  if(p.period!==period||!modernMissionPeriod(next,kind,period))continue;
  // Clock rollback cannot award extra weekly wins or new active days.
  if(kind==='weekly'&&p.lastDay>day)continue;
  if(outcome!=='win'||!first){p.streak=0;continue}
  const earned=Math.max(1,Math.min(3,natural(stars,3)));
  p.wins++;p.stars+=earned;if(earned===3)p.three++;
  if(p.variant){
   const cap=gameplayTarget(kind,p.variant);
   const increment=natural(stats?.[p.variant],p.variant==='hard'||p.variant==='noExtra'?1:1000);
   p.gameplay=Math.min(cap,(p.gameplay??0)+increment);
  }
  p.streak++;p.bestStreak=Math.max(p.bestStreak,p.streak);
  if(kind==='weekly'&&p.lastDay!==day){p.lastDay=day;p.days=Math.min(7,p.days+1)}
 }
 return next;
}
/** Claim changes only the cloned mission state. Wallet debit/credit and saving stay atomic. */
export function takeMission(state:MissionState,receipt:MissionReceipt,day:number,week:number):{state:MissionState;coins:number;crystals:number}|undefined{
 if((receipt.kind!=='daily'&&receipt.kind!=='weekly')||!validPeriod(receipt.period)||!validPeriod(receipt.slot)||receipt.slot>slots(receipt.kind))return;
 const next=cloneMissions(rollMissions(state,day,week));
 const i=next.pending.findIndex(r=>key(r)===key(receipt));
 if(i>=0){
  const row=pendingRow(next.pending[i]);next.pending.splice(i,1);return {state:next,coins:row.coins,crystals:row.crystals};
 }
 const p=next[receipt.kind],period=receipt.kind==='daily'?day:week;
 if(p.period!==period||p.period!==receipt.period||!modernMissionPeriod(next,receipt.kind,p.period))return;
 const row=goalRow(receipt.kind,p,receipt.slot);
 if(row.status!=='ready')return;
 p.claimed.push(receipt.slot);p.claimed.sort((a,b)=>a-b);
 return {state:next,coins:row.coins,crystals:row.crystals};
}
