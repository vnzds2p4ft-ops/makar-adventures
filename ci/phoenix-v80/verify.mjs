import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(here,'phoenix-v80-manifest.json'), 'utf8'));
const hash = b => createHash('sha256').update(b).digest('hex');
function checkAtlas(dir, record) {
    const b = fs.readFileSync(path.join(root, dir,'adventure-crafted/bonuses',record.file));
    assert.equal(b.length,record.bytes);
    assert.equal(hash(b),record.sha256);
    assert.ok(b.length < 650000);
    assert.equal(b.toString('ascii',0,4),'RIFF');
    assert.equal(b.toString('ascii',8,12),'WEBP');
    assert.equal(b.toString('ascii',12,16),'VP8X');
    assert.ok(b[20] & 0x10,'alpha flag');
    assert.equal(1+b.readUIntLE(24,3),1392);
    assert.equal(1+b.readUIntLE(27,3),928);
    assert.equal(record.frames,96);
}
for(const record of Object.values(manifest)) {
    checkAtlas('public',record);
    if(process.argv.includes('--dist')) checkAtlas('dist',record);
}
// Run the actual source registration body in a mocked Pixi cache. This
// verifies the selected URL, all frame rectangles and the isolated fallback.
const src = fs.readFileSync(path.join(root,'src/ui/BonusArt214.ts'),'utf8');
const start = src.indexOf('async function loadRigidModels()');
const end = src.indexOf('\nlet energyRegistered',start);
assert.ok(start>=0&&end>start);
const body = src.slice(start,end);
assert.ok(src.includes("'special-snitch-green': 'phoenix-coral'")&&src.includes("'special-snitch-gold': 'phoenix-aqua'"));
const models = {'special-row':'spear-horizontal','special-column':'spear-vertical','special-snitch-green':'phoenix-coral','special-snitch-gold':'phoenix-aqua','special-colour':'sphere','special-tnt':'tnt'};
for(const failed of [false,true]) {
    const requests=[], cache=new Map(), ready=new Set();
    const Assets={load:async args=>{
        requests.push(args);
        if(failed&&args.src.endsWith('rigid-phoenix-aqua-v80.webp')) throw Error('mock unavailable');
    }};
    const Cache={set:(key,value)=>cache.set(key,value)};
    class Texture{constructor(o){Object.assign(this,o)}static from(alias){return {source:alias}}}
    class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
    const run = new Function('Assets','Cache','Texture','Rectangle','rigidModels','rigidReady','rigidKey','BOMB_ORBIT_STEPS','document',body+';return loadRigidModels()');
    await run(Assets,Cache,Texture,Rectangle,models,ready,(n,i)=>n+':'+i,96,{baseURI:'https://test.invalid/'});
    assert.equal(ready.size,6);
    for(const [name,model] of Object.entries(models)){
        const expected=model.startsWith('phoenix-')?'rigid-'+model+'-v80.webp':'rigid-'+model+'-2501b.webp';
        assert.ok(requests.some(r=>r.src.endsWith(expected)),name+' source');
        for(let i=0;i<96;i++){
            const f=cache.get(name+':'+i);
            assert.deepEqual([f.frame.x,f.frame.y,f.frame.width,f.frame.height],[i%12*116+2,Math.floor(i/12)*116+2,112,112]);
            assert.equal(f.source,'ac-rigid-orbit-2501b-'+model+(failed&&model==='phoenix-aqua'?'-legacy':''));
        }
    }
    if(failed) assert.ok(requests.some(r=>r.src.endsWith('rigid-phoenix-aqua-2501b.webp')));
}
console.log('Phoenix V80 PASS: both atlases, 192 frame rectangles, model color registration, other bonus URLs and isolated previous-art fallback'+(process.argv.includes('--dist')?', published bytes':'')+'.');
