/* Missions 1.0 — authoritative wallet state, guarded legacy migration, compact native V5 pages. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.MISSIONS_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_MISSIONS_V1';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
const once=(s,a,b,label)=>{assert.equal(typeof a==='string'?s.split(a).length-1:[...s.matchAll(new RegExp(a.source,a.flags.replace('g','')+'g'))].length,1,'Missions patch: '+label);return s.replace(a,b)};
export function patchEconomy(s){
 if(s.includes(mark))return s;
 s=once(s,'export interface EconomyState {','export interface EconomyState {\n    missions?: MissionState;','optional compatible save field');
 s=once(s,'    const cosmetics = restoreProfileCosmetics(r.cosmetics);',m=>m+'\n    const missions = r.missions ? restoreMissions(r.missions, rewards.day, events.week) : undefined;','restore wallet missions');
 s=once(s,'            ...(cosmetics ? { cosmetics } : {}),',m=>m+'\n            ...(missions ? { missions } : {}),','old wallet byte shape unchanged');
 s=once(s,"    if (rewards !== s.rewards && s.rewards.wins >= 3 && !s.rewards.questClaimed) remember('quest', s.rewards.day);",
  "    if (rewards !== s.rewards && s.rewards.wins >= 3 && !s.rewards.questClaimed && (!s.missions || !modernMissionPeriod(s.missions, 'daily', s.rewards.day))) remember('quest', s.rewards.day);",'do not archive replaced daily rewards');
 s=once(s,'                s.events.counts[id] >= EVENTS[id].target &&',m=>m+"\n                (id !== 'treasure' || !s.missions || !modernMissionPeriod(s.missions, 'weekly', s.events.week)) &&",'do not archive replaced weekly rewards');
 s=once(s,'    return { ...s, lives, nextLifeAt, unlimitedUntil, rewards, events, ...(pendingRewards ? { pendingRewards } : {}) };',`    const missions = s.missions ? rollMissions(s.missions, rewards.day, events.week) : undefined;
    return { ...s, lives, nextLifeAt, unlimitedUntil, rewards, events, ...(pendingRewards ? { pendingRewards } : {}), ...(missions ? { missions } : {}) };`,'preserve unclaimed completed new goals at reset');
 s=once(s,'            updated.pendingRewards !== this.state.pendingRewards',m=>m+' ||\n            updated.missions !== this.state.missions','persist mission period rotation');
 s=once(s,'            ...this.state,',m=>m+'\n            ...(this.state.missions ? { missions: cloneMissions(this.state.missions) } : {}),','protect inner data from snapshot mutation');
 s=once(s,"            recordEvent(s.events, now, 'loss');",m=>m+`
            if (s.missions && campaignRewardTier11(ticket.id) !== undefined)
                s.missions = recordMissionOutcome(s.missions, dayOf(now), weekOf(now), 'loss', false, 0);`,'real campaign loss breaks streak');
 s=once(s,"        recordEvent(s.events, now, 'abandon');",m=>m+`
        if (s.missions && campaignRewardTier11(ticket.id) !== undefined)
            s.missions = recordMissionOutcome(s.missions, dayOf(now), weekOf(now), 'abandon', false, 0);`,'real campaign abandon breaks streak');
 s=once(s,'        if (dayOf(now) === s.rewards.day) s.rewards.wins = Math.min(3, s.rewards.wins + 1);',`
        // Only genuine, durably saved live campaign first victories count for the new goals.
        // No extra payout on replay, QA/practice, or a retried receipt.
        if (s.missions) {
            if (durableVictory) s.missions = recordMissionOutcome(
                s.missions, dayOf(now), weekOf(now), 'win', details.first && previous === 0, stars,
            );
            if (modernMissionPeriod(s.missions, 'weekly', s.events.week)) s.events.counts.treasure = 0;
        }
        if (dayOf(now) === s.rewards.day && (!s.missions || !modernMissionPeriod(s.missions, 'daily', s.rewards.day)))
            s.rewards.wins = Math.min(3, s.rewards.wins + 1);`,'new progress within authentic settlement; suppress only replaced goals');
 s=once(s,'        if (e.week !== weekOf(now) || e.counts[id] < rule.target || e.claimed.includes(id)) return false;',m=>`        if (id === 'treasure' && s.missions && modernMissionPeriod(s.missions, 'weekly', e.week)) return false;
`+m,'block current legacy weekly claim');
 s=once(s,'        const index = s.pendingRewards?.findIndex((r) => r.id === id && r.period === period) ?? -1;',m=>`        if (s.missions && ((id === 'quest' && modernMissionPeriod(s.missions, 'daily', period)) ||
            (id === 'treasure' && modernMissionPeriod(s.missions, 'weekly', period)))) return false;
`+m,'block old duplicate pending claim in modern period only');
 s=once(s,'        if (dayOf(now) !== s.rewards.day || s.rewards.wins < 3 || s.rewards.questClaimed) return false;',m=>`        if (s.missions && modernMissionPeriod(s.missions, 'daily', s.rewards.day)) return false;
`+m,'block current legacy daily claim');
 s=once(s,'    claimQuest() {',m=>`
    /** Existing partial or earned legacy objectives remain valid until their own reset. */
    activateMissions(): boolean {
        if (this.attempt || !this.storage) return false;
        const s = this.snapshot();
        if (s.missions) return true;
        s.missions = createMissions(s.rewards.day, s.events.week,
            s.rewards.wins > 0 || s.rewards.questClaimed,
            s.events.counts.treasure > 0 || s.events.claimed.includes('treasure'));
        return this.commitWallet(s);
    }
    /** Reward, receipt and mission cursor share the same guarded wallet commit. */
    claimMission(receipt: MissionReceipt): boolean {
        if (this.attempt || !this.storage) return false;
        const now = this.clock(), s = this.snapshotAt(now);
        if (!s.missions) return false;
        const claim = takeMission(s.missions, receipt, dayOf(now), weekOf(now));
        if (!claim) return false;
        s.missions = claim.state;
        s.coins = Math.min(cap, s.coins + claim.coins);
        s.crystals = Math.min(cap, s.crystals + claim.crystals);
        return this.commitWallet(s);
    }
