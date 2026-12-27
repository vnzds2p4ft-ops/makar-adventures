// Final 2D vine art overlay, after the existing verified vine gameplay hooks.
// No rules, hits, goals, carrier identity, board or other obstacles are changed.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions'),pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),queue=(p,d)=>pending.set(p,d);
const marker='// MAKAR_VINE_2D_V1';
function once(s,a,b,label){assert.equal(s.split(a).length,2,'2D vine anchor '+label);return s.replace(a,()=>b);}
let s=read('src/ui/ObstacleLayer.ts');
if(!s.includes(marker)){
 s=once(s,"if (o.kind !== 'vine' || !vineOverlayTexture(o.hp)) continue;","if (o.kind !== 'vine' || !vineOverlayTexture(o.hp, this.board.getPieceByPosition(o)?.name)) continue;",'refresh actual shape');
 s=once(s,"if (o.kind === 'vine' && vineOverlayTexture(o.hp || 1)) {","if (o.kind === 'vine' && vineOverlayTexture(o.hp || 1, this.board.getPieceByPosition(o)?.name)) {",'damage art shape');
 s=once(s,"this.vineFx.start(this.key(o), before, at.x, at.y, this.board.tileSize, nextVine,\n                        () => this.board.getPieceByPosition(o) === carrier);","this.vineFx.start(this.key(o), before, at.x, at.y, this.board.tileSize, nextVine,\n                        () => this.board.getPieceByPosition(o) === carrier, carrier.name);",'release actual shape');
 s=once(s,"const flatVine = o.kind === 'vine' ? vineOverlayTexture(o.hp) : undefined;","const flatVine = o.kind === 'vine' ? vineOverlayTexture(o.hp, this.board.getPieceByPosition(o)?.name) : undefined;",'static actual shape');
 queue('src/ui/ObstacleLayer.ts',marker+'\n'+s);
}
s=read('scripts/ac2405-obstacle-impact-regression.cjs');
if(!s.includes(marker)){
 s=once(s,"Assets:{async load({alias}={}){if(alias?.startsWith('vine-wrap-21-'))vineLoads++;const size=alias?.startsWith('vine-wrap-21-release-')?768:192;return {width:size,height:size,orig:{width:size,height:size},source:{alias}};}}",
 "Assets:{async load({alias}={}){if(alias?.startsWith('vine-wrap-2d-')){vineLoads++;const d=alias.split('-').at(-1).split('x').map(Number);return {width:d[0],height:d[1],orig:{width:d[0],height:d[1]},source:{alias}};}return {width:192,height:192,orig:{width:192,height:192},source:{alias}};}}",'trim-aware mock asset geometry');
 s=once(s,'assert.equal(vineLoads,6);','assert.equal(vineLoads,12);assert.equal(new Set([\'piece-dragon\',\'piece-newt\',\'piece-frog\',\'piece-snake\'].map(n=>vineOverlayTexture(3,n))).size,4);','one loading pass and four actual shape textures');
 for(const hp of [1,2,3]){
  const old='children[0].texture,vineOverlayTexture('+hp+'))';
  assert.ok(s.includes(old),'2D fixture marker '+hp);
  s=s.split(old).join('children[0].texture,vineOverlayTexture('+hp+',v.piece.name))');
 }
 s=s.replace('Vine Wrap 2.1: loaded once','Vine 2D 1.0: loaded once');
 queue('scripts/ac2405-obstacle-impact-regression.cjs',marker+'\n'+s);
}
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8')),hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(manifest.version,'MAKAR-VINE-2D-1');assert.equal(manifest.frames,25);assert.equal(Object.keys(manifest.assets).length,12);
for(const [file,m] of Object.entries(manifest.assets)){
 const b=fs.readFileSync(path.join(here,file));
 assert.equal(b.length,m.bytes,file);assert.equal(hash(b),m.sha256,file);
 assert.equal(b.subarray(12,16).toString(),'VP8L');assert.equal(b[20],0x2f);const bits=b.readUInt32LE(21);assert.equal((bits&0x3fff)+1,m.width);assert.equal(((bits>>>14)&0x3fff)+1,m.height);assert((bits>>>28)&1);
 queue('public/adventure-crafted/vine-2d-v1/'+file,b);
}
queue('public/adventure-crafted/vine-2d-v1/manifest.json',fs.readFileSync(path.join(here,'manifest.json')));
for(const f of ['VineReleaseMotion.ts','VineProductionV2.ts','Vine2DLayout.ts'])queue('src/ui/'+f,fs.readFileSync(path.join(here,f)));
 // Preserve the existing prebuild and dist command names, replace only their
 // old 13-frame visual assertions with the new 300-frame acceptance suite.
queue('scripts/vine-production-v2-regression.cjs',fs.readFileSync(path.join(here,'vine-2d-regression.cjs')));
for(const [f,b] of pending){const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);}
console.log('Vine 2D 2.0 installed: contoured arc-length withdrawal, original four stationary overlays, 25 timed 2D poses per hit; unchanged rules.');
