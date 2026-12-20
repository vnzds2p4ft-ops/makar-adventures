import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),marker='AUTHOR_UI_MAP_43';
function put(p,b){const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Map43 anchor not unique: '+a.slice(0,120));return s.replace(a,()=>b);}
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
const records=JSON.parse(fs.readFileSync(path.join(here,'map43-assets.json'),'utf8'));
for(const item of records){
 const bytes=fs.readFileSync(path.join(here,'art',item.name));
 if(bytes.length!==item.size||createHash('sha256').update(bytes).digest('hex')!==item.sha)throw Error('Map43 artwork corrupted: '+item.name);
 put('public/author-map-v1/ui43/'+item.name,bytes);
}
put('public/author-map-v1/map-43-style.mjs',fs.readFileSync(path.join(here,'map-43-style.mjs')));
edit('public/author-map-v1/map.css',s=>s+'\n'+fs.readFileSync(path.join(here,'map-43.css'),'utf8'));
edit('public/golden-home-polish.css',s=>replace(s,'/* Home only:',fs.readFileSync(path.join(here,'map-43-dock.css'),'utf8')+'\n/* Home only:'));
edit('public/author-map-v1/map.mjs',s=>{
 s=replace(s,"import {ATLANTIS42_WIDTH","import {map43Medallion} from './map-43-style.mjs';\nimport {ATLANTIS42_WIDTH");
 s=replace(s,"const hud=n=>","const ui43=n=>new URL('ui43/'+n+'.webp',base).href;\nconst hud=n=>");
 s=replace(s,"jumpBtn.textContent='К уровню '+progress.unlocked;","const jumpArrow=element('span','author-map-jump-arrow');jumpArrow.setAttribute('aria-hidden','true');const jumpLabel=element('span','author-map-jump-label','К уровню '+progress.unlocked);jumpBtn.append(jumpArrow,jumpLabel);");
 s=replace(s,"floating.append(rewardsBtn,diaryBtn,jumpBtn);\n const view=element('div','author-map-view');view.append(scroll,floating);shell.append(head,view);","floating.append(rewardsBtn,diaryBtn);\n const footer=element('div','author-map-footer');footer.append(jumpBtn);\n const view=element('div','author-map-view');view.append(scroll,floating);shell.append(head,view,footer);");
 s=replace(s,"node.append(img(ui(model.asset),'author-level-medallion'));","const medal=map43Medallion(model);node.append(img(medal?ui43(medal):ui(model.asset),'author-level-medallion'));");
 s=replace(s,"node.append(img(ui('current-ring'),'author-level-ring'),img(ui('current-pointer'),'author-level-pointer'));","node.append(img(ui('current-pointer'),'author-level-pointer'));");
 s=replace(s,"img(ui('lock'),'author-level-lock')","img(ui43('lock'),'author-level-lock')");
 s=replace(s,"for(let i=0;i<3;i++)stars.append(img(ui(i<model.stars?'star-filled':'star-empty')));","for(let i=0;i<3;i++){const earned=i<model.stars,star=img(earned?ui43('star'):ui('star-empty'));star.dataset.earned=String(earned);stars.append(star);}");
 s=replace(s,"jumpBtn.textContent=active.id===currentRegion.id?'К уровню '+progress.unlocked:'К текущему миру';jumpBtn.setAttribute('aria-label',jumpBtn.textContent);","jumpLabel.textContent=active.id===currentRegion.id?'К уровню '+progress.unlocked:'К текущему миру';jumpBtn.setAttribute('aria-label',jumpLabel.textContent);");
 return s;
});
put('scripts/ui-map-43-regression.mjs',fs.readFileSync(path.join(here,'map-43-regression.mjs')));
put('scripts/map43-assets.json',fs.readFileSync(path.join(here,'map43-assets.json')));
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
pkg.scripts['test:ui-map-43']='node scripts/ui-map-43-regression.mjs';
const gate='node scripts/ui-map-43-regression.mjs && ';if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Map Final Polish 4.3: installed with native panorama and saved progress unchanged.');

await import('../ui43-rating/ui-rating-43.mjs');
