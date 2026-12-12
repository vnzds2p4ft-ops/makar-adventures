// BETA 11.2.6: optional interactive training on the real map; no gameplay mutation.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Campaign.ts','src/match3/CampaignPreview.ts','src/match3/Match3Actions.ts','src/match3/Match3Process.ts','src/screens/GameScreen.ts','src/screens/HomeScreen.ts','src/match3/Economy.ts','server/cloud_beta.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
for(const [a,b] of [['beta1126-tutorial-model.mjs.txt','public/tutorial-model.mjs'],['beta1126-tutorial-ui.mjs.txt','public/tutorial-ui.mjs'],['beta1126-regression.cjs.txt','scripts/campaign1126-tutorial-regression.cjs']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'public/campaign.html';let html=fs.readFileSync(p,'utf8');
const anchor='<section id="routes" aria-label="Участки карты"></section>';
assert.equal(html.split(anchor).length,2);
const panel='<details id="makar-tutorial"><summary>Обучение с Макаром <small id="tutorial-count">0/12 уроков</small></summary><p>Тренировка без расхода жизней и инструментов. Уроки можно пропустить или повторить.</p><div id="tutorial-lessons"></div><h3 id="tutorial-title"></h3><p id="tutorial-text"></p><div id="tutorial-grid" hidden></div><p id="tutorial-feedback" aria-live="polite"></p><div class="tutorial-actions"><button type="button" id="tutorial-done">Понятно</button><button type="button" id="tutorial-skip">Пропустить</button><button type="button" id="tutorial-reset">Начать заново</button></div></details>';
html=html.replace(anchor,panel+anchor);
assert.equal(html.split('</body>').length,2);
html=html.replace('</body>','<script type="module" src="./tutorial-ui.mjs"></script></body>');
fs.writeFileSync(p,html);
fs.appendFileSync(root+'public/premium-map/reference/map-reference.css','\n'+fs.readFileSync(new URL('./beta1126-tutorial.css.txt',import.meta.url),'utf8'));
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.6 optional interactive training card installed on map; game and economy untouched.');
