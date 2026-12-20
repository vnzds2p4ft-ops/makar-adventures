import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),marker='AUTHOR_WORLD_ART_46';
const records=JSON.parse(fs.readFileSync(path.join(here,'patches.json'),'utf8'));
const pending=[];
for(const {path:rel,patches} of records){
 const f=path.join(base,rel);let text=fs.readFileSync(f,'utf8');
 if(text.includes(marker))continue;
 for(const [from,to] of patches){
  if(text.split(from).length!==2)throw Error('World Art 4.6 anchor mismatch: '+rel+' / '+from.slice(0,100));
  text=text.replace(from,()=>to);
 }
 pending.push([f,text+(rel.endsWith('.html')?'\n<!-- '+marker+' -->\n':'\n/* '+marker+' */\n')]);
}
for(const [f,text] of pending)fs.writeFileSync(f,text);
const dst=path.join(base,'public/premium-home/world46');fs.mkdirSync(dst,{recursive:true});
for(const f of ['jungle','safari','dinosaurs','egypt','ice'])fs.copyFileSync(path.join(here,'paintings',f+'.webp'),path.join(dst,f+'.webp'));
fs.copyFileSync(path.join(here,'world-art-46-regression.cjs'),path.join(base,'scripts/world-art-46-regression.cjs'));
const f=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(f,'utf8')),gate='node scripts/world-art-46-regression.cjs';
pkg.scripts['test:world-art-46']=gate;
const ts=records.filter(a=>a.path.endsWith('.ts')).map(a=>a.path).join(' ');
if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+' && '+pkg.scripts.prebuild.replace(' && run-s clean', ' && prettier --write '+ts+' && run-s clean');
fs.writeFileSync(f,JSON.stringify(pkg,null,2)+'\n');
console.log('World Art 4.6: approved portraits, 25/45 puzzle pieces, 200 planned levels, 100 active. Existing Atlantis masks and reward authority untouched.');

await import("../ui47-puzzle-harmony/puzzle-harmony-47.mjs");
