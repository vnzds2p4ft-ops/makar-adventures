// BETA 10.2.3.2 — correct frame overlap and restore long route landscapes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/HomeScreen.ts','src/screens/GameScreen.ts','src/match3/Campaign.ts','src/match3/Economy.ts','public/premium-map/reference/approved-reference.png','public/campaign-regions.mjs'];
const hash=f=>createHash('sha256').update(fs.readFileSync(root+f)).digest('hex'),before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Map feedback patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
fs.appendFileSync(root+'public/premium-map/reference/map-reference.css',fs.readFileSync(new URL('./beta10232-map-feedback.css.txt',import.meta.url),'utf8'));
edit('public/campaign.html','section.open=state.current||(progress.finished&&region.last===totalLevels);','section.open=false;');
edit('public/campaign.html','Makar’s Adventures · BETA 10.2.3','Makar’s Adventures · BETA 10.2.3.2');
// Seven nearest levels remain visible; full routes expand on world shortcut or current-level jump.
edit('scripts/adventure-pages-regression.mjs',"check(routes.filter(x=>x.open).length===1,'current route expanded');","check(routes.filter(x=>x.open).length===0,'full routes initially collapsed');");
const style=fs.readFileSync(root+'public/premium-map/reference/map-reference.css','utf8');
for(const world of ['atlantis','jungle','safari']){
 const name='public/premium-map/'+world+'.webp';
 assert.ok(fs.readFileSync(root+name).subarray(8,12).equals(Buffer.from('WEBP')),'missing route art '+world);
 assert.ok(style.includes("url('../"+world+".webp')"),'missing reference CSS path '+world);
}
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unrelated file changed '+frozen[i]);
console.log('BETA 10.2.3.2 frame clearances, explicit route landscapes and compact default; approved assets unchanged.');
