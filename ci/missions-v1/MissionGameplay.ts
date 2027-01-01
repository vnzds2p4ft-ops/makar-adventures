import { gameplayMetrics, gameplayTarget, type GameplayMetric, type GameplayStats, type MissionAvailability } from './MissionModel';
import { levelBalanceV1 } from './LevelBalanceV1';
import { difficultyTierV1 } from './DifficultyCurveV1';

/** The existing authored level objective table is a conservative guarantee: do not
 * assign an obstacle task unless its required objects are in upcoming level goals.
 * A period is assigned once from this snapshot, not after each win. */
export function availableGameplay(stars:Readonly<Record<string,number>>):MissionAvailability {
 const remaining=levelBalanceV1.map((row,i)=>({id:i+1,row})).filter(({id})=>!stars[id]);
 const result:MissionAvailability={daily:[],weekly:[]};
 for(const kind of ['daily','weekly'] as const){
  const window=remaining.slice(0,kind==='daily'?4:12);
  const first=window[0]?.id??0;
  if(!first)continue;
  const sum=(names:readonly string[])=>window.reduce((n,{row})=>n+row[3].reduce((a,g)=>a+(names.includes(g[0])?g[2]:0),0),0);
  const list:GameplayMetric[]=[];
  // Keep introductory levels free of technique-specific tasks; no bonus is purchase-gated.
  if(first>=6&&window.length>=2)list.push('spear','bomb','scarab','combo');
  if(sum(['obstacle-crate','obstacle-v2-crate'])>=gameplayTarget(kind,'crate'))list.push('crate');
  if(sum(['obstacle-ice','obstacle-v2-iceV2'])>=gameplayTarget(kind,'ice'))list.push('ice');
  if(window.length>=gameplayTarget(kind,'noExtra'))list.push('noExtra');
  if(window.filter(({id})=>{const t=difficultyTierV1(id);return t==='hard'||t==='expert'}).length>=gameplayTarget(kind,'hard'))list.push('hard');
  result[kind]=list;
 }
 return result;
}
export type AttemptGameplay = Partial<Record<Exclude<GameplayMetric,'noExtra'|'hard'>,number>> & { extraMoves?: boolean };
/** Transient attempt-only telemetry. Not persisted until a durable first win. */
export class MissionGameplay {
 private stats:AttemptGameplay={};
 reset(){this.stats={}}
 private increment(metric:Exclude<GameplayMetric,'noExtra'|'hard'>){this.stats[metric]=Math.min(1000,(this.stats[metric]??0)+1)}
 created(name:string){if(name==='special-row'||name==='special-column')this.increment('spear')}
 activated(name:string){
  if(name==='special-blast')this.increment('bomb');
  if(name==='special-snitch-green'||name==='special-snitch-gold')this.increment('scarab');
 }
 combined(){this.increment('combo')}
 destroyed(kind:string){
  if(kind==='crate'||kind==='v2-crate')this.increment('crate');
  if(kind==='ice'||kind==='v2-iceV2')this.increment('ice');
 }
 extraMoves(){this.stats.extraMoves=true}
 snapshot():Readonly<AttemptGameplay>{return Object.freeze({extraMoves:false,...this.stats})}
}
/** Only the exact native settlement decides whether an attempt was assisted or hard.
 * Missing telemetry cannot grant a no-extra-moves objective. */
export function settleGameplay(input:Readonly<AttemptGameplay>|undefined,continued:boolean,hard:boolean):GameplayStats{
 if(!input)return {};
 const out:GameplayStats={};
 for(const metric of gameplayMetrics){
  if(metric==='hard'||metric==='noExtra')continue;
  const value=input[metric];
  if(typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=1000)out[metric]=value;
 }
 if(!continued&&input.extraMoves===false)out.noExtra=1;
 if(hard)out.hard=1;
 return out;
}
