// BETA 11.2.4: unified preview catalog and read-only progress compatibility.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Campaign.ts','src/match3/CampaignExpansion.ts','src/match3/CampaignProgress.ts','src/match3/Economy.ts','src/match3/PaintingAdventure.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','public/campaign.html','public/campaign-regions.mjs','server/cloud_beta.py','server/campaign_shadow.cjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const worlds=JSON.parse(fs.readFileSync(new URL('./beta11251-worlds.json',import.meta.url),'utf8'));
assert.equal(worlds.length,6);
for(const [i,w] of worlds.entries()){assert.equal(w.chapter,i+1);assert.equal(w.first,i*30+1);assert.equal(w.last,(i+1)*30);}
const preview=fs.readFileSync(new URL('./beta1124-preview.ts.txt',import.meta.url),'utf8');
fs.writeFileSync(root+'src/match3/CampaignPreview.ts',preview+'\nexport const previewWorlds = '+JSON.stringify(worlds)+' as const;\n');
fs.copyFileSync(new URL('./beta1124-regression.cjs.txt',import.meta.url),root+'scripts/campaign1124-preview-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.4 combined 180-level read-only preview and compatibility fixtures installed.');
