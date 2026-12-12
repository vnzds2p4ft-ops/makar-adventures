// BETA 11.2.5 — extend the real map with read-only future routes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Campaign.ts','src/match3/CampaignExpansion.ts','src/match3/CampaignPreview.ts','src/match3/Economy.ts','src/match3/PaintingAdventure.ts','src/screens/HomeScreen.ts','src/screens/GameScreen.ts','public/campaign-regions.mjs','public/premium-map/reference/approved-reference.png','server/cloud_beta.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const data=JSON.parse(fs.readFileSync(new URL('./beta1125-map-candidates.json',import.meta.url),'utf8'));
assert.equal(data.length,80);
const names={easy:'лёгкий',medium:'средний',hard:'сложный'};
for(const [i,x] of data.entries()){assert.equal(x.id,i+101);assert.ok(Object.hasOwn(names,x.difficulty));}
const worlds=JSON.parse(fs.readFileSync(new URL('./beta11251-worlds.json',import.meta.url),'utf8'));
const groups=worlds.filter(w=>w.last>100).map(w=>({...w,first:Math.max(101,w.first)}));
const routes=groups.map(g=>{
 const nodes=data.filter(x=>x.id>=g.first&&x.id<=g.last).map(x=>'<span class="future-level difficulty-'+x.difficulty+'" data-candidate-level="'+x.id+'" aria-disabled="true" aria-label="Уровень '+x.id+' · '+names[x.difficulty]+' · готовится">'+x.id+'<small aria-hidden="true">🔒</small></span>').join('');
 return '<details class="future-route"><summary><span>'+g.name+'<small>Уровни '+g.first+'–'+g.last+'</small></span><span class="future-state">Готовится</span></summary><div class="future-levels">'+nodes+'</div></details>';
}).join('');
const panel='<section id="campaign-expansion-preview" aria-labelledby="future-route-title"><h2 id="future-route-title">Продолжение приключений</h2><p>180 уровней в плане · 100 доступны сейчас</p><p class="future-note">Новые маршруты откроются после проверки. Три новых тематических мира · уровни 101–180.</p><div class="future-legend"><span class="difficulty-easy">Лёгкий</span><span class="difficulty-medium">Средний</span><span class="difficulty-hard">Сложный</span></div>'+routes+'</section>';
const path=root+'public/campaign.html';let html=fs.readFileSync(path,'utf8');
const anchor='<section id="routes" aria-label="Участки карты"></section>';
assert.equal(html.split(anchor).length,2,'existing map route anchor');html=html.replace(anchor,anchor+panel);
fs.writeFileSync(path,html);
fs.appendFileSync(root+'public/premium-map/reference/map-reference.css','\n'+fs.readFileSync(new URL('./beta1125-map.css.txt',import.meta.url),'utf8'));
fs.copyFileSync(new URL('./beta1125-regression.cjs.txt',import.meta.url),root+'scripts/campaign1125-map-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.2.5 real map extended with 80 locked future nodes; active route links and rewards preserved.');
