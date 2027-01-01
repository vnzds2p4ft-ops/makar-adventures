// Events 1.0 — final overlay, native wallet/reward receipt, no release operation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.EVENTS_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_EVENTS_V1';
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
const once=(s,a,b,label)=>{assert.equal(typeof a==='string'?s.split(a).length-1:[...s.matchAll(new RegExp(a.source,a.flags.replace('g','')+'g'))].length,1,'Events V1 patch: '+label);return s.replace(a,b)};
export function patchWallet(s){
 if(s.includes(mark))return s;
 s=once(s,'export interface EconomyState {',m=>m+'\n    eventSeason?: EventSeason;','compatible wallet field');
 s=once(s,'    const cosmetics = restoreProfileCosmetics(r.cosmetics);',m=>m+'\n    const eventSeason = r.eventSeason ? restoreSeason(r.eventSeason, weekOf(now), Object.keys(bestStars).length >= 5) : undefined;','restore current season');
 s=once(s,'            ...(cosmetics ? { cosmetics } : {}),',m=>m+'\n            ...(eventSeason ? { eventSeason } : {}),','optional legacy save field');
 s=once(s,"(id !== 'treasure' || !s.missions || !modernMissionPeriod(s.missions, 'weekly', s.events.week)) &&",m=>m+"\n                (id === 'treasure' || !s.eventSeason || !seasonModern(s.eventSeason, s.events.week)) &&",'no retired period archive');
 s=once(s,'    return { ...s, lives, nextLifeAt, unlimitedUntil, rewards, events,',m=>`    const eventSeason = s.eventSeason ? rollSeason(s.eventSeason, weekOf(now), Object.keys(s.bestStars).length >= 5) : undefined;
    return { ...s, ...(eventSeason ? { eventSeason } : {}), lives, nextLifeAt, unlimitedUntil, rewards, events,`,'weekly rotation and pending rewards');
 s=once(s,'            updated.missions !== this.state.missions',m=>m+' ||\n            updated.eventSeason !== this.state.eventSeason','save rollover');
 s=once(s,'            ...this.state,',m=>m+'\n            ...(this.state.eventSeason ? { eventSeason: cloneSeason(this.state.eventSeason) } : {}),','immutable snapshot');
 // Existing treasure objective is independent from these five retired event IDs.
 s=once(s,"        if (s.missions) {\n            if (durableVictory) s.missions = recordMissionOutcome(",m=>`        if (s.eventSeason && durableVictory)
            s.eventSeason = recordSeason(s.eventSeason, now, details.first && previous === 0, stars,
                settleGameplay(details.missionGameplay, this.lastContinueOffer > 0, payoutTier !== 'easy'));
        if (s.eventSeason && seasonModern(s.eventSeason, s.events.week)) {
            for (const id of eventIds) if (id !== 'treasure') s.events.counts[id] = 0;
            s.events.streak = 0;
        }
`+m,'real first win and suppression of replaced legacy events');
 s=once(s,"        if (id === 'treasure' && s.missions && modernMissionPeriod(s.missions, 'weekly', e.week)) return false;",m=>m+"\n        if (id !== 'treasure' && s.eventSeason && seasonModern(s.eventSeason, e.week)) return false;",'prevent parallel legacy payout');
 s=once(s,'        const index = s.pendingRewards?.findIndex((r) => r.id === id && r.period === period) ?? -1;',m=>"        if (id !== 'quest' && id !== 'treasure' && s.eventSeason && seasonModern(s.eventSeason, period)) return false;\n"+m,'retired pending guard, preserve earlier receipts');
 s=once(s,'    claimQuest() {',m=>`
    activateEventsV1(): boolean {
        if (this.attempt || !this.storage) return false;
        const s = this.snapshot();
        if (s.eventSeason) return true;
        const oldProgress = eventIds.some(id => id !== 'treasure' && (s.events.counts[id] > 0 || s.events.claimed.includes(id)));
        s.eventSeason = createSeason(s.events.week, oldProgress, Object.keys(s.bestStars).length >= 5);
        return this.commitWallet(s);
    }
    claimEventStage(receipt: EventKey): boolean {
        if (this.attempt || !this.storage) return false;
        const now=this.clock(), s=this.snapshotAt(now);
        if (!s.eventSeason) return false;
        const result=takeSeason(s.eventSeason,receipt,now);
        if (!result) return false;
        s.eventSeason=result.season;
        s.coins=Math.min(cap,s.coins+result.coins);
        s.crystals=Math.min(cap,s.crystals+result.crystals);
        return this.commitWallet(s);
    }
`+m,'native transaction, no separate wallet');
 return mark+"\nimport { createSeason, cloneSeason, rollSeason, restoreSeason, seasonModern, recordSeason, takeSeason, type EventSeason, type EventKey } from './EventSeason';\n"+s;
}
export function patchActivities(s){
 if(s.includes(mark))return s;
 s=once(s,"return [...eventIds.filter((id) => activitySection(id) === section).map(event), ...pending];",
 "return [...eventIds.filter((id) => activitySection(id) === section && (id === 'treasure' || !s.eventSeason || !seasonModern(s.eventSeason, s.events.week))).map(event), ...pending];",'retire legacy current rows only');
 return mark+"\nimport { seasonModern } from './EventSeason';\n"+s;
}
export function patchInit(s){
 if(s.includes(mark))return s;
 return mark+'\n'+once(s,'if (!playtestActive()) economy.activateMissions();',m=>m+'\nif (!playtestActive()) economy.activateEventsV1();','activate only real campaign');
}
export function patchHome(s){
 if(s.includes(mark))return s;
 s=once(s,'state.taskRewardReady ||= missionReady(wallet.missions);',m=>m+'\n            state.eventRewardReady ||= !!wallet.eventSeason && seasonReady(wallet.eventSeason, now);','unified event badge');
 return mark+"\nimport { seasonReady } from '../match3/EventSeason';\n"+s;
}
export function patchHub(s){
 if(s.includes(mark))return s;
 s=once(s,"const key=JSON.stringify([route,entries,history,state.rewards.day,state.events.week]);",`const modern=seasonModern(state.eventSeason,state.events.week);
  const personal=route==='race'||route==='challenges'||route==='team';
  const cards=eventCards(state.eventSeason,now).filter(c=>route==='race'?c.mode==='race':route==='challenges'?c.mode!=='race':false);
  const pending=pendingEventStages(state.eventSeason).filter(r=>route==='race'?r.mode==='race':route==='challenges'?r.mode!=='race':false);
  const key=JSON.stringify([route,entries,history,state.rewards.day,state.events.week,modern,cards,pending]);`,'native state driven season cards');
 s=once(s,"if(route==='team')body.append(el('p','av1-scope','Личная командная тренировка'));",`if(route==='team')body.append(el('p','av1-scope',modern?'Командные соревнования пока недоступны. Ранее заработанные награды можно забрать.':'Личная командная тренировка'));
   if(personal&&state.eventSeason&&!modern)body.append(el('p','mv1-transition','Новый сезон откроется в понедельник. Текущий прогресс сохранён.'));
   if(personal&&modern&&route!=='team')body.append(el('p','av1-scope','Личное событие · только новые победы'));`,'honest local, never simulated competitors');
 s=once(s,"if(!entries.length)body.append(el('p','av1-empty','Пока нет доступных заданий'));",`if(!entries.length&&!cards.length&&!pending.length&&route!=='team')body.append(el('p','av1-empty','Пока нет доступных заданий'));
   for(const row of pending)body.append(seasonStage(row,true));
   for(const c of cards)body.append(seasonCard(c));`,'pending and staged milestones');
 s=once(s,' function refresh(force=false){\n  if(closed)return;\n  const now=Date.now(),state=economy.snapshot();',m=>` function seasonStage(row:Stage,pending=false){
  const block=el('div','ev1-stage');
  block.dataset.eventStage=[row.week,row.mode,row.stage].join(':');block.dataset.rewardStatus=row.status;
  const label=el('p','ev1-stage-label',pending?'Незабранная награда · '+(row.mode==='race'?'Гонка':row.mode==='weekend'?'Выходные':'Испытание'):'Этап '+(row.stage+1)+' · '+row.value+' / '+row.target);
  const progress=el('div','av1-progress-well'),fill=el('span');
  fill.style.width=Math.min(100,row.value/row.target*100)+'%';progress.append(fill);
  progress.setAttribute('role','progressbar');progress.setAttribute('aria-label',label.textContent??'Прогресс');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(row.target));progress.setAttribute('aria-valuenow',String(row.value));
  const actions=el('div','av1-actions');
  const claim=button(row.status==='ready'?'Забрать':row.status==='claimed'?'Получено':'В процессе',()=>{
   if(busy||closed||!d.open||!claim.isConnected||claim.disabled)return;busy=true;claim.disabled=true;
   try{
    const before=economy.snapshot();
    if(economy.claimEventStage({week:row.week,mode:row.mode,stage:row.stage})){
     const after=economy.snapshot();rewardQueue.add('home',{coins:after.coins-before.coins,crystals:after.crystals-before.crystals});notice.textContent='Награда получена';
    }else notice.textContent='Награда пока недоступна';
   }catch{notice.textContent='Не удалось сохранить награду'}
   finally{busy=false;notice.hidden=false;refresh(true)}
  },'av1-claim');
  claim.disabled=row.status!=='ready';actions.append(reward(row),claim);block.append(label,progress,actions);return block;
 }
 function seasonCard(c:EventCard){
  const a=el('article','av1-card ev1-card');a.dataset.eventMode=c.mode;
  const header=el('div','ev1-heading'),art=picture(c.icon,'ev1-art'),copy=el('div','ev1-copy');
  copy.append(el('h2','av1-card-title',c.name),el('p','av1-description',c.description));header.append(art,copy);a.append(header);
  if(c.locked)a.append(el('p','mv1-transition',Date.now()<c.start?'Откроется в пятницу · 00:00 UTC':'Событие завершено'));
  for(const row of c.stages)a.append(seasonStage(row));
  return a;
 }
`+m,'stage cards with one authoritative claim'); // first refresh belongs to showPage, not showMissions
 return mark+"\nimport { eventCards, pendingEventStages, seasonModern, type EventCard, type Stage } from '../match3/EventSeason';\n"+s;
}
if(!process.argv.includes('--patch-functions-only')){
 for(const [p,fn] of [['src/match3/Economy.ts',patchWallet],['src/match3/AdventureCraftedActivities.ts',patchActivities],['src/utils/economy.ts',patchInit],['src/ui/AdventureCraftedHome.ts',patchHome],['src/ui/ActivityHubV1.ts',patchHub]])write(p,fn(read(p)));
 fs.copyFileSync(path.join(here,'EventSeason.ts'),path.join(root,'src/match3/EventSeason.ts'));
 const css='public/adventure-crafted/activities-v1/activities-v1.css',style=fs.readFileSync(path.join(here,'events.css'),'utf8');
 if(!read(css).includes('/* Events 1.0 */'))fs.appendFileSync(path.join(root,css),'\n'+style);
 // Legacy recovery fixture executes real victory logic with a minimal UI instance.
 const test='scripts/economy-reliability-v1-regression.cjs',fixture=read(test);
 if(!fixture.includes('missionGameplay:{snapshot')){
  write(test,once(fixture,'Object.assign(ui,{attempt:',m=>'Object.assign(ui,{missionGameplay:{snapshot:()=>({extraMoves:false})},'+m.slice('Object.assign(ui,{'.length),'supply transient mission observer to recovery fixture'));
 }
 fs.copyFileSync(path.join(here,'wallet-regression.cjs'),path.join(root,'scripts/events-v1-regression.cjs'));
 const pkgPath='package.json',pkg=JSON.parse(read(pkgPath));
 for(const k of ['prebuild','test:build-output']){
  assert.equal(typeof pkg.scripts[k],'string');
  if(!pkg.scripts[k].includes('../ci/events-v1/model-regression.mjs'))pkg.scripts[k]='node ../ci/events-v1/model-regression.mjs && node scripts/events-v1-regression.cjs && '+pkg.scripts[k];
 }
 write(pkgPath,JSON.stringify(pkg,null,2)+'\n');
 console.log('[Events 1.0] 3 milestone tracks, rotating challenges, UTC weekend, native settlement/claim, conservative legacy migration.');
}
