// Makar's Adventures — exact authored model preview assets; late visual overlay.
// No match rules, rewards, level data, collision times or damage footprints change.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const assets=path.join(root,'public/adventure-crafted/bonuses');
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const sphere=JSON.parse(fs.readFileSync(path.join(here,'sphere-geometry-model-preview.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const pending=new Map();
const stage=(p,b)=>pending.set(p,Buffer.isBuffer(b)?b:Buffer.from(b));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function edit(p,fn){stage(path.join(root,p),fn(read(p)))}
function once(s,old,next,label){if(s.includes(next))return s;if(s.split(old).length!==2)throw Error('Model preview anchor mismatch: '+label);return s.replace(old,()=>next)}
function pattern(s,re,next,label){const flags=re.flags.includes('g')?re.flags:re.flags+'g';if([...s.matchAll(new RegExp(re.source,flags))].length!==1)throw Error('Model preview pattern mismatch: '+label);return s.replace(re,()=>next)}
const keys=['bomb','tnt','sphere','spear-horizontal','spear-vertical','phoenix-coral','phoenix-aqua'];
if(manifest.release!=='models-preview-1'||Object.keys(manifest.models).length!==keys.length)throw Error('Invalid preview manifest');
for(const model of keys){
 const m=manifest.models[model],b=fs.readFileSync(path.join(here,m.file));
 if(m.frames!==96||m.frameSize!==(model==='bomb'?128:112)||m.stride!==m.frameSize+4||
 m.width!==m.stride*12||m.height!==m.stride*8||b.length!==m.bytes||b.length>=(model==='bomb'?700000:650000)||hash(b)!==m.sha256||b.toString('ascii',8,12)!=='WEBP')throw Error('Damaged model preview '+model);
 stage(path.join(assets,m.file),b);
}
if(sphere.canvas!==256||!(sphere.ringWidth>sphere.coreWidth)||Math.abs(sphere.maxScale-sphere.ringWidth/sphere.coreWidth)>1e-8)throw Error('Invalid sphere model registration');
for(const [file,sha] of Object.entries(sphere.assets)){
 const b=fs.readFileSync(path.join(here,file));
 if(hash(b)!==sha)throw Error('Invalid sphere layer '+file);
 stage(path.join(assets,file),b);
}
stage(path.join(assets,'models-preview-1.json'),JSON.stringify(manifest,null,2)+'\n');
stage(path.join(assets,'sphere-geometry-model-preview.json'),JSON.stringify(sphere,null,2)+'\n');
edit('src/ui/BonusArt214.ts',src=>{
 // Keep the existing cache keys, frame rectangles and all fallback models.
 src=once(src,'async function loadRigidModels() {',`const modelPreviewReady = new Set<string>();
/** Real cap-centre projection from the original 3D meshes. Only enabled
 * when the matching new atlas loaded; older art uses its original fuse. */
export function previewModelWick(name: string, turns: number) {
    const model = name === 'special-blast' ? 'bomb' : name === 'special-tnt' ? 'tnt' : '';
    if (!modelPreviewReady.has(model)) return;
    const a = Math.PI * 2 * bombOrbitIndex(turns) / BOMB_ORBIT_STEPS;
    const c = Math.cos(a), s = Math.sin(a);
    return model === 'bomb'
        ? { x: 0.2324108352 * c + 0.0361173815 * s, y: -0.3434556643 + 0.0075092259 * c - 0.0483209297 * s }
        : { x: 0.1941309255 * c + 0.0270880361 * s, y: -0.3400332517 + 0.0056319194 * c - 0.0403620890 * s };
}
async function loadRigidModels() {`,'model state');
 const originalStart='            // V80: preserve the exact 96-view layout and existing texture aliases.';
 const begin=src.indexOf(originalStart),end=src.indexOf('            const source = Texture.from(sourceKey).source;',begin);
 if(begin<0||end<0)throw Error('Model preview V80 registration not found');
 src=src.slice(0,begin)+`            const originalFile = 'rigid-' + model + '-2501b.webp';
            const isPhoenix = model === 'phoenix-coral' || model === 'phoenix-aqua';
            const modelFile = 'rigid-' + model + (model === 'spear-horizontal' || model === 'spear-vertical' ? '-preview-2.webp' : '-preview-1.webp');
            let sourceKey = key;
            try {
                await Assets.load({ alias: key, src: new URL('adventure-crafted/bonuses/' + modelFile, document.baseURI).href });
                modelPreviewReady.add(model);
            } catch {
                sourceKey = key + '-legacy';
                try {
                    await Assets.load({
                        alias: sourceKey,
                        src: new URL('adventure-crafted/bonuses/' + (isPhoenix ? 'rigid-' + model + '-v80.webp' : originalFile), document.baseURI).href,
                    });
                } catch (error) {
                    if (!isPhoenix) throw error;
                    sourceKey = key + '-original';
                    await Assets.load({ alias: sourceKey, src: new URL('adventure-crafted/bonuses/' + originalFile, document.baseURI).href });
                }
            }
`+src.slice(end);
 // Upgrade only the standalone bomb atlas, keeping its exact 128px frame contract.
 src=once(src,`        await Assets.load({
            alias: key,
            src: new URL('adventure-crafted/bonuses/bomb-orbit-2501.webp', document.baseURI).href,
        });
        const source = Texture.from(key).source;`,`        let sourceKey = key;
        try {
            await Assets.load({ alias: key, src: new URL('adventure-crafted/bonuses/bomb-preview-1.webp', document.baseURI).href });
            modelPreviewReady.add('bomb');
        } catch {
            sourceKey = key + '-legacy';
            await Assets.load({ alias: sourceKey, src: new URL('adventure-crafted/bonuses/bomb-orbit-2501.webp', document.baseURI).href });
        }
        const source = Texture.from(sourceKey).source;`,'bomb loader');
 // Sphere layers are model-specific, choose them only after the idle model.
 const layerStart=src.indexOf("    await Promise.all(\n        ['core', 'ring', 'ring-back', 'upper', 'lower'].map");
 if(layerStart<0)throw Error('Model preview sphere layer loader absent');
 const layerEnd=src.indexOf('    );',layerStart)+6;
 if(layerEnd<6)throw Error('Model preview sphere layer end absent');
 const layer=src.slice(layerStart,layerEnd);
 const nextLayer=once(layer,"src: new URL('adventure-crafted/bonuses/sphere-2506-' + part + '.png', document.baseURI).href,",`src: new URL(modelPreviewReady.has('sphere')
                    ? 'adventure-crafted/bonuses/sphere-preview-1-' + part + '.png'
                    : 'adventure-crafted/bonuses/sphere-2506-' + part + '.png', document.baseURI).href,`,'sphere layer names');
 src=src.slice(0,layerStart)+src.slice(layerEnd);
 src=once(src,'    await Promise.all([loadRigidModels(), loadRigidChips(), loadPhoenixHunter()]);','    await Promise.all([loadRigidModels(), loadRigidChips(), loadPhoenixHunter()]);\n'+nextLayer,'sphere model/layers order');
 return src;
});
edit('src/match3/Match3Piece.ts',src=>{
 // Add the model-specific wick helper to the existing visual import.
 src=once(src,'    bombOrbitAlias,','    bombOrbitAlias,\n    previewModelWick,','wick import');
 src=once(src,'        const tip = this.birthMotion?.bomb3d','        const tip = (typeof previewModelWick === \'function\' ? previewModelWick(this.name, reduced ? 0 : (this.birthMotion?.turns ?? 0)) : undefined) ?? (this.birthMotion?.bomb3d','idle fuse position');
 src=once(src,'              : p;\n        const x = w * tip.x,','              : p);\n        const x = w * tip.x,','idle fuse fallback');
 src=once(src,'            const pose = bombFusePose(t, tnt),',`            const modelTip = typeof previewModelWick === 'function' ? previewModelWick(tnt ? 'special-tnt' : 'special-blast', 0) : undefined;
            const legacyPose = bombFusePose(t, tnt), legacyFront = bombFusePose(0, tnt);
            const pose = modelTip ? { ...legacyPose, x: modelTip.x + legacyPose.x - legacyFront.x, y: modelTip.y + legacyPose.y - legacyFront.y } : legacyPose,`,'charge fuse');
 // A rigid texture already contains its approved color grade; never tint it
 // when setting the initial pose. Keep non-rigid fallback tints unchanged.
 src=once(src,'        if (rigidFront) this.image.texture = Texture.from(rigidFront);\n        this.rigidTntArt = opts.name',
 '        if (rigidFront) { this.image.texture = Texture.from(rigidFront); this.image.tint = 0xffffff; }\n        this.rigidTntArt = opts.name','initial exact art');
 src=once(src,'        this.image.tint = phoenixTint(name);','        this.image.tint = rigidFront ? 0xffffff : phoenixTint(name);','merged exact art');
 return src;
});
edit('src/ui/SphereAbsorptionMotion.ts',src=>pattern(src,/export const SPHERE_CORE_MAX_SCALE\s*=\s*202\s*\/\s*156;/,
 `export const SPHERE_CORE_MAX_SCALE = ${sphere.ringWidth} / ${sphere.coreWidth};`,'sphere diameter'));
 // Keep legacy checks, but expect the new measured visual geometry and allow
 // an explicitly requested failure to exercise both the new and legacy URLs.
edit('scripts/ac2501-bomb-model-regression.cjs',src=>{
 src=once(src,"(missing&&x.alias==='ac-bomb-orbit-2501')","(missing&&x.alias.startsWith('ac-bomb-orbit-2501'))",'bomb mock failure');
 src=once(src,"||x.alias===missingModel","||(missingModel&&x.alias.startsWith(missingModel))",'rigid mock failure');
 return src;
});
edit('scripts/ac2506-sphere-geometry-regression.cjs',src=>{
 src=once(src,"dir+'sphere-geometry-2506.json'","dir+'sphere-geometry-model-preview.json'",'sphere geometry fixture');
 src=once(src,'art.coreWidth===156&&art.ringWidth===202',`art.coreWidth===${sphere.coreWidth}&&art.ringWidth===${sphere.ringWidth}`,'expected physical geometry');
 return src;
});
edit('scripts/ac2407-combo-wave-regression.cjs',src=>once(src,
 'upper.height>ringSize*1.2&&upper.height===upper.width',
 'upper.height>ringSize&&Math.abs(upper.height-tile*motion.doubleSphereChargePose(.7).height)<1e-8&&upper.height===upper.width',
 'double sphere reaches exact model-derived diameter'));
edit('scripts/sphere-phoenix-motion-regression.cjs',src=>once(src,'core.height>base*1.25','core.height>base*(1+0.85*(SPHERE_CORE_MAX_SCALE-1))','relative diameter assertion'));
// Supersede the V80-only URL test with a seven-model test. Older atlas
// files stay intact and the rest of the build checks still run.
stage(path.join(root,'scripts/models-preview-1-regression.cjs'),fs.readFileSync(path.join(here,'verify.cjs')));
stage(path.join(root,'scripts/models-preview-1-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
edit('package.json',text=>{
 const pkg=JSON.parse(text);
 for(const key of ['prebuild','test:build-output']){
  const old='node scripts/phoenix-v80-regression.mjs'+(key==='test:build-output'?' --dist':'');
  const next='node scripts/models-preview-1-regression.cjs'+(key==='test:build-output'?' --dist':'');
  pkg.scripts[key]=once(pkg.scripts[key],old,next,key+' model test');
 }
 return JSON.stringify(pkg,null,2)+'\n';
});
for(const [p,b] of pending){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);if(hash(fs.readFileSync(p))!==hash(b))throw Error('Model preview write failed: '+p)}
console.log('MODELS-PREVIEW-1: seven registered 96-view atlases, V8/V6/V81 authentic models, aligned sphere layers and wick visuals; no gameplay rule changes.');
