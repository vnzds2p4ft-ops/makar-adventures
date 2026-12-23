// AC.25.11: original colored obstacles, isolated QA routes; no production campaign change.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)), base=path.resolve(here,'../../puzzling-potions');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=fs.readFileSync(path.join(here,'ac2511-source/manifest.json'));
if(digest(raw)!=='8596d69a7bbdf121d16e3f43c04d6d3d3fa408f65f5ca604ddb487ca9483de9a')throw Error('AC.25.11 corrupt manifest');
const {files,patches}=JSON.parse(raw.toString('utf8'));
const writes=new Map();
for(const [src,dst,prior,next] of files){
 if([src,dst].some(p=>p.includes('..')||path.isAbsolute(p)))throw Error('AC.25.11 path');
 const bytes=fs.readFileSync(path.join(here,src)),target=path.join(base,dst);
 if(digest(bytes)!==next)throw Error('AC.25.11 damaged '+src);
 const actual=fs.existsSync(target)?digest(fs.readFileSync(target)):null;
 if(actual!==prior&&actual!==next)throw Error('AC.25.11 unexpected source '+dst+' '+actual);
 writes.set(target,bytes);
}
for(const [dst,from,to] of patches){
 if(!dst.startsWith('src/')||dst.includes('..'))throw Error('AC.25.11 patch path');
 const target=path.join(base,dst),text=writes.has(target)?writes.get(target).toString('utf8'):fs.readFileSync(target,'utf8');
 if(text.includes(to))continue;
 if(text.split(from).length!==2)throw Error('AC.25.11 source mismatch '+dst+' '+from);
 writes.set(target,Buffer.from(text.replace(from,()=>to),'utf8'));
}
for(const [target,bytes] of writes){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);if(!fs.readFileSync(target).equals(bytes))throw Error('AC.25.11 write mismatch '+target);}
console.log('AC.25.11: 4 original obstacle families, 5 QA boards, 28 atlas stages; real ray and settled turtle motion.');
