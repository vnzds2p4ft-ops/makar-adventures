// Economy Balance 1.1: award the authored campaign tier without changing legacy
// event eligibility, receipts, shop, life/continue policy or existing saves.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_ECONOMY_BALANCE_11';
function once(s,anchor,next,label){
 const matches=typeof anchor==='string'?s.split(anchor).length-1:[...s.matchAll(new RegExp(anchor.source,anchor.flags.replace('g','')+'g'))].length;
 assert.equal(matches,1,'Economy Balance 1.1 source contract: '+label);
 return s.replace(anchor,next);
}
export function patchEconomy(s){
 if(s.includes(marker))return s;
 s=once(s,"export type Difficulty = 'easy' | 'medium' | 'hard';",m=>m+`
/** Map the displayed, fixed campaign tier onto the existing three base payouts. */
export function campaignRewardTier11(id: number): Difficulty | undefined {
    const tier = difficultyTierV1(id);
    return tier === 'normal' ? 'easy' : tier === 'hard' ? 'medium' : tier === 'expert' ? 'hard' : undefined;
}
`,'campaign tier mapping');
 s=once(s,/details\?:\s*\{\s*difficulty:\s*Difficulty;\s*first:\s*boolean;\s*stars:\s*number;\s*chapter:\s*boolean\s*;?\s*\}/,
  'details?: { difficulty: Difficulty; first: boolean; stars: number; chapter: boolean; campaignReward?: boolean }','settlement type');
 s=once(s,"typeof details.chapter !== 'boolean')","typeof details.chapter !== 'boolean' ||\n                (details.campaignReward !== undefined && typeof details.campaignReward !== 'boolean'))",'settlement validation');
 s=once(s,/const reward = rewardFor\(\s*details\.difficulty,\s*details\.first && previous === 0,\s*stars,\s*previous,\s*details\.chapter,?\s*\);/,
  `// Keep historical event eligibility separate from the displayed payout tier.
        const payoutTier = details.campaignReward ? (campaignRewardTier11(ticket.id) ?? details.difficulty) : details.difficulty;
        const reward = rewardFor(payoutTier, details.first && previous === 0, stars, previous, details.chapter);`,'actual wallet credit');
 return marker+'\nimport { difficultyTierV1 } from "./DifficultyCurveV1";\n'+s;
}
export function patchGame(s){
 if(s.includes(marker))return s;
 s=once(s,/first:\s*!isCompleted\(spec\.id\),/,m=>m+'\n                  campaignReward: true,','live win payout opt-in');
 return marker+'\n'+s;
}
export function deriveStress(s,checks){
 const replace=(anchor,next,label)=>s=once(s,anchor,next,label);
 replace("process.env.ECON_STRESS_CI||path.resolve(__dirname,'../../ci/economy-stress-v1')","process.env.ECON_BALANCE11_CI||path.resolve(__dirname,'../../ci/economy-balance-v11')",'separate evidence directory');
 replace("read(path.join(ci,'trials.json'))","read(path.join(process.env.ECON_STRESS_CI||path.resolve(ci,'../economy-stress-v1'),'trials.json'))",'immutable trial source');
 replace("const core=runtimeModule('Economy')??pure('Economy',{...events,...painting,...treasure},['CONTINUE_MOVES']);",
  "const base=runtimeModule('LevelBalanceV1')??pure('LevelBalanceV1');\nconst curve=runtimeModule('DifficultyCurveV1')??pure('DifficultyCurveV1',base);\nconst core=runtimeModule('Economy')??pure('Economy',{...events,...painting,...treasure,...curve},['CONTINUE_MOVES']);",'actual imported curve');
 replace('// This is the existing settlement contract, not a proposed new reward policy.','// Production live settlement opts into the authored payout tiers.\nassert.match(game,/campaignReward:\\s*true/);','game opt-in');
 replace("const rawCampaign=fs.readFileSync",checks+'\nconst rawCampaign=fs.readFileSync','direct settlement checks');
 replace("difficulty:l.difficulty,first:true,stars,chapter:id===30","difficulty:l.difficulty,first:true,stars,chapter:id===30,campaignReward:true",'first-clear settlement');
 replace("first:false,stars:previous.bestStars[current],chapter:current===30","first:false,stars:previous.bestStars[current],chapter:current===30,campaignReward:true",'replay settlement');
 replace("const output={version:1,","const output={version:1.1,",'report version');
 assert.equal(s.split('process.env.ECON_STRESS_OUTPUT').length-1,3,'report output contract');
 s=s.replaceAll('process.env.ECON_STRESS_OUTPUT','process.env.ECON_BALANCE11_OUTPUT');
 replace("const k=l.tier+' / '+l.difficulty","const k=l.tier+' / '+core.campaignRewardTier11(l.id)",'reward distribution');
 replace('Economy & Progression Stress 1.0 PASS','Economy Balance 1.1 PASS','result label');
 return s;
}
const prior=process.env.ECON_STRESS_CI||path.resolve(here,'../economy-stress-v1');
const filename='economy-balance-11-regression.cjs';
const files=[
 ['src/match3/Economy.ts',patchEconomy],
 ['src/screens/GameScreen.ts',patchGame]
].map(([name,fn])=>{
 const file=path.join(root,name),updated=fn(fs.readFileSync(file,'utf8'));
 assert.equal(fn(updated),updated,'idempotent '+name);
 return [file,updated];
});
const script=deriveStress(fs.readFileSync(path.join(prior,'economy-stress-v1-regression.cjs'),'utf8'),fs.readFileSync(path.join(here,'settlement-checks.cjs'),'utf8'));
if(!process.env.ECON_BALANCE11_GENERATE)assert.ok(fs.existsSync(path.join(here,'report.json')),'missing reference report');
for(const [file,s] of files)fs.writeFileSync(file,s);
fs.writeFileSync(path.join(root,'scripts',filename),script);
const pkg=path.join(root,'package.json'),s=fs.readFileSync(pkg,'utf8'),cmd='node scripts/'+filename+' && ';
if(!JSON.parse(s).scripts.prebuild.includes(cmd))fs.writeFileSync(pkg,once(s,/("prebuild"\s*:\s*")/,'$1'+cmd,'prebuild gate'));
console.log('Economy Balance 1.1 installed: fixed display-tier payouts, unchanged legacy event eligibility, prices, chapter/star rewards and save format.');
