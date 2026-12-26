// Crate Destruction 2.0 — visual-only effects after all obstacle and production overlays.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.CRATE_DESTRUCTION_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_CRATE_DESTRUCTION_V2';
function once(source,old,next,label){
    assert.equal(source.split(old).length,2,'Crate Destruction source mismatch: '+label);
    return source.replace(old,()=>next);
}
function read(p){return fs.readFileSync(path.join(root,p),'utf8');}
const changes=new Map();
function edit(p,fn){
    const s=read(p);
    if(s.includes(marker))return;
    changes.set(p,marker+'\n'+fn(s));
}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
    s=once(s,"import { Assets, Rectangle, Texture } from 'pixi.js';","import { Assets, Rectangle, Texture } from 'pixi.js';\nimport { loadCrateDestructionArt } from './CrateDestructionV2';",'preload import');
    return once(s,"    if (mode && ['chameleon','magicvortex','mixed12'].includes(mode)) {","    if (mode === 'crate' || mode === 'mixed') {\n        return Promise.all([loading, loadCrateDestructionArt()]).then(() => undefined);\n    }\n    if (mode && ['chameleon','magicvortex','mixed12'].includes(mode)) {",'preload crate and mixed campaign modes');
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
    s=once(s,"import { reducedEffects } from './PremiumEffects';","import { reducedEffects } from './PremiumEffects';\nimport { CrateDestructionV2 } from './CrateDestructionV2';\nimport { CRATE_IMPACT_MS, crateImpactPose } from './CrateDestructionMotion';",'imports');
    s=once(s,'duration: number; discTurn?: number };','duration: number; discTurn?: number; crateImpact?: boolean };','motion discriminant');
    s=once(s,'private readonly particles: Particle[] = [];','private readonly particles: Particle[] = [];\n    private readonly crateFx = new CrateDestructionV2(this);','FX controller');
    s=once(s,'    private clearArt() {','    private clearArt() {\n        this.crateFx.clear();','reset/refresh cleanup');
    s=once(s,'        if (reducedEffects() || this.particles.length >= 72) return;','        if (reducedEffects()) return;\n        if (change.kind === \'crate\' && change.action === \'damage\') {\n            const p = this.board.getViewPositionByGridPosition(change.cell);\n            const tile = this.board.tileSize;\n            this.crateFx.burst(p.x, p.y - tile * 0.035, tile, change.before, change.after, change.cell.row, change.cell.column);\n            return;\n        }\n        if (this.particles.length >= 72) return;','route only genuine crate damage to fragments');
    s=once(s,"            const animate = !reducedEffects();\n            if (change.action === 'reject') {","            const animate = !reducedEffects();\n            const crateHit = change.kind === 'crate' && change.action === 'damage';\n            if (change.action === 'reject') {",'identify crate hits');
    s=once(s,"this.retire(old, animate && change.kind !== 'rotatingDisc');","this.retire(old, animate && !crateHit && change.kind !== 'rotatingDisc');",'no ghost duplicate intact crate');
    s=once(s,"                    mark.art.alpha = change.action === 'spread' ? 0.15 : 0.6;\n                    mark.art.scale.set(change.action === 'spread' ? 0.72 : 0.94);","                    mark.art.alpha = crateHit ? 1 : change.action === 'spread' ? 0.15 : 0.6;\n                    mark.art.scale.set(crateHit ? 1 : change.action === 'spread' ? 0.72 : 0.94);",'retain opaque fresh stage');
    s=once(s,"                        duration: change.action === 'spread' ? 220 : discTurn !== undefined ? 240 : 180,\n                        discTurn,","                        duration: crateHit ? CRATE_IMPACT_MS : change.action === 'spread' ? 220 : discTurn !== undefined ? 240 : 180,\n                        discTurn,\n                        crateImpact: crateHit,",'stage impact motion');
    s=once(s,'        const delta = Math.min(50, Math.max(0, dt));\n        if (this.hasHazards) {','        const delta = Math.min(50, Math.max(0, dt));\n        if (reducedEffects()) this.crateFx.clear();\n        else this.crateFx.tick(delta);\n        if (this.hasHazards) {','bounded particle tick');
    s=once(s,'            if (m.discTurn !== undefined) {','            if (m.crateImpact) {\n                const pose = crateImpactPose(reducedEffects() ? CRATE_IMPACT_MS : m.elapsed);\n                m.mark.art.alpha = 1;\n                m.mark.art.scale.set(pose.x, pose.y);\n                m.mark.art.rotation = pose.rotation;\n            } else if (m.discTurn !== undefined) {','impact pose distinct from generic dissolve');
    return once(s,'                    m.mark.art.alpha = 1;\n                    m.mark.art.scale.set(1);','                    m.mark.art.alpha = 1;\n                    m.mark.art.scale.set(1);\n                    if (m.crateImpact) m.mark.art.rotation = 0;','exact final transform');
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
    s=once(s,"const atlas=fs.readFileSync('public/adventure-crafted/obstacles2510/atlas.webp');",`const crateFragments=fs.readFileSync('public/adventure-crafted/obstacles2509/crate-fragments.webp');
eq(crateFragments.subarray(0,4).toString(),'RIFF');eq(crateFragments.subarray(8,12).toString(),'WEBP');ok(crateFragments.length>1000&&crateFragments.length<40000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2509/crate-fragments.webp').equals(crateFragments),true);
const atlas=fs.readFileSync('public/adventure-crafted/obstacles2510/atlas.webp');`,'packaged fragments');
    s=once(s,"eq(loads,24);eq(v2ArtStages2520.length,24);","eq(loads,24);eq(v2ArtStages2520.length,24);\n await loadV2ObstacleArt('crate');await loadV2ObstacleArt('mixed');eq(loads,25,'crate atlas loads once and only for applicable modes');",'preload audit');
    return once(s," layer.reset('mixed2');layer.refresh();const before=layer.children.length;",` // Crate Destruction 2.0: exercise the actual match adapter and renderer.
 const crateChips=new Map(),crateBoard={...board,getPieceByPosition:q=>{const k=q.row+':'+q.column;if(!crateChips.has(k))crateChips.set(k,{visible:true,locked:false,isLocked(){return this.locked;},lock(){this.locked=true;},unlock(){this.locked=false;}});return crateChips.get(k);}};
 const crateLayer=new ObstaclePreviewLayer2509(crateBoard);let crateGoals=0;crateLayer.onGoal=()=>crateGoals++;
 crateLayer.reset('crate');crateLayer.refresh();const crateCell=p(5,5),crateKey='5:5:crate',crateStart=crateGoals;
 const oldCrate=crateLayer.marks.get(crateKey).art,batchCrate=new Set();
 crateLayer.adapter.hit(crateCell,true,batchCrate);
 eq(crateLayer.adapter.field.snapshot().find(o=>o.row===5&&o.column===5&&o.kind==='crate').value,2);
 eq(oldCrate.destroyed,true);ok(crateLayer.motions.some(m=>m.crateImpact));eq(crateLayer.crateFx.activeCount,7);
 eq(crateLayer.marks.get(crateKey).art.alpha,1);eq(crateLayer.particles.length,0);
 crateLayer.adapter.hit(crateCell,true,batchCrate);eq(crateLayer.crateFx.activeCount,7);
 crateLayer.tick(40);ok(Math.abs(crateLayer.marks.get(crateKey).art.rotation)>0);
 for(let i=0;i<14;i++)crateLayer.tick(40);
 eq(crateLayer.crateFx.activeCount,0);eq(crateLayer.marks.get(crateKey).art.rotation,0);eq(crateGoals,crateStart);
 crateLayer.adapter.hit(crateCell,true,new Set());eq(crateLayer.crateFx.activeCount,8);
 crateLayer.adapter.hit(crateCell,true,new Set());eq(crateLayer.crateFx.activeCount,22);
 eq(crateLayer.marks.has(crateKey),false);eq(crateBoard.getPieceByPosition(crateCell).visible,true);eq(crateGoals,crateStart+1);
 crateLayer.adapter.hit(crateCell,true,new Set());eq(crateGoals,crateStart+1);
 crateLayer.reset();eq(crateLayer.crateFx.activeCount,0);eq(crateLayer.children.length,0);
 reduced=true;crateLayer.reset('crate');crateLayer.refresh();crateLayer.adapter.hit(crateCell,true,new Set());
 eq(crateLayer.crateFx.activeCount,0);eq(crateLayer.marks.get(crateKey).art.alpha,1);eq(crateLayer.motions.length,0);
 reduced=false;crateLayer.reset();eq(crateLayer.children.length,0);
 const fxHost=new Container(),{CrateDestructionV2}=require('../src/ui/CrateDestructionV2.ts'),stressFx=new CrateDestructionV2(fxHost);
 for(let i=0;i<40;i++)stressFx.burst(i,0,50,1,0,i,2);
 eq(stressFx.activeCount,56);eq(fxHost.children.length,56);ok(fxHost.children.some(x=>x instanceof Sprite));
 for(let i=0;i<13;i++)stressFx.tick(50);
 eq(stressFx.activeCount,0);eq(fxHost.children.length,0);
 stressFx.burst(0,0,50,1,0,1,1);stressFx.clear();stressFx.clear();eq(fxHost.children.length,0);
 layer.reset('mixed2');layer.refresh();const before=layer.children.length;`,'actual crate hit, duplicate protection, HP transition, cleanup and reduced motion');
});
const atlas=fs.readFileSync(path.join(here,'crate-fragments.webp'));
assert.equal(createHash('sha256').update(atlas).digest('hex'),'a7cdd86a7b6cc1029ccc030ba371a3f2e675d2e1bb5af4b64eddd7cff08b2f27','fragment atlas checksum');
assert.equal(atlas.readUIntLE(24,3)+1,384);assert.equal(atlas.readUIntLE(27,3)+1,256);assert(atlas[20]&0x10);
const pkg=read('package.json'),prefix='node scripts/crate-destruction-v2-regression.cjs && ';
if(!JSON.parse(pkg).scripts.prebuild.includes(prefix)){
    const next=pkg.replace(/("prebuild"\s*:\s*")/,(_m,a)=>a+prefix);
    assert(next!==pkg&&JSON.parse(next).scripts.prebuild.startsWith(prefix),'prebuild regression hook');
    changes.set('package.json',next);
}
for(const [p,s] of changes)fs.writeFileSync(path.join(root,p),s);
for(const name of ['CrateDestructionMotion.ts','CrateDestructionV2.ts'])fs.copyFileSync(path.join(here,name),path.join(root,'src/ui',name));
fs.copyFileSync(path.join(here,'crate-destruction-v2-regression.cjs'),path.join(root,'scripts/crate-destruction-v2-regression.cjs'));
fs.writeFileSync(path.join(root,'public/adventure-crafted/obstacles2509/crate-fragments.webp'),atlas);
console.log('Crate Destruction 2.0 installed: real Blender fragments, 3 impact intensities, bounded lifecycle, existing gameplay unchanged.');
