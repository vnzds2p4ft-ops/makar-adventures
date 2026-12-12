// BETA 11.1.2 — extend the internal rules audit without changing the game.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Match3Combo.ts','src/match3/Match3Special.ts','src/match3/Match3Board.ts','src/match3/Match3Process.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/match3/Economy.ts','src/match3/Campaign.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1112-combo.cjs.txt','server/combo_contract.cjs'],['beta1112-regression.cjs.txt','scripts/campaign1112-combo-regression.cjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const file=root+'server/campaign_shadow.cjs',s=fs.readFileSync(file,'utf8'),marker="'Match3Special','ColourVolley'";
assert.equal(s.split(marker).length,2);
fs.writeFileSync(file,s.replace(marker,"'Match3Special','Match3Combo','ColourVolley'"));
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.1.2 internal combo contract fixtures installed; production combo and gameplay files unchanged.');
