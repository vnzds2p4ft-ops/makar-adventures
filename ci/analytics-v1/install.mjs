import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.ANALYTICS_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_ANALYTICS_V1';
function once(s,a,b,label){
 assert.equal(typeof a==='string'?s.split(a).length-1:[...s.matchAll(new RegExp(a.source,a.flags.replace('g','')+'g'))].length,1,'Analytics patch: '+label);
 return s.replace(a,b);
}
export function patchWallet(s){
 if(s.includes(mark))return s;
 s=once(s,'export class Economy {',m=>m+`
    private analytics?: AnalyticsV1;
    /** Optional, separate diagnostic ledger. Failure never changes game settlement. */
    installAnalytics(analytics: AnalyticsV1 | undefined) { this.analytics = analytics; }
    private analyticsSafe(action: (analytics: AnalyticsV1) => void) {
        if (!this.analytics) return;
        try { action(this.analytics); } catch { /* diagnostics must never stop play */ }
    }
    analyticsBonus(kind: 'formed' | 'activated', name: string) {
        if (this.attempt && !this.attempt.practice) this.analyticsSafe(a => a.bonus(kind, name));
    }
    analyticsCombination() {
        if (this.attempt && !this.attempt.practice) this.analyticsSafe(a => a.combined());
    }
    analyticsAssistance() {
        if (this.attempt && !this.attempt.practice) this.analyticsSafe(a => a.assist());
    }
    analyticsTutorial(action: 'shown' | 'accepted' | 'skipped') {
        if (this.attempt && !this.attempt.practice) this.analyticsSafe(a => a.tutorial(action));
    }`,'optional protected observer');
 s=once(s,'return (this.attempt = Object.freeze({ id, reserved, practice }));',`this.attempt = Object.freeze({ id, reserved, practice });
        if (!practice) this.analyticsSafe(a => a.start(id, !!s.bestStars[id]));
        return this.attempt;`,'actual admission only');
 s=once(s,'if (!this.commitWallet(s)) return false;\n        }\n        this.lastContinueOffer = offer;',`if (!this.commitWallet(s, 'continue')) return false;
            this.analyticsSafe(a => a.assist());
        }
        this.lastContinueOffer = offer;`,'successful paid continuation');
 s=once(s,'this.state = s;\n            this.save();\n            return;','this.state = s;\n            this.save();\n            this.analyticsSafe(a => a.finish(ticket.id, \'losses\'));\n            return;','actual loss, not premature result');
 s=once(s,'if (!this.commitWallet(s)) return;\n            this.pendingVictory = undefined;','if (!this.commitWallet(s, \'victory\')) return;\n            this.analyticsSafe(a => a.finish(ticket.id, \'wins\', { stars, first: details.first && previous === 0, assisted: this.lastContinueOffer > 0 || details.missionGameplay?.extraMoves === true }));\n            this.pendingVictory = undefined;','record only committed native victory');
 s=once(s,'this.state = s;\n        this.save();\n        return reward;','this.state = s;\n        this.save();\n        this.analyticsSafe(a => a.finish(ticket.id, \'wins\', { stars, first: details.first && previous === 0, assisted: this.lastContinueOffer > 0 || details.missionGameplay?.extraMoves === true }));\n        return reward;','legacy gameplay result, not a verified currency transaction');
 s=once(s,'if (ticket === this.attempt) {\n            this.attempt = undefined;','if (ticket === this.attempt) {\n            if (!ticket.practice) this.analyticsSafe(a => a.finish(ticket.id, \'cancelled\'));\n            this.attempt = undefined;','technical exit separated');
 s=once(s,'this.state = s;\n        this.save();\n    }\n    claimEvent(id: EventId)',"this.state = s;\n        this.save();\n        this.analyticsSafe(a => a.finish(ticket.id, 'exits'));\n    }\n    claimEvent(id: EventId)",'confirmed voluntary exit');
 // Instrument only native successful wallet commits and actual clamped deltas.
 s=once(s,'private commitWallet(s: EconomyState): boolean {','private commitWallet(s: EconomyState, analyticsSource?: CurrencySource): boolean {','reasoned commit');
 s=once(s,'this.state = s;\n        try {\n            this.observedRaw = this.storage.getItem(ECONOMY_KEY);','const previousWallet = this.state;\n        this.state = s;\n        if (analyticsSource) this.analyticsSafe(a => a.currency(analyticsSource, previousWallet, s));\n        try {\n            this.observedRaw = this.storage.getItem(ECONOMY_KEY);','record after write only');
 const methods={claimEvent:'event',claimPendingReward:'event',claimDaily:'daily',claimMission:'mission',claimEventStage:'event',claimQuest:'mission',claimMilestone:'milestone',claimMiniTreasure:'treasure',claimPainting:'painting',buyProfileFrame:'frame',buy:'shop'};
 for(const [name,source] of Object.entries(methods)){
  const re=new RegExp('(^    '+name+'\\([^\\n]*\\) *[^\\n]*\\{[\\s\\S]*?)(this\\.commitWallet\\((?:s|state)\\))','m');
  s=once(s,re,(_m,left,call)=>left+call.replace(')', name==='claimPendingReward' ? ", id === 'quest' ? 'mission' : 'event')" : ", '"+source+"')"),'wallet source '+name);
 }
 return mark+"\nimport type { AnalyticsV1, CurrencySource } from './AnalyticsV1';\n"+s;
}
export function patchScreen(s){
 if(s.includes(mark))return s;
 for(const [old,addition] of [
  ['this.missionGameplay.created(name);','economy.analyticsBonus?.(\'formed\', name);'],
  ['this.missionGameplay.activated(name);','economy.analyticsBonus?.(\'activated\', name);'],
  ['this.missionGameplay.combined();','economy.analyticsCombination?.();'],
  ['this.missionGameplay.extraMoves();','economy.analyticsAssistance?.();']
 ])s=once(s,'if(this.missionAttemptActive())'+old, 'if(this.missionAttemptActive()){'+old+' '+addition+'}', 'native '+old);
 s=once(s,'if (tutorialTicket !== this.attempt || this.finished || !this.tutorial.visible) return;\n            this.tutorial.interactiveChildren = true;',m=>m+"\n            economy.analyticsTutorial?.('shown');",'tutorial actually shown');
 s=once(s,'acknowledgeOnboardingLesson(this.tutorialStore(), lesson);',m=>m+"\n        economy.analyticsTutorial?.(skip ? 'skipped' : 'accepted');",'lesson acknowledged');
 return mark+'\n'+s;
}
export function patchInit(s){
 if(s.includes(mark))return s;
 s=once(s,'if (!playtestActive()) economy.activateEventsV1();',m=>m+"\nif (!playtestActive()) economy.installAnalytics(installLocalAnalytics(store));",'normal real campaign, explicit diagnostic flag');
 return mark+"\nimport { installLocalAnalytics } from './AnalyticsDiagnostics';\n"+s;
}
if(!process.argv.includes('--patch-functions-only')){
 const files=[['src/match3/Economy.ts',patchWallet],['src/screens/GameScreen.ts',patchScreen],['src/utils/economy.ts',patchInit]];
 const patched=files.map(([p,fn])=>[p,fn(fs.readFileSync(path.join(root,p),'utf8'))]);
 for(const [p,content] of patched)fs.writeFileSync(path.join(root,p),content);
 for(const [from,to] of [['AnalyticsV1.ts','src/match3/AnalyticsV1.ts'],['Diagnostics.ts','src/utils/AnalyticsDiagnostics.ts'],['regression.cjs','scripts/analytics-v1-regression.cjs']])fs.copyFileSync(path.join(here,from),path.join(root,to));
 const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
 for(const key of ['prebuild','test:build-output'])if(!pkg.scripts[key].includes('analytics-v1-regression.cjs'))pkg.scripts[key]='node scripts/analytics-v1-regression.cjs && '+pkg.scripts[key];
 fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
 console.log('Analytics 1.0: opt-in local diagnostics, lifecycle and committed wallet deltas, bounded aggregate export. No network.');
}
