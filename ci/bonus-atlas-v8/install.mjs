import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const dir=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(process.argv[2]??path.join(dir,'../../puzzling-potions'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pending=new Map();
const stage=(f,b)=>pending.set(f,b);
const once=(s,a,b,label)=>{if(s.includes(b))return s;assert.equal(s.split(a).length,2,'Atlas V8 anchor: '+label);return s.replace(a,()=>b)};
const base='public/adventure-crafted/bonuses/';
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'assets/atlas8.json'),'utf8'));
assert.equal(manifest.release,'bonus-atlas-v8');
for(const record of [...Object.values(manifest.orbit),...Object.values(manifest.flight),...Object.values(manifest.sphereLayers)]){
 const b=fs.readFileSync(path.join(dir,'assets',record.file));assert.equal(b.length,record.bytes);
 assert.equal(createHash('sha256').update(b).digest('hex'),record.sha256,record.file);
 if(record.file.endsWith('.webp')){
  assert.equal(b.toString('ascii',8,16),'WEBPVP8X');assert.ok(b[20]&0x10);
  assert.equal(b.readUIntLE(24,3)+1,record.width);assert.equal(b.readUIntLE(27,3)+1,record.height);
  assert.equal(record.bounds.length,record.frames);
  assert.ok(record.bounds.every(([a,b,c,d])=>a>=1&&b>=1&&c<record.frameWidth&&d<record.frameHeight),record.file+' unclipped frames');
 }
 stage(base+record.file,b);
}
stage(base+'atlas8.json',JSON.stringify(manifest)+'\n');
const art='src/ui/BonusArt214.ts';let a=read(art);
const oldRigid="await Assets.load({ alias: key, src: new URL('adventure-crafted/bonuses/' + modelFile, document.baseURI).href });";
a=once(a,oldRigid,`try {
                    await Assets.load({ alias: key, src: new URL('adventure-crafted/bonuses/atlas8-orbit-' + (isPhoenix ? 'scarab-' + (model === 'phoenix-coral' ? 'coral' : 'aqua') : model) + '.webp', document.baseURI).href });
                    const surface = Texture.from(key).source;
                    if(surface.width!==1392||surface.height!==928)throw Error('Atlas V8 orbit geometry');
                    modelPreviewReady.add('atlas8:' + model);
                } catch {
                    try { await Assets.unload(key); } catch { /* unavailable primary */ }
                    // The last approved preview remains the independent fallback for each model.
                    ${oldRigid}
                }`,'rigid model V8 priority');
const oldBomb="await Assets.load({ alias: key, src: new URL('adventure-crafted/bonuses/bomb-preview-1.webp', document.baseURI).href });";
a=once(a,oldBomb,`try {
                await Assets.load({ alias: key, src: new URL('adventure-crafted/bonuses/atlas8-orbit-bomb.webp', document.baseURI).href });
                const surface = Texture.from(key).source;
                if(surface.width!==1584||surface.height!==1056)throw Error('Atlas V8 bomb geometry');
                modelPreviewReady.add('atlas8:bomb');
            } catch {
                try { await Assets.unload(key); } catch { /* unavailable primary */ }
                ${oldBomb}
            }`,'bomb V8 priority');
a=once(a,"src: new URL(modelPreviewReady.has('sphere')\n                    ? 'adventure-crafted/bonuses/sphere-preview-1-' + part + '.png'",
"src: new URL(modelPreviewReady.has('atlas8:sphere')\n                    ? 'adventure-crafted/bonuses/atlas8-sphere-' + part + '.png'\n                    : modelPreviewReady.has('sphere')\n                    ? 'adventure-crafted/bonuses/sphere-preview-1-' + part + '.png'",'sphere layer selection');
a=once(a,"    const a = Math.PI * 2 * bombOrbitIndex(turns) / BOMB_ORBIT_STEPS;",
`    if (modelPreviewReady.has('atlas8:' + model)) {
        // Measured from the actual terminal-cap centres in Atlas V8. The 48 native
        // angles are registered in the existing 96-slot clock.
        const a = Math.PI * 2 * (Math.round(bombOrbitIndex(turns) / 2) % 48) / 48;
        const c = Math.cos(a), s = Math.sin(a);
        return model === 'bomb'
            ? { x: 0.2316563576 * c + 0.0377622843 * s, y: -0.3447812945 + 0.0078512132 * c - 0.0481640100 * s }
            : { x: 0.2031268477 * c + 0.0296286345 * s, y: -0.3417353481 + 0.0061601400 * c - 0.0422324240 * s };
    }
    const a = Math.PI * 2 * bombOrbitIndex(turns) / BOMB_ORBIT_STEPS;`,'measured V8 fuse projection');
stage(art,a);
const flight='src/ui/ScarabV7Art.ts';let f=read(flight);
const oldFlight="await Assets.load({alias,src:new URL('adventure-crafted/bonuses/scarab-v12-flight-'+color+'.webp',document.baseURI).href});";
f=once(f,"const alias='ac-scarab-v12-flight-'+color;","let alias='ac-atlas8-flight-'+color;",'scarab primary alias');
f=once(f,oldFlight,`try {
            await Assets.load({alias,src:new URL('adventure-crafted/bonuses/atlas8-flight-'+color+'.webp',document.baseURI).href});
            const first=Texture.from(alias).source;
            if(first.width!==1776||first.height!==1276)throw Error('Atlas V8 flight geometry');
        } catch {
            try{await Assets.unload(alias)}catch{/* optional primary */}
            alias='ac-scarab-v12-flight-'+color;
            ${oldFlight}
        }`,'scarab primary flight with V12 fallback');
stage(flight,f);
// Historical regressions now deliberately simulate an unavailable V8 asset.
// Retain their exact byte, frame and isolated fallback assertions.
const oldTest='scripts/models-preview-1-regression.cjs';
let t=read(oldTest);
t=once(t,"if(fail(args))throw Error('mock failure');","if(args.src.includes('/atlas8-')||fail(args))throw Error('mock failure');",'historical preview fallback fixture');
stage(oldTest,t);
const v80='scripts/phoenix-v80-regression.mjs';
let v=read(v80);
v=once(v,"const file=new URL(args.src).pathname.split('/').pop();","const file=new URL(args.src).pathname.split('/').pop();\n  if(file.startsWith('atlas8-'))throw Error('simulate historical preview');",'historical V80 fallback fixture');
stage(v80,v);
stage('scripts/bonus-atlas-v8-regression.cjs',fs.readFileSync(path.join(dir,'regression.cjs')));
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/bonus-atlas-v8-regression.cjs'],['test:build-output','node scripts/bonus-atlas-v8-regression.cjs --dist']]){
 assert.equal(typeof pkg.scripts[key],'string');
 if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]+=' && '+cmd;
}
stage('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [file,data] of pending){const dest=path.join(root,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
console.log('[Bonus Atlas V8] Replaced seven live bonus orbits, scarab flight and sphere parts; original fallback, normal chips and game clocks retained.');
