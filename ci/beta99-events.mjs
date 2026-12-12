// BETA 9.9 — weekly personal events and atomic reward history.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/match3/Campaign.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Events patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
fs.copyFileSync(new URL('./beta99-event-model.ts.txt',import.meta.url),root+'src/match3/PremiumEvents.ts');
const events='src/match3/Events.ts';
edit(events,'export interface EventProgress {week:number; counts:Record<EventId,number>; claimed:EventId[]; streak:number}',[
'export interface EventReceipt {week:number;id:EventId;coins:number;crystals:number}',
'export interface EventProgress {week:number; counts:Record<EventId,number>; claimed:EventId[]; streak:number;history?:EventReceipt[]}',
'export function restoreEventHistory(raw:unknown,current:number):EventReceipt[]{',
'    if(!Array.isArray(raw))return [];',
'    const result:EventReceipt[]=[],seen=new Set<string>();',
'    for(const item of raw.slice(-60)){',
'        if(!item||typeof item!=="object"||!Number.isSafeInteger(item.week)||item.week>current||item.week<current-52||!Object.hasOwn(EVENTS,item.id))continue;',
'        const id=item.id as EventId,rule=EVENTS[id],key=item.week+":"+id;',
'        if(seen.has(key)||!Number.isSafeInteger(item.coins)||item.coins<0||item.coins>rule.coins||!Number.isSafeInteger(item.crystals)||item.crystals<0||item.crystals>rule.crystals)continue;',
'        seen.add(key);result.push({week:item.week,id,coins:item.coins,crystals:item.crystals});',
'    }',
'    return result;',
'}',
'export function nextEventWeek(e:EventProgress,week:number):EventProgress{const next=freshEvents(week),history=restoreEventHistory(e.history,week);if(history.length)next.history=history;return next;}',
].join('\n'));
edit(events,'    if(week<current)return freshEvents(current);','    if(week<current){const next=freshEvents(current),history=restoreEventHistory(r.history,current);if(history.length)next.history=history;return next;}');
edit(events,'    result.streak=count(r.streak,EVENTS.ascent.target);return result;','    result.streak=count(r.streak,EVENTS.ascent.target);const history=restoreEventHistory(r.history,current);if(history.length)result.history=history;return result;');
const eco='src/match3/Economy.ts';
edit(eco,'restoreProfile, freshEvents, weekOf','restoreProfile, nextEventWeek, weekOf');
edit(eco,'?freshEvents(weekOf(now)):s.events','?nextEventWeek(s.events,weekOf(now)):s.events');
edit(eco,'claimed:[...this.state.events.claimed]},bestStars','claimed:[...this.state.events.claimed],...(this.state.events.history?{history:this.state.events.history.map(r=>({...r}))}:{})},bestStars');
edit(eco,'e.claimed.push(id);s.coins=Math.min(cap,s.coins+rule.coins);s.crystals=Math.min(cap,s.crystals+rule.crystals);return this.commitWallet(s);','e.claimed.push(id);const coins=Math.min(cap-s.coins,rule.coins),crystals=Math.min(cap-s.crystals,rule.crystals);s.coins+=coins;s.crystals+=crystals;e.history=[...(e.history??[]),{week:e.week,id,coins,crystals}].slice(-60);return this.commitWallet(s);');
const file=root+'src/popups/EventsPopup.ts';let s=fs.readFileSync(file,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Events view mismatch: '+a);s=s.replace(a,b);}
replace("import { EVENTS, eventIds, weekEnd, weekOf } from '../match3/Events';","import { EVENTS, eventIds, weekOf } from '../match3/Events';\nimport { eventView, eventCountdown, eventTotals } from '../match3/PremiumEvents';");
replace('    private displayedWeek=-1;','    private displayedWeek=-1;\n    private eventClock?:Label;');
replace('        this.body.removeChildren().forEach(c=>c.destroy({children:true}));','        this.eventClock=undefined;\n        this.body.removeChildren().forEach(c=>c.destroy({children:true}));');
replace('const s=economy.snapshot(),e=s.events,now=Date.now();','const now=Date.now();');
replace("this.notice.y=185;\n        this.addBodyLabel(","this.notice.y=206;\n        this.addBodyLabel(");
const start=s.indexOf('        this.addBodyLabel(`До ');
const end=s.indexOf('\n    }',start);assert.ok(start>=0&&end>start);
s=s.slice(0,start)+'        this.eventView();'+s.slice(end);
replace('    public update(){',fs.readFileSync(new URL('./beta99-event-view.ts.txt',import.meta.url),'utf8')+'    public update(){');
replace("if(weekOf(now)!==this.displayedWeek){this.feedback='';this.refresh();}","if(weekOf(now)!==this.displayedWeek){this.feedback='';this.refresh();}else if(this.tab==='events')this.updateEventClock(now);");
fs.writeFileSync(file,s);
fs.copyFileSync(new URL('./beta99-regression.cjs.txt',import.meta.url),root+'scripts/events99-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Frozen gameplay changed: '+frozen[i]);
console.log('BETA 9.9: personal events, real progress, countdown, and atomic receipts');
