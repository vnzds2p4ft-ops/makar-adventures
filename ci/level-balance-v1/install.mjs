// Level Balance 1.0 is applied last, after Economy and all prior obstacle overlays.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT || path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_LEVEL_BALANCE_V1';
function once(text,re,replace,label){
 const matches=[...text.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
 assert.equal(matches.length,1,'Level Balance 1.0 source contract: '+label);
 return text.replace(re,replace);
}
export function patchGame(s){
 if(s.includes(marker))return s;
 // Leave isolated obstacle preview mode untouched; ordinary QA level navigation
 // uses the production numbers for inspection, and custom id=0 bypasses in the model.
 s=once(s,/(const spec\s*=\s*preview\s*\?\s*\{\s*\.\.\.selected,\s*mask:\s*undefined,\s*hard:\s*false,\s*moves:\s*preview\.moves,\s*obstacles:\s*\[\],\s*goals:\s*preview\.goals\s*\}\s*:\s*)encounter\s*\?\s*(\{\s*\.\.\.selected,\s*mask:\s*undefined,\s*moves:\s*encounter\.moves,\s*obstacles:\s*\[\],\s*goals:\s*encounter\.goals\s*\})\s*:\s*selected\s*;/,
  '$1encounter\n              ? applyLevelBalanceV1($2, encounter.mode)\n              : applyLevelBalanceV1(selected);','resolved live level');
 return marker+'\nimport { applyLevelBalanceV1 } from "../match3/LevelBalanceV1";\n'+s;
}
export function patchEncounters(s){
 if(s.includes(marker))return s;
 s=once(s,/^(\s*)const goals = template\.goals\.map\(g => \(\{ \.\.\.g \}\)\);/m,(_m,indent)=>[
  '    // Targeted color-gated tutorial relief; leave the isolated QA template intact.',
  "    if (entry.mode === 'parrot' && (id === 73 || id === 80)) {",
  '        for (const [index, item] of items.entries()) {',
  "            if (item.kind === 'parrot' && (id === 73 || item.color === 'gold'))",
  '                items[index] = { ...item, value: Math.min(item.value, 2) };',
  '        }',
  '    }',
  '    const goals = template.goals.map(g => ({ ...g }));'
 ].join('\n'),'two color-specific campaign encounters');
 return marker+'\n'+s;
}
if(!process.argv.includes('--self-test')){
 const game=path.join(root,'src/screens/GameScreen.ts'),campaign=path.join(root,'src/match3/ObstacleCampaign.ts');
 // Check both source anchors before writing anything.
 const outputs=new Map([[game,patchGame(fs.readFileSync(game,'utf8'))],[campaign,patchEncounters(fs.readFileSync(campaign,'utf8'))]]);
 for(const [p,s] of outputs)fs.writeFileSync(p,s);
 fs.copyFileSync(path.join(here,'LevelBalanceV1.ts'),path.join(root,'src/match3/LevelBalanceV1.ts'));
 fs.copyFileSync(path.join(here,'level-balance-v1-regression.cjs'),path.join(root,'scripts/level-balance-v1-regression.cjs'));
 const pkg=path.join(root,'package.json'),text=fs.readFileSync(pkg,'utf8');
 const command='node scripts/level-balance-v1-regression.cjs && ';
 if(!JSON.parse(text).scripts.prebuild.includes(command))
  fs.writeFileSync(pkg,once(text,/("prebuild"\s*:\s*")/,'$1'+command,'prebuild gate'));
 console.log('Level Balance 1.0 installed: 200 fixed level profiles, isolated QA presets preserved; no deployment.');
}
