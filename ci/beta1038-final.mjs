// BETA 10.3.8 — combined build integration gate; no new visual or game logic changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const names=['premium-ui-harmony.css','premium-mobile.css','premium-smooth.css','premium-windows.css'];
assert.equal(fs.readFileSync(root+'public/premium-menu.css','utf8'),names.map(n=>fs.readFileSync(root+'public/'+n,'utf8')).join('\n'),'menu stylesheet cascade order');
for(const p of ['index.html','public/campaign.html']){
 const s=fs.readFileSync(root+p,'utf8');
 for(const n of ['shared-dock.css','premium-menu.css','premium-type.css'])assert.equal(s.split('href="./'+n+'"').length,2,p+' '+n);
 assert.equal(s.split('src="./shared-dock.js"').length,2,p+' shared navigation script');
 for(const n of names)assert.ok(!s.includes('href="./'+n+'"'),p+' duplicate styles');
 assert.ok(s.includes('fonts/makar-rounded.css'),p+' original font registration');
}
const dock=fs.readFileSync(root+'public/shared-dock.js','utf8');
assert.ok(dock.includes("tabs=['map','rating','home','team','shop']"));
assert.ok(dock.includes('if(nav.dataset.active===String(i))return;'));
const home=fs.readFileSync(root+'src/screens/HomeScreen.ts','utf8');
for(const marker of ['openEmbeddedMap','dockSyncAt','makar-premium-map','campaign.html?embedded=1','this.dockSelect'])assert.ok(home.includes(marker),'missing navigation integration '+marker);
assert.ok(!home.includes('if(i===0){dock.go(0);return;}'),'legacy map reload must not return');
for(const p of ['src/match3/Economy.ts','src/match3/Campaign.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/PremiumShop.ts','public/campaign-regions.mjs',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')]){
 const b=fs.readFileSync(root+p);assert.ok(b.length>0,p);
 console.log('BETA 10.3.8 integrated file',p,createHash('sha256').update(b).digest('hex'));
}
console.log('BETA 10.3.8 final integration gate passed; browser/device visual validation remains required.');
