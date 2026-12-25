const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const folder='public/adventure-crafted/field';
const meta=JSON.parse(fs.readFileSync(path.join(folder,'reference-chip-v1.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>fs.readFileSync(p,'utf8');
function dimensions(b){
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
 for(let i=12;i+8<=b.length;){
  const name=b.toString('ascii',i,i+4),n=b.readUInt32LE(i+4),p=i+8;
  if(name==='VP8X')return [1+b.readUIntLE(p+4,3),1+b.readUIntLE(p+7,3)];
  if(name==='VP8L'){assert.equal(b[p],0x2f);const q=b.readUInt32LE(p+1);return [(q&0x3fff)+1,((q>>>14)&0x3fff)+1];}
  if(name==='VP8 ')return [b.readUInt16LE(p+6)&0x3fff,b.readUInt16LE(p+8)&0x3fff];
  i=p+n+(n&1);
 }
 throw Error('WebP dimensions missing');
}
assert.equal(meta.release,'REFERENCE-CHIPS-1');
assert.equal(meta.poseCount,4*7*5);assert.equal(meta.cutViewCount,4*5*8);
assert.equal(meta.textureCount,2);assert.ok(meta.bytes<meta.beforeBytes*.85);
const expected={'chip-poses-2502.webp':[1624,1160],'chip-fragments-2502.webp':[1088,680]};
const fieldManifest=JSON.parse(read(path.join(folder,'manifest.json')));
const legacy=JSON.parse(read(path.join(folder,'visual-weight-2504.json')));
let bytes=0;
for(const [name,record] of Object.entries(meta.assets)){
 const b=fs.readFileSync(path.join(folder,name));bytes+=b.length;
 assert.equal(hash(b),record.sha256);assert.equal(b.length,record.bytes);
 assert.deepEqual(dimensions(b),expected[name]??[224,224]);
 if(name.startsWith('tile-'))assert.equal(fieldManifest.assets.find(a=>a.file===name).sha256,record.sha256);
 assert.equal(legacy.assets['field/'+name],record.sha256);
}
assert.equal(bytes,meta.bytes);
const ids=['piece-dragon','piece-frog','piece-newt','piece-snake'],shapes=['pomegranate','hexagon','pear','square'];
for(let i=0;i<ids.length;i++){
 const m=meta.models[ids[i]];
 assert.equal(m.model,shapes[i]);assert.ok(m.width>=94&&m.width<118&&m.height>=94&&m.height<118);
 assert.ok(m.poseColorErrorMax<1.5,'compressed render remains visually close to master');
 const c=meta.cutOrigins[m.model];assert.equal(c.length,5);
 for(const o of c){assert.ok(o.x>.1&&o.x<.9&&o.y>.1&&o.y<.9);assert.ok(o.diameter>.4&&o.diameter<1.1);}
}
const art=read('src/ui/RigidChipArt.ts');
assert.ok(art.includes('chip-poses-2502.webp?v=reference-chips-1')&&art.includes('chip-fragments-2502.webp?v=reference-chips-1'));
const m=art.match(/const cutOrigins:[\s\S]*?=\s*([\s\S]*?);\s*export function rigidChipCutOrigin/);assert.ok(m);
const actual=JSON.parse(m[1].replace(/'/g,'"').replace(/,\s*([}\]])/g,'$1')); // Accept both generated and Prettier-normalized TS literal.
for(const id of ids)assert.deepEqual(actual[id],meta.cutOrigins[meta.models[id].model].map(c=>[Number(c.x.toFixed(5)),Number(c.y.toFixed(5))]));
assert.ok(read('src/ui/SurfaceLighting44.ts').includes('if (rigid) return rigid;'));
assert.ok(read('src/match3/Match3Piece.ts').includes('Reference lighting is already authored in the 3D render.'));
console.log('REFERENCE-CHIPS-1: validated exact asset bytes/dimensions, identity mapping, 20 cut origins, frame count, bounded texture cost, manifest and untinted renderer.');
