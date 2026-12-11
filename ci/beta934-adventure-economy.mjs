// BETA 9.3 + 9.4 — Sapphire Adventure World + Premium Economy.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Map/economy patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/match3/Campaign.ts','src/match3/Match3Piece.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
fs.appendFileSync(root+'public/campaign-regions.mjs','\n'+fs.readFileSync(new URL('./beta934-map-model.mjs.txt',import.meta.url),'utf8'));
fs.appendFileSync(root+'public/premium-map/map.css','\n'+fs.readFileSync(new URL('./beta934-map.css.txt',import.meta.url),'utf8'));
const map='public/campaign.html';
edit(map,'<p id="notice" class="notice"></p>','<div class="map-wallet" aria-label="Ресурсы игрока"><div class="map-wallet-item"><span>Жизни</span><strong id="map-lives">—</strong></div><div class="map-wallet-item"><span>Монеты</span><strong id="map-coins">—</strong></div><div class="map-wallet-item"><span>Кристаллы</span><strong id="map-crystals">—</strong></div><div class="map-wallet-item"><span>Звёзды</span><strong id="map-stars">—</strong></div></div><p class="map-wallet-note" id="map-life-time"></p><p id="notice" class="notice"></p><a class="map-daily" id="map-daily" href="./?rewards=daily">Ежедневные награды</a>');
edit(map,'regionStatus,mapWallet,mapProgress,mapMilestones}', 'regionStatus,mapWallet,mapProgress,mapMilestones,mapDifficulty,mapResourceSummary,mapTimer}');
edit(map,"const byId=id=>document.getElementById(id);",[
"const byId=id=>document.getElementById(id);",
"function updateWallet(){",
" const now=Date.now(),s=mapResourceSummary(storage,now);",
" byId('map-lives').textContent=s.unavailable?'—':s.unlimitedUntil?'∞':s.lives+'/5';",
" for(const name of ['coins','crystals','stars'])byId('map-'+name).textContent=s.unavailable?'—':String(s[name]);",
" byId('map-life-time').textContent=s.unavailable?'Сохранение недоступно':s.unlimitedUntil?'Безлимит · '+mapTimer(s.unlimitedUntil-now):s.lives<5?'+1 жизнь через '+mapTimer(s.nextLifeAt-now):'Все жизни восстановлены';",
" byId('map-daily').textContent='Ежедневные награды'+(s.dailyReady||s.questReady?' · '+(Number(s.dailyReady)+Number(s.questReady))+' к получению':' · задание '+s.wins+'/3');",
"}",
"updateWallet();",
"if(typeof window.setInterval==='function'){const timer=window.setInterval(updateWallet,1000);window.addEventListener('pagehide',()=>window.clearInterval(timer),{once:true});}",
].join('\n'));
edit(map,"el.className='level '+(done?'done':i===current?'current':'locked');","const difficulty=mapDifficulty(i);el.className='level '+(done?'done':i===current?'current':'locked')+' difficulty-'+difficulty;");
edit(map,"el.setAttribute('aria-label',\`Уровень \${i}: \${done?", "el.setAttribute('aria-label',\`Уровень \${i}, \${{easy:'лёгкий',medium:'средний',hard:'сложный'}[difficulty]}: \${done?");
edit(map,'Звёзды — лучший результат · золотой — текущий · замок — закрыт','Зелёный — лёгкий · жёлтый — средний · чёрный — сложный · золотое кольцо — текущий · замок — закрыт');
edit(map,'Makar’s Adventures · BETA 6.6.0','Makar’s Adventures · Sapphire BETA 9.4');
const main='src/main.ts';
edit(main,"import { ChestsPopup } from './popups/RewardsPopup';","import { ChestsPopup, RewardsPopup } from './popups/RewardsPopup';");
edit(main,"if (getUrlParam('rewards') === 'chests') await navigation.presentPopup(ChestsPopup);","if (getUrlParam('rewards') === 'chests') await navigation.presentPopup(ChestsPopup);\n        else if (getUrlParam('rewards') === 'daily') await navigation.presentPopup(RewardsPopup);");
const rewards='src/popups/RewardsPopup.ts';
edit(rewards,"if(this.tab==='shop')this.updateShopBalance();","this.updateShopBalance();");
edit(rewards,"this.displayedDay=day;","this.displayedDay=day;\n        // No wallet writes from the map; all actual claims remain in this popup.");
edit(rewards,"if(this.tab!=='shop')return;","if(this.tab!=='shop'){this.updateShopBalance();return;}");
edit(rewards,"const text=\`Монеты \${s.coins} · Кристаллы \${s.crystals}\\n♥ \${life}\`;","const stars=Object.values(s.bestStars).reduce((a,b)=>a+b,0);\n        const text=\`Монеты \${s.coins} · Кристаллы \${s.crystals}\\n★ \${stars} · ♥ \${life}\`;");
edit(rewards,"this.row(\`Серия: \${r.streak}/7 · день по UTC\`,","this.row(\`Ежедневный подарок · серия \${r.streak}/7\`,");
edit(rewards,"this.row(\`Задание: победы \${r.wins}/3\`,","this.row(\`Ежедневное задание · победы \${r.wins}/3\`,");
// Reward claims must not mutate a wallet during an active game attempt.
const eco='src/match3/Economy.ts';
for(const key of ['claimEvent(id:EventId){','claimDaily(){','claimQuest(){','claimMilestone(id:Milestone){'])edit(eco,key,key+'if(this.attempt)return false;');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Approved gameplay changed: '+frozen[i]);
fs.writeFileSync(root+'scripts/adventure934-regression.cjs',fs.readFileSync(new URL('./beta934-regression.cjs.txt',import.meta.url),'utf8'));
console.log('BETA 9.3–9.4 Sapphire map, real wallet projection and reward attempt guards installed');
