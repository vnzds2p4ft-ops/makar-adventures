// Progression V1 — after all historical build overlays. Existing keys, economy and art stay intact.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {stripTypeScriptTypes} from 'node:module';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.PROGRESSION_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_PROGRESSION_V1';
const read=n=>fs.readFileSync(path.join(here,n),'utf8');
const at=n=>path.join(root,n);
function once(s,re,replacement,label){
 const count=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))].length;
 assert.equal(count,1,'Progression source contract: '+label);
 return s.replace(re,replacement);
}
function marked(s,fn){return s.includes(mark)?s:mark+'\n'+fn(s);}
const patchProgress=s=>marked(s,s=>once(s,/    get unlocked\(\) \{/,read('restore-methods.ts')+'    get unlocked() {','shared restore API'));
const patchCampaign=s=>marked(s,s=>{
 s=once(s,/let progress: CampaignProgress \| undefined;\s*function loadProgress\(\) \{[\s\S]*?\n\}\s*(?=export function unlockedLevel\()/,read('legacy-campaign-loading.ts'),'refreshable campaign');
 s=once(s,/if \(!state\.complete\(id\)\) return;/,'if (state.isCompleted(id) || !state.complete(id)) return;','replay does not rewrite campaign');
 s=once(s,/(function persistProgress\(state: CampaignProgress\) \{[\s\S]*?\/\* session fallback \*\/\s*\})\s*\n\}/,'$1\n    try { observedProgressRecords = CampaignProgress.readRecords(localStorage, ECONOMY_KEY); } catch { /* keep session */ }\n}','observe exact saved records');
 return s;
});
const patchIsland=s=>marked(s,s=>{
 s=once(s,/export function earnedStars\(store\)\{[\s\S]*?\n\}/,`let islandProgressStore, islandProgressRecords, islandProgressCount=0;
export function earnedStars(store){
 store=storageOrDefault(store);
 try {
  const records=CampaignProgress.readRecords(store);
  if(store!==islandProgressStore||!islandProgressRecords?.every((v,i)=>v===records[i])){
   islandProgressCount=CampaignProgress.restoreRecords(records).state.count;
   islandProgressStore=store;islandProgressRecords=records;
  }
  return islandProgressCount;
 } catch { return 0; }
}`,'island contiguous first victories');
 return "import {CampaignProgress} from '../../progression-v1.mjs';\n"+s;
});
const patchCollection=s=>marked(s,s=>{
 s=once(s,/export function collectionProgress\(wallet,worlds,activeLimit=COLLECTION_SIZE\)\{/,'export function collectionProgress(wallet,worlds,activeLimit=COLLECTION_SIZE,confirmedCompleted){','optional read-only campaign count');
 s=once(s,/ const paintings=worlds\.map\(w=>\{/,' const walletCompleted=completed;\n if(Number.isInteger(confirmedCompleted))completed=Math.max(0,Math.min(activeLimit,confirmedCompleted));\n const paintings=worlds.map(w=>{','preserve separate wallet entitlement');
 s=once(s,/return \{\.\.\.w,revealed,playable,total,pieces,pieceTotal,regions:/,'return {...w,revealed,playable,total,pieces,pieceTotal,rewardable:walletCompleted>=w.last&&playable===total,regions:','wallet reward gate');
 s=once(s,/const raw=storage\.getItem\('makar\.economy\.v1'\);\s*return \{\.\.\.collectionProgress\(raw===null\?\{\}:JSON\.parse\(raw\),worlds,activeLimit\),unavailable:false\};/,`const records=CampaignProgress.readRecords(storage),raw=records[3];
  const {state}=CampaignProgress.restoreRecords(records);
  let wallet,unavailable=false;
  try { wallet=raw===null?{}:JSON.parse(raw); } catch { wallet={};unavailable=true; }
  return {...collectionProgress(wallet,worlds,activeLimit,state.count),unavailable};`,'read same projection as campaign');
 return "import {CampaignProgress} from './progression-v1.mjs';\n"+s;
});
const patchChapterRewards=s=>marked(s,s=>{
 s=once(s,/export function chapterRewards\(wallet,worlds,activeLimit=200\)\{/,'export function chapterRewards(wallet,worlds,activeLimit=200,confirmedCompleted){','chapter rewards optional display count');
 s=once(s,/collectionProgress\(wallet,worlds,activeLimit\)/,'collectionProgress(wallet,worlds,activeLimit,confirmedCompleted)','same chapter progress');
 s=once(s,/p\.revealed\s*===\s*p\.total(?=\s*\?\s*['"]ready)/,'p.rewardable','keep wallet-only payment authority');
 s=once(s,/const raw=storage\.getItem\('makar\.economy\.v1'\);\s*return \{unavailable:false,rows:chapterRewards\(raw===null\?\{\}:JSON\.parse\(raw\),worlds,activeLimit\)\};/,`const records=CampaignProgress.readRecords(storage),raw=records[3];
  const {state}=CampaignProgress.restoreRecords(records);
  let wallet,unavailable=false;
  try { wallet=raw===null?{}:JSON.parse(raw); } catch { wallet={};unavailable=true; }
  return {unavailable,rows:chapterRewards(wallet,worlds,activeLimit,state.count)};`,'shared chapter rewards display');
 return "import {CampaignProgress} from './progression-v1.mjs';\n"+s;
});
const patchStory=s=>marked(s,s=>{
 // Retain the legacy projection and its other fields/options for old callers.
 s=once(s,/export function readChapterProgress\s*\(/,'function readLegacyChapterProgress(','existing story reader');
 return "import {CampaignProgress} from './progression-v1.mjs';\n"+s+`
export function readChapterProgress(storage, ...args) {
 const legacy=readLegacyChapterProgress(storage,...args);
 // The old default/partial campaigns retain their original behavior.
 if(args[0]!==200)return legacy;
 try {
  const {state}=CampaignProgress.restoreRecords(CampaignProgress.readRecords(storage));
  return {...legacy,...state.snapshot(),finished:state.finished};
 } catch { return legacy; }
}
`;
});
const patchPopup=s=>marked(s,s=>{
 // Campaign-confirmed legacy wins reveal art; only actual wallet receipts allow payment.
 return once(s,/collectionCards\(completedCount\(\),\s*campaignSize,\s*economy\.snapshot\(\)\.rewards\.claimed\)/,`(() => {
            const wallet = economy.snapshot();
            let paid = 0;
            while (paid < campaignSize && Object.hasOwn(wallet.bestStars, String(paid + 1)) && wallet.bestStars[paid + 1] >= 1 && wallet.bestStars[paid + 1] <= 3) paid++;
            return collectionCards(completedCount(), campaignSize, wallet.rewards.claimed).map(card => ({
                ...card, rewardable: card.rewardable && paid >= card.last,
            }));
        })()`,'popup wallet claim eligibility');
});
const patchCollectionUI=s=>marked(s,s=>{
 // Prior model used revealed count for the copy; wallet eligibility is separate.
 return once(s,/p\.revealed\s*===\s*p\.total(?:\s*&&\s*p\.chapter\s*<=\s*[36])?(?=\s*\?\s*['"]Награда доступна)/,'p.rewardable','public reward copy');
});
const targets=[
 ['src/match3/CampaignProgress.ts',patchProgress],
 ['src/match3/Campaign.ts',patchCampaign],
 ['public/adventure-crafted/home-v3/island-development.mjs',patchIsland],
 ['public/painting-collection-model.mjs',patchCollection],
 ['public/story-state.mjs',patchStory],
 ['public/chapter-rewards-model.mjs',patchChapterRewards],
 ['src/popups/PaintingGalleryPopup.ts',patchPopup],
 ['public/painting-collection-ui.mjs',patchCollectionUI],
];
const outputs=targets.map(([file,fn])=>{const p=at(file),s=fn(fs.readFileSync(p,'utf8'));assert.equal(fn(s),s);return [p,s]});
for(const [p,s] of outputs)fs.writeFileSync(p,s);
// Same class implementation in engine and browser, generated without a duplicate algorithm.
const source=outputs[0][1];
fs.writeFileSync(at('public/progression-v1.mjs'),stripTypeScriptTypes(source,{mode:'transform'}));
fs.copyFileSync(path.join(here,'progression-v1-regression.cjs'),at('scripts/progression-v1-regression.cjs'));
const pkg=at('package.json'),s=fs.readFileSync(pkg,'utf8'),prefix='node scripts/progression-v1-regression.cjs && ';
if(!JSON.parse(s).scripts.prebuild.includes(prefix))fs.writeFileSync(pkg,once(s,/("prebuild"\s*:\s*")/,'$1'+prefix,'prebuild gate'));
console.log('Progression 1.0 installed: single contiguous campaign projection, separate wallet entitlement, refreshed saves, six worlds and island.');
