// BETA 11.2.8 — chapter reward projection; keep all economy claims in existing authority.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Economy.ts','src/match3/Campaign.ts','src/match3/CampaignPreview.ts','src/match3/PaintingAdventure.ts','src/popups/PaintingGalleryPopup.ts','src/screens/HomeScreen.ts','src/screens/GameScreen.ts','server/cloud_wallet.py','server/cloud_beta.py','public/painting-collection-model.mjs'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1128-rewards-model.mjs.txt','public/chapter-rewards-model.mjs'],['beta1128-rewards-ui.mjs.txt','public/chapter-rewards-ui.mjs'],['beta1128-regression.cjs.txt','scripts/campaign1128-rewards-regression.cjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const file=root+'public/campaign.html';let html=fs.readFileSync(file,'utf8');
const anchor='<section id="campaign-expansion-preview"';
assert.equal(html.split(anchor).length,2);
const panel='<details id="chapter-rewards-preview"><summary>Награды за главы <small id="chapter-rewards-summary">6 миров</small></summary><p>Награда за полную картину. Доступные награды можно получить в существующей коллекции на главной. Новые награды пока закрыты.</p><div id="chapter-rewards-list"></div></details>';
html=html.replace(anchor,panel+anchor);
assert.equal(html.split('</body>').length,2);
fs.writeFileSync(file,html.replace('</body>','<script type="module" src="./chapter-rewards-ui.mjs"></script></body>'));
fs.appendFileSync(root+'public/premium-map/reference/map-reference.css','\n'+fs.readFileSync(new URL('./beta1128-rewards.css.txt',import.meta.url),'utf8'));
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.8 chapter reward status installed; actual local claim authority and server wallet unchanged.');
