import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),dir='public/atlantis-j-review/',artDir='public/author-ui-harmony/home43/',marker='/* AUTHOR_CHAPTER_PROGRESS_52 */';
const read=f=>fs.readFileSync(path.join(base,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(base,f),s);
function edit(f,fn){const s=read(f);if(s.includes(marker))return;const next=fn(s);if(next===s)throw Error('Chapter 5.2: no changes '+f);write(f,next+'\n'+marker+'\n');}
function replace(s,a,b){if(!s.includes(a))throw Error('Chapter 5.2: missing anchor '+a.slice(0,120));return s.replace(a,b);}
fs.copyFileSync(path.join(here,'chapter-progress-52.mjs'),path.join(base,dir,'chapter-progress-52.mjs'));
for(const file of ['banner-52.png','progress-52.png'])fs.copyFileSync(path.join(here,file),path.join(base,artDir,file));
edit(dir+'home-widgets-48.mjs',s=>{
 s=replace(s,"import {drawTopHud51} from './home-top-51.mjs';","import {drawTopHud51} from './home-top-51.mjs';\nimport {drawChapterProgress52} from './chapter-progress-52.mjs';");
 const x=s.indexOf(' const [bx,by,bw,bh]=lay.bannerBox;'),y=s.indexOf('\n}\nexport function drawHomeActions48',x);
 if(x<0||y<0)throw Error('Chapter 5.2: old banner block not found');
 return s.slice(0,x)+' drawChapterProgress52(c,lay,art,names,d);'+s.slice(y);
});
edit(dir+'atlantis-home.mjs',s=>{
 s=replace(s,"import {loadHudFont51} from './home-top-51.mjs';","import {loadHudFont51} from './home-top-51.mjs';\nimport {loadChapterFont52} from './chapter-progress-52.mjs';");
 s=replace(s,'if(externalDock)await loadHudFont51();','if(externalDock)await Promise.all([loadHudFont51(),loadChapterFont52()]);');
 return replace(s,"settings51:'settings-51.png'","settings51:'settings-51.png',banner52:'banner-52.png',progress52:'progress-52.png'");
});
edit(dir+'world-home-45.mjs',s=>{
 s=replace(s,"import {loadHudFont51} from './home-top-51.mjs';","import {loadHudFont51} from './home-top-51.mjs';\nimport {loadChapterFont52} from './chapter-progress-52.mjs';");
 s=replace(s,'await loadHudFont51();','await Promise.all([loadHudFont51(),loadChapterFont52()]);');
 return replace(s,"settings51:url(home,'settings-51.png')","settings51:url(home,'settings-51.png'),banner52:url(home,'banner-52.png'),progress52:url(home,'progress-52.png')");
});
edit('scripts/ui-harmony-40-regression.mjs',s=>replace(s,"'calendar-43.webp','wallet-43.webp','banner-43.webp','action-43.webp'","'calendar-43.webp','wallet-51.png','avatar-frame-51.png','settings-51.png','banner-52.png','progress-52.png','action-43.webp'"));
fs.copyFileSync(path.join(here,'chapter-progress-52-regression.mjs'),path.join(base,'scripts/chapter-progress-52-regression.mjs'));
const f='package.json',p=JSON.parse(read(f)),gate='node scripts/chapter-progress-52-regression.mjs';p.scripts['test:chapter-progress-52']=gate;if(!p.scripts.prebuild.includes(gate))p.scripts.prebuild=gate+' && '+p.scripts.prebuild;write(f,JSON.stringify(p,null,2)+'\n');
console.log('Chapter Progress 5.2: short/long names safely fitted, parchment ribbon, single recessed green progress capsule.');
await import('../qa522-playtest/playtest-522-install.mjs');
