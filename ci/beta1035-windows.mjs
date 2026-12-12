// BETA 10.3.5 — shared modal polish, with no changes to actions or rewards.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/HomeScreen.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/PremiumShop.ts','src/utils/socialAccount.ts','src/match3/Economy.ts','src/match3/Campaign.ts','src/popups/SettingsPopup.ts','src/popups/PausePopup.ts','src/popups/EventsPopup.ts','src/popups/RewardsPopup.ts','public/shared-dock.js','public/campaign-regions.mjs',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const style=fs.readFileSync(new URL('./beta1035-windows.css.txt',import.meta.url),'utf8');
for(const selector of ['#makar-social-account','#makar-online-events','::backdrop','prefers-reduced-motion',':focus-visible'])assert.ok(style.includes(selector));
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Window patch mismatch '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
// Existing Pixi skin is already Sapphire. Harmonize backdrop only; keep all geometry and interaction.
edit('src/ui/MakarWindow.ts','color: sapphire.deep, alpha: 0.79','color: sapphire.deep, alpha: 0.72');
fs.writeFileSync(root+'public/premium-windows.css',style);
for(const p of ['index.html','public/campaign.html'])edit(p,'<link rel="stylesheet" href="./premium-smooth.css">','<link rel="stylesheet" href="./premium-smooth.css"><link rel="stylesheet" href="./premium-windows.css">');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unrelated file changed '+frozen[i]);
console.log('BETA 10.3.5 shared modal styles installed; '+frozen.length+' frozen logic and art hashes preserved.');
