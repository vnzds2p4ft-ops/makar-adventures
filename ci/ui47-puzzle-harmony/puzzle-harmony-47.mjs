import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),hash=b=>createHash('sha256').update(b).digest('hex');
const previous={
 'world-home-45.mjs':'3df1a6b75e3969b5d7e193becc74bd6d50731eadbb4e33a3aacd004d0fb61c1a',
 'world-jigsaw-45.mjs':'5a682cb58dcc88825ea064a7be7045da16d6e9330070b2ffb633a29c12f77962'
};
const writes=[];
for(const [name,expected] of Object.entries(previous)){
 const dest=path.join(base,'public/atlantis-j-review',name),old=fs.readFileSync(dest),next=fs.readFileSync(path.join(here,name));
 if(hash(old)===hash(next))continue;
 if(hash(old)!==expected)throw Error('Puzzle Harmony 4.7 source changed: '+name);
 writes.push([dest,next]);
}
for(const [file,bytes] of writes)fs.writeFileSync(file,bytes);
fs.copyFileSync(path.join(here,'puzzle-harmony-47-regression.mjs'),path.join(base,'scripts/puzzle-harmony-47-regression.mjs'));
const file=path.join(base,'package.json'),p=JSON.parse(fs.readFileSync(file,'utf8')),gate='node scripts/puzzle-harmony-47-regression.mjs';
p.scripts['test:puzzle-harmony-47']=gate;
if(!p.scripts.prebuild.includes(gate))p.scripts.prebuild=gate+' && '+p.scripts.prebuild;
fs.writeFileSync(file,JSON.stringify(p,null,2)+'\n');
console.log('Puzzle Harmony 4.7: whisper-soft contours, one seam per locked pair, feathered perimeter, no outer metallic frame.');

await import('../ui48-home-geometry/home-geometry-48.mjs');
