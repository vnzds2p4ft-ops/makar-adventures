// AC.25.18: original magma, regenerating crystals, sand amphorae and magic barriers, isolated QA routes; no production campaign change.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)), base=path.resolve(here,'../../puzzling-potions');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=fs.readFileSync(path.join(here,'ac2518-source/manifest.json'));
if(digest(raw)!=='fb69401d8c862f2a77f63e2388daa2085f9fb3b91acc67f56cdc72a6cebab5e4')throw Error('AC.25.18 corrupt manifest');
const {files,patches}=JSON.parse(raw.toString('utf8'));
const writes=new Map();
for(const [src,dst,prior,next] of files){
 if([src,dst].some(p=>p.includes('..')||path.isAbsolute(p)))throw Error('AC.25.18 path');
 const bytes=fs.readFileSync(path.join(here,src)),target=path.join(base,dst);
 if(digest(bytes)!==next)throw Error('AC.25.18 damaged '+src);
 const actual=fs.existsSync(target)?digest(fs.readFileSync(target)):null;
 if(actual!==prior&&actual!==next)throw Error('AC.25.18 unexpected source '+dst+' '+actual);
 writes.set(target,bytes);
}
for(const [dst,from,to] of patches){
 if(!dst.startsWith('src/')||dst.includes('..'))throw Error('AC.25.18 patch path');
 const target=path.join(base,dst),text=writes.has(target)?writes.get(target).toString('utf8'):fs.readFileSync(target,'utf8');
 if(text.includes(to))continue;
 if(text.split(from).length!==2)throw Error('AC.25.18 source mismatch '+dst+' '+from);
 writes.set(target,Buffer.from(text.replace(from,()=>to),'utf8'));
}
for(const [target,bytes] of writes){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);if(!fs.readFileSync(target).equals(bytes))throw Error('AC.25.18 write mismatch '+target);}
console.log('AC.25.18: 4 new obstacle families, 5 QA boards, 31 atlas frames; ground cooling, settled-turn regeneration, shell to sand and colored barriers.');