`+m,'atomic activation and single claim');
 return mark+"\nimport { createMissions, restoreMissions, rollMissions, cloneMissions, recordMissionOutcome, modernMissionPeriod, takeMission, type MissionState, type MissionReceipt } from './MissionModel';\n"+s;
}
export function patchActivities(s){
 if(s.includes(mark))return s;
 s=once(s,"        return [quest, ...eventIds.filter((id) => activitySection(id) === 'tasks').map(event), ...pending];",
  `        return [...(!s.missions || !modernMissionPeriod(s.missions, 'daily', r.day) ? [quest] : []),
            ...eventIds.filter((id) => activitySection(id) === 'tasks' && (id !== 'treasure' || !s.missions || !modernMissionPeriod(s.missions, 'weekly', s.events.week))).map(event), ...pending];`,'hide only superseded active legacy rows');
 s=once(s,'        return [daily, quest, ...pending];',"        return [daily, ...(!s.missions || !modernMissionPeriod(s.missions, 'daily', r.day) ? [quest] : []), ...pending];",'leave daily gift intact');
 return mark+"\nimport { modernMissionPeriod } from './MissionModel';\n"+s;
}
export function patchInit(s){
 if(s.includes(mark))return s;
 return once(s,'export const economy = new Economy(playtestActive() ? isolatedWallet(store, ECONOMY_KEY) : store);',m=>m+'\n'+mark+'\n// Only the real local campaign wallet activates new goals. QA remains isolated.\nif (!playtestActive()) economy.activateMissions();','activate before the first real campaign attempt');
}
export function patchHome(s){
 if(s.includes(mark))return s;
 s=once(s,/state\.taskRewardReady\s*\|\|=\s*craftedActivityRows\(wallet,\s*now,\s*'treasures',\s*'chests'\)[\s\S]*?\.some\(\(row\) => row\.status === 'ready'\);/,m=>m+'\n            state.taskRewardReady ||= missionReady(wallet.missions);','one unified task notification');
 return mark+"\nimport { missionReady } from '../match3/MissionModel';\n"+s;
}
if(!process.argv.includes('--patch-functions-only')){
 for(const [p,fn] of [['src/match3/Economy.ts',patchEconomy],['src/match3/AdventureCraftedActivities.ts',patchActivities],['src/utils/economy.ts',patchInit],['src/ui/AdventureCraftedHome.ts',patchHome]])write(p,fn(read(p)));
 fs.copyFileSync(path.join(here,'MissionModel.ts'),path.join(root,'src/match3/MissionModel.ts'));
 fs.copyFileSync(path.join(here,'ActivityHubV1.ts'),path.join(root,'src/ui/ActivityHubV1.ts'));
 const css='public/adventure-crafted/activities-v1/activities-v1.css';
 const marker='/* Approved Missions R3A V1.';
 if(!read(css).includes(marker))fs.appendFileSync(path.join(root,css),'\n'+fs.readFileSync(path.join(here,'missions-v1.css'),'utf8'));
 fs.copyFileSync(path.join(here,'wallet-regression.cjs'),path.join(root,'scripts/missions-v1-regression.cjs'));
 const pkgPath='package.json',pkg=JSON.parse(read(pkgPath));
 for(const k of ['prebuild','test:build-output']){
  assert.equal(typeof pkg.scripts[k],'string');
  if(!pkg.scripts[k].includes('../ci/missions-v1/model-regression.mjs'))pkg.scripts[k]='node ../ci/missions-v1/model-regression.mjs && '+pkg.scripts[k];
 }
 write(pkgPath,JSON.stringify(pkg,null,2)+'\n');
 console.log('Missions 1.0: 3 daily and 4 weekly objectives, 2 chests, legacy period migration, atomic native wallet claims, V5 interface.');
}

// Temporary engineering snapshot of gameplay sources (removed before final commit).
if (!process.argv.includes('--patch-functions-only')) {
 const {gzipSync}=await import('node:zlib');
 for(const f of ['src/screens/GameScreen.ts','src/match3/Match3Special.ts','src/match3/Match3Board.ts','src/match3/Match3Actions.ts','src/match3/Match3Combo.ts','src/match3/Match3Process.ts','src/match3/Match3.ts','src/match3/Campaign.ts','src/match3/MakarLevel.ts','src/ui/ObstacleLayer.ts','src/match3/Match3Config.ts','src/match3/LevelDesignV1.ts','src/match3/LevelVarietyV1.ts']) {
  if(!fs.existsSync(path.join(root,f)))continue;
  const b=gzipSync(read(f)).toString('base64');for(let i=0;i<b.length;i+=3000)console.log('GAMEPLAY_MISSION_SOURCE '+f+' '+i+' '+b.slice(i,i+3000));
 }
}
