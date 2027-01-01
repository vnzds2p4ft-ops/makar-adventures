import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.MISSIONS_ROOT||path.resolve(here,'../../puzzling-potions');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
const once=(s,a,b,label)=>{
 assert.equal(typeof a==='string'?s.split(a).length-1:[...s.matchAll(new RegExp(a.source,a.flags.replace('g','')+'g'))].length,1,'Gameplay mission patch: '+label);
 return s.replace(a,b);
};
const mark='// MAKAR_MISSIONS_GAMEPLAY_V1';
export function patchWallet(s){
 if(s.includes(mark))return s;
 s=once(s,'settlementVersion?: 2 };','settlementVersion?: 2; missionGameplay?: Readonly<AttemptGameplay> };','settlement telemetry optional for legacy API');
 s=once(s,'restoreMissions(r.missions, rewards.day, events.week)','restoreMissions(r.missions, rewards.day, events.week, availableGameplay(bestStars))','restore period with authored availability');
 s=once(s,'rollMissions(s.missions, rewards.day, events.week)',`rollMissions(s.missions, rewards.day, events.week,
        rewards.day > s.missions.daily.period || events.week > s.missions.weekly.period ? availableGameplay(s.bestStars) : undefined)`,'fix assigned goal at real period rollover; no per-frame campaign scan');
 s=once(s,"s.missions, dayOf(now), weekOf(now), 'win', details.first && previous === 0, stars,","s.missions, dayOf(now), weekOf(now), 'win', details.first && previous === 0, stars,\n                settleGameplay(details.missionGameplay, this.lastContinueOffer > 0, payoutTier !== 'easy'),", 'durable real victory uses actual attempt counters and authoritative tier/continue');
 s=once(s,'this.pendingVictory ??= { ticket, details: { ...details } };','this.pendingVictory ??= { ticket, details: { ...details, ...(details.missionGameplay ? {missionGameplay:Object.freeze({...details.missionGameplay})} : {}) } };','freeze receipt for storage retries');
 return mark+"\nimport { availableGameplay, settleGameplay, type AttemptGameplay } from './MissionGameplay';\n"+s;
}
export function patchMatch3(s){
 if(s.includes(mark))return s;
 return once(s,'    public onPop?: (data: Match3OnPopData) => void;',m=>m+`
    ${mark}
    /** Logical gameplay events, independent of presentation and goal animations. */
    public onMissionFormation?: (name: string) => void;
    public onMissionActivation?: (name: string) => void;
    public onMissionMerge?: () => void;`,'native engine observer boundary');
}
export function patchBoard(s){
 if(s.includes(mark))return s;
 s=once(s,'        if (special) feedback(\'create\');',m=>m+"\n        if (fromMatch && special) this.match3.onMissionFormation?.(piece.name);",'native formation only; not purchases, generators, setup or finale');
 s=once(s,'            consumed = true;','            consumed = true;\n            this.match3.onMissionMerge?.();','once when both logical source cells are cleared');
 return mark+'\n'+s;
}
export function patchSpecial(s){
 if(s.includes(mark))return s;
 s=once(s,'        const triggerEpoch = this.match3.board.getAnimationEpoch();',m=>m+'\n        this.match3.onMissionActivation?.(this.match3.board.typesMap[pieceType]);','actual triggered special; not swallowed or merged sources');
 return mark+'\n'+s;
}
export function patchScreen(s){
 if(s.includes(mark))return s;
 s=once(s,'    private readonly level = new MakarLevel();',m=>m+`
    private readonly missionGameplay = new MissionGameplay();
    private missionAttemptActive(){
        return !!this.attempt && !this.attempt.practice && !this.finished && !playtestActive();
    }`,'attempt observer and live guard');
 s=once(s,'        this.match3 = new Match3();',m=>m+`
        this.match3.onMissionFormation = name => { if(this.missionAttemptActive())this.missionGameplay.created(name); };
        this.match3.onMissionActivation = name => { if(this.missionAttemptActive())this.missionGameplay.activated(name); };
        this.match3.onMissionMerge = () => { if(this.missionAttemptActive())this.missionGameplay.combined(); };`,'connect logical observers to real campaign attempt');
 s=once(s,'this.obstaclesV2.onGoal = (name, change) => {',m=>m+`
            if(this.missionAttemptActive() && change.after === 0 && (name===v2Goal('crate') || name===v2Goal('iceV2')))
                this.missionGameplay.destroyed(name===v2Goal('crate')?'v2-crate':'v2-iceV2');`,'V2 destroyed only on last stage; optional goals still count');
 s=once(s,'        this.obstacles.onDestroyed = (o) => {',m=>m+'\n            if(this.missionAttemptActive())this.missionGameplay.destroyed(o.kind);','legacy destroyed events');
 s=once(s,'        this.match3.actions.onExtraMoves = () => {',m=>m+'\n            if(this.missionAttemptActive())this.missionGameplay.extraMoves();','free extra move tool is counted as assistance');
 s=once(s,'    public prepare() {',m=>m+'\n        this.missionGameplay.reset();','reset every new board/attempt');
 s=once(s,'                  settlementVersion: 2,',m=>m+'\n                  missionGameplay: !playtestActive() && !this.attempt.practice ? this.missionGameplay.snapshot() : undefined,','same immutable settlement receipt, before victory finale');
 return mark+"\nimport { MissionGameplay } from '../match3/MissionGameplay';\n"+s;
}
if(!process.argv.includes('--patch-functions-only')){
 for(const [file,patch] of [['src/match3/Economy.ts',patchWallet],['src/match3/Match3.ts',patchMatch3],['src/match3/Match3Board.ts',patchBoard],['src/match3/Match3Special.ts',patchSpecial],['src/screens/GameScreen.ts',patchScreen]])write(file,patch(read(file)));
 fs.copyFileSync(path.join(here,'MissionGameplay.ts'),path.join(root,'src/match3/MissionGameplay.ts'));
 console.log('Missions 1.1: real formation, activation, combination and final obstacle destruction; new-win settlement only; authored availability and fixed per-period rotation.');
}
