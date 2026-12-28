// Run after the previous B17 overlay. Local files only, no network, no deploy.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.argv[2]??'puzzling-potions');
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const sha=x=>createHash('sha256').update(x).digest('hex');
const loader=path.join(root,'src/ui/PhoenixHunterArt.ts'),board=path.join(root,'src/match3/Match3Board.ts');
const old=fs.readFileSync(loader,'utf8'),code=fs.readFileSync(board,'utf8'),replacement=fs.readFileSync(path.join(here,'PhoenixHunterArt.ts'),'utf8');
if(!old.includes('HUNTER_FRAMES = 80')||!old.includes('b17Impact')||!old.includes("suffix: 'b17'")||!code.includes('playPhoenixImpactB17')||!code.includes('bakedHunterFire')) throw Error('Apply original B17 Engine Update first; no changes written.');
if(!replacement.includes("suffix: 'b17-polish'")||!replacement.includes("suffix: 'b17'")||!replacement.includes('HUNTER_FRAMES = 80'))throw Error('Invalid Polish loader');
if(manifest.frames!==71||manifest.pages!==2||manifest.framesPerPage!==36||manifest.width!==1560||manifest.height!==1560) throw Error('Invalid Polish manifest');
const staged=new Map();
function isAtlas(b){
 if(b.length<30||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')return false;
 const type=b.toString('ascii',12,16);
 if(type==='VP8L'&&b[20]===0x2f){
  const x=b.readUInt32LE(21);
  return (x&0x3fff)+1===1560&&((x>>>14)&0x3fff)+1===1560&&!!(x&(1<<28))&&(x>>>29)===0;
 }
 return type==='VP8X'&&!!(b[20]&0x10)&&b.readUIntLE(24,3)+1===1560&&b.readUIntLE(27,3)+1===1560;
}

for(const colour of ['coral','aqua']){
 const group=manifest.variants[colour];
 if(!group.legacyFramesBitExact||group.pages.length!==2) throw Error('Invalid variant manifest: '+colour);
 for(const [i,m] of group.pages.entries()){
  const name='phoenix-hunter-'+colour+'-b17-polish-'+(i+1)+'.webp';
  if(m.file!==name)throw Error('Unexpected path in manifest');
  const b=fs.readFileSync(path.join(here,name));
  if(b.length!==m.bytes||sha(b)!==m.sha256||!isAtlas(b))throw Error('Invalid atlas '+name);
  staged.set(path.join(root,'public/adventure-crafted/bonuses',name),b);
 }
}
staged.set(loader,replacement);
staged.set(path.join(root,'public/adventure-crafted/bonuses/phoenix-hunter-b17-polish.json'),JSON.stringify(manifest,null,2)+'\n');
for(const [file,b] of staged){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,b)}
console.log('Phoenix B17 Polish installed locally; 71 poses; 80 phases; B17 contact impact intact.');
