// BETA 11.1.7 — terminal-state foundation and shadow outcome consistency check.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/MakarLevel.ts','src/match3/RegionalActions.ts','src/match3/Economy.ts','src/match3/Match3Process.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','server/cloud_beta.py','server/cloud_wallet.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
fs.copyFileSync(new URL('./beta1117-completion.ts.txt',import.meta.url),root+'src/match3/LevelCompletion.ts');
fs.copyFileSync(new URL('./beta1117-regression.cjs.txt',import.meta.url),root+'scripts/campaign1117-completion-regression.cjs');
const file=root+'server/campaign_shadow.cjs';let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Completion patch mismatch: '+a);s=s.replace(a,b);}
edit("const {Match3Special}=load('Match3Special');","const {Match3Special}=load('Match3Special');\nconst {settledOutcome}=load('LevelCompletion');");
edit("'MakarLevel','BoardShape'","'MakarLevel','LevelCompletion','BoardShape'");
edit('  return {version,revision,level:spec.id,moves:level.moves,','  const outcome=settledOutcome({moves:level.moves,remaining:level.remaining,pendingEffects:0});\n  check(outcome===level.outcome(),\'inconsistent terminal outcome\');\n  return {version,revision,level:spec.id,moves:level.moves,');
edit('outcome:level.outcome(),campaign_credit:false','outcome,campaign_credit:false');
fs.writeFileSync(file,s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.1.7 terminal gate and shadow outcome consistency installed; live game and wallet unchanged.');
