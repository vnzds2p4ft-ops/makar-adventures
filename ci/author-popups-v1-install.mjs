// Author Popups 1.0 — install optimized presentation after the existing shop skin.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=process.argv[2]||'puzzling-potions',pub=path.join(root,'public');
const source=process.env.AUTHOR_POPUPS_SOURCE||fileURLToPath(new URL('./assets/author-popups-v1/',import.meta.url));
const runtime=process.env.AUTHOR_POPUPS_RUNTIME||fileURLToPath(new URL('./author-popups-v1/',import.meta.url));
const {patchWindow,patchSlider,patchPause,patchGame,patchAssets,patchRewards}=await import(pathToFileURL(path.join(runtime,'presentation.mjs')));
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
const names=['dialog-frame','header-leaf','button-green','button-wood','button-gold','button-disabled','round-close','reward-pill','extra-moves','exit-map','slider-knob','slider-track','slider-fill','switch-knob','switch-on-track','switch-off-track','reward-star'];
assert.deepEqual(manifest.assets.map(a=>a.file).sort(),names.map(n=>'ui/'+n+'.webp').sort());
const assets=manifest.assets.map(a=>{const b=fs.readFileSync(path.join(source,a.file));assert.equal(b.length,a.bytes,a.file);assert.equal(sha(b),a.sha256,a.file);return [a,b]});
const shared=['atlantis-j-review/assets/Author_UI_2_1/J1_A10_coin_M.webp','atlantis-j-review/assets/Author_UI_2_1/J1_A11_heart_empty.webp',...['standard','super','epic'].map(n=>'premium-shop/author-v1/ui/'+n+'-chest.webp')];
for(const f of shared)assert.ok(fs.statSync(path.join(pub,f)).size>0,f);
const art=fs.readFileSync(path.join(runtime,'AuthorPopupArt.ts'),'utf8');
for(const n of names)assert.ok(art.includes("'"+n+"'"),n);
const patches=[['src/ui/MakarWindow.ts',patchWindow],['src/ui/VolumeSlider.ts',patchSlider],['src/popups/PausePopup.ts',patchPause],['src/screens/GameScreen.ts',patchGame],['src/utils/assets.ts',patchAssets],['src/popups/RewardsPopup.ts',patchRewards]];
// Preflight every source patch and its second application before writing anything.
const changes=patches.map(([p,fn])=>{const filename=path.join(root,p),old=fs.readFileSync(filename,'utf8'),next=fn(old);assert.equal(fn(next),next,p+' repeat');return [filename,next]});
const frozen=['src/match3/Economy.ts','src/match3/ShopConfirmation.ts','src/ui/PremiumShop.ts','src/popups/EventsPopup.ts','src/popups/SettingsPopup.ts','src/screens/HomeScreen.ts','src/utils/navigation.ts','public/shared-dock.js'];
const hash=f=>sha(fs.readFileSync(path.join(root,f))),before=frozen.map(hash);
const cssPath=path.join(pub,'premium-windows.css'),css=fs.readFileSync(cssPath,'utf8'),skin=fs.readFileSync(path.join(runtime,'popups.css'),'utf8'),marker='Author Popups 1.0 — only auxiliary';
assert.ok(css.includes('BETA 10.3.5')&&skin.includes(marker));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
assert.ok(pkg.scripts['test:build-output'].includes('author-shop-live-output.mjs'),'Shop install required');
const dest=path.join(pub,'premium-popups/author-v1');
for(const [a,b] of assets){const p=path.join(dest,a.file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b)}
fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(root,'src/ui/AuthorPopupArt.ts'),art);
for(const [p,s] of changes)fs.writeFileSync(p,s);
if(!css.includes(marker))fs.writeFileSync(cssPath,css+'\n'+skin+'\n');
if(!pkg.scripts['test:build-output'].includes('author-popups-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-popups-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n')}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.copyFileSync(path.join(runtime,'live-output.mjs'),path.join(root,'scripts/author-popups-live-output.mjs'));
assert.deepEqual(frozen.map(hash),before,'game economy, confirmation, settings, events and navigation kept byte-for-byte');
console.log('Author Popups: 17 exact transparent WebPs, common window and visual-only game overlays, existing actions preserved.');
