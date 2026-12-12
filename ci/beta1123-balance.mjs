// BETA 11.2.3: internal candidate replay and bounded screening, not live unlock.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/match3/CampaignExpansion.ts','src/match3/Match3Utility.ts','src/match3/Match3Process.ts','src/match3/Economy.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','public/campaign.html','public/campaign-regions.mjs','server/cloud_beta.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const file=root+'server/campaign_shadow.cjs';let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Balance anchor '+a);s=s.replace(a,b);}
edit("const modules=['Campaign','CampaignProgress'", "const modules=['Campaign','CampaignExpansion','CampaignProgress'");
edit('function enqueue(input,trace){','function enqueue(input,trace,candidate){');
edit('replayUnlocked(input,trace));','replayUnlocked(input,trace,candidate));');
edit('async function replayUnlocked(input,trace){',[
'// Internal CI-only path; candidate specs come from the repository, not callers.',
'function replayCandidate(input){return enqueue(input,undefined,true);}',
'async function replayUnlocked(input,trace,candidate){'
].join('\n'));
edit(" check(Number.isInteger(input.level)&&input.level>=1&&input.level<=C.campaignSize,'invalid level');", " check(Number.isInteger(input.level)&&input.level>=1&&(candidate?input.level>=101&&input.level<=180:input.level<=C.campaignSize),'invalid level');");
edit(' const spec=C.campaignLevel(input.level);',' const spec=candidate?load(\'CampaignExpansion\').expansionCandidate(input.level):C.campaignLevel(input.level);');
edit('module.exports={replay,replayTrace,catalog,capabilities,revision,version};','module.exports={replay,replayTrace,replayCandidate,catalog,capabilities,revision,version};');
fs.writeFileSync(file,s);
fs.copyFileSync(new URL('./beta1123-balance.cjs.txt',import.meta.url),root+'scripts/campaign1123-balance-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.3 bounded internal balance screening installed; no live level or wallet changes.');
