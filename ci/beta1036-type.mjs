// BETA 10.3.6 — use the existing custom font, with readable body/input text.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/HomeScreen.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/ReferenceHomeLayout.ts','src/ui/GameTypography.ts','src/ui/MakarWindow.ts','src/ui/PremiumShop.ts','src/utils/socialAccount.ts','src/match3/Economy.ts','src/match3/Campaign.ts','public/shared-dock.js','public/fonts/makar-sapphire-soft.woff2',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const font=fs.readFileSync(root+'public/fonts/makar-sapphire-soft.woff2');
assert.equal(font.toString('ascii',0,4),'wOF2');assert.equal(font.readUInt32BE(8),font.length);
const style=fs.readFileSync(new URL('./beta1036-type.css.txt',import.meta.url),'utf8');
for(const p of ['index.html','public/campaign.html']){
 const f=root+p,s=fs.readFileSync(f,'utf8'),mark='<link rel="stylesheet" href="./premium-windows.css">';
 assert.equal(s.split(mark).length,2,p);
 // Map may be served independently or embedded. Ensure the original font face is registered.
 const fontLink=s.includes('fonts/makar-rounded.css')?'':'<link rel="stylesheet" href="./fonts/makar-rounded.css">';
 fs.writeFileSync(f,s.replace(mark,mark+fontLink+'<link rel="stylesheet" href="./premium-type.css">'));
}
fs.writeFileSync(root+'public/premium-type.css',style);
for(const role of ['display-font','reading-font','title-size','heading-size','action-size','body-size','caption-size'])assert.ok(style.includes('--makar-'+role));
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Unexpected change '+frozen[i]);
console.log('BETA 10.3.6 shared typography roles and original font registration verified; '+frozen.length+' frozen source/asset hashes preserved.');
