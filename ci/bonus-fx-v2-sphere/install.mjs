import fs from 'node:fs';
const root='ci/bonus-fx-v2-sphere',base='puzzling-potions/src',marker='// MAKAR_BONUS_FX_V2_SPHERE';
for(const name of ['SphereFxV2.ts','SphereAbsorptionVfx.ts','SphereComboVfx.ts'])fs.copyFileSync(root+'/'+name,base+'/ui/'+name);
function edit(file,edits){
    const p=base+'/'+file;let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))return;
    for(const [from,to,count=1] of edits){
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Sphere FX 2.0 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
edit('ui/GameEffects.ts',[
    [/this\.sphereCombo\.launch\(\s*source,\s*tile,\s*extent,\s*durationMs \?\? 360,\s*board\.getAnimationEpoch\(\),\s*reducedEffects\(\),?\s*\);/,
        "this.sphereCombo.launch(source,tile,extent,durationMs??360,board.getAnimationEpoch(),reducedEffects(),[...unique.entries()].filter(([key])=>{const [r,c]=key.split(':').map(Number);return board.grid?.[r]?.[c]!==-1;}).map(([,point])=>point));"],
    [/this\.shakePower = Math\.max\(this\.shakePower, 3\.8\);\s*this\.shakeAge = 220;/,
        'this.shakePower = Math.max(this.shakePower, 1.65);\n                this.shakeAge = Math.max(this.shakeAge, 130);'],
    [/\} else if \(name === 'special-colour-hit' \|\| name === 'special-colour-strike'\) \{[\s\S]*?\} else \{\s*const profile = impactProfile\(name\);/,
        fs.readFileSync(root+'/ray-bridge.txt','utf8').trimEnd()]
]);
edit('ui/BonusEnergyVfx.ts',[
    [/const style = this.hasArt \|\| scarab \? b.style : 'impact';/,
        "const style = this.hasArt || scarab || b.style === 'conversion' ? b.style : 'impact';"],
]);
// Legacy, non-live-scheduler paths now identify the confirmed coordinate too.
// No new awaits, hits or selection rules.
edit('match3/ColourVolley.ts',[
    [/sphereAbsorbed\?\(origin:\s*Match3Position,\s*epoch:\s*number\):\s*void;/,
        'sphereAbsorbed?(origin: Match3Position, epoch: number, absorbed?: {position: Match3Position; name: string}): void;\n    getPieceByPosition?(position: Match3Position): {name: string}|null|undefined;'],
    [/const hit\s*=\s*board\.popPieces\(\[target\.position\],\s*true,\s*undefined,\s*true\)\.then\(\(\)\s*=>\s*\{/,
        "const absorbedName=board.getPieceByPosition?.(target.position)?.name??'';\n                const hit = board.popPieces([target.position], true, undefined, true).then(() => {"],
    [/if\s*\(active\(\)\s*&&\s*board\.getTypeByPosition\(target\.position\)\s*!==\s*target\.type\)\s*board\.sphereAbsorbed\?\.\(origin,\s*epoch\);/,
        "if (active() && board.getTypeByPosition(target.position) !== target.type) board.sphereAbsorbed?.(origin, epoch, {position: target.position, name: absorbedName});"],
    [/await board\.popPieces\(\[target\],\s*true,\s*undefined,\s*true\);/, "const absorbedName=board.getPieceByPosition?.(target)?.name??'';\n                await board.popPieces([target], true, undefined, true);"],
    [/board\.sphereAbsorbed\?\.\(origin,\s*epoch\);/, "board.sphereAbsorbed?.(origin, epoch, {position:target,name:absorbedName});"],
]);
// AST extraction fixtures must supply the new pure helpers. Keep the old exact clocks,
// world registration and physical geometry checks. The narrower penumbra is intentional.
for(const [name,edits] of [
    ['ac2108-sphere-flow-regression.cjs',[
        ["...motion,...arcMotion,Graphics", "...motion,...arcMotion,...require('../src/ui/SphereFxV2.ts'),Graphics"],
        ['this.lines=[];return this','this.lines=[];this.ends=[];return this'],
        ['fill(){return this} stroke(){return this}','fill(){return this} stroke(){this.ends.push(this.lines.at(-1));return this}'],
        ['arc.g.lines[0][0]','arc.g.ends[0][0]'],
        ['arc.g.lines[0][0]','arc.g.ends[0][0]'],
    ]],
    ['ac2407-combo-wave-regression.cjs',[
        ['{...motion,Container:Display,Graphics,energySprite:','{...motion,...require(\'../src/ui/SphereFxV2.ts\'),Container:Display,Graphics,energySprite:'],
    ]],
    ['ac2409-vfx-stress-regression.cjs',[
        ["const {sphereComboWavePose}=require('../src/match3/SphereComboMotion.ts');","const {sphereComboFocusedPose}=require('../src/ui/SphereFxV2.ts');"],
        ['const pose=sphereComboWavePose(','const pose=sphereComboFocusedPose('],
        ['primary centre follows original clock','compact primary centre follows focused clock'],
    ]],
    ['ac2506-sphere-geometry-regression.cjs',[
        ['strokes[0].width>=tile*.55&&strokes[4].width>=tile*.07','strokes[0].width>=tile*.36&&strokes[0].width<=tile*.38&&strokes[4].width>=tile*.05'],
        ['thicker layered luminous body and hot centre','compact layered luminous body and hot centre'],
    ]],
]){
    const p='puzzling-potions/scripts/'+name;let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))continue;
    for(const [a,b] of edits){if(!s.includes(a))throw Error('Sphere fixture anchor: '+name+' '+a);s=s.replace(a,b);}
    fs.writeFileSync(p,marker+'\n'+s);
}
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/bonus-fx-v2-sphere-regression.cjs');
const packagePath='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const regression='node scripts/bonus-fx-v2-sphere-regression.cjs';
if(!pkg.scripts.prebuild.includes(regression)){pkg.scripts.prebuild=regression+' && '+pkg.scripts.prebuild;pkg.scripts['test:bonus-fx-v2-sphere']=regression;fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');}
console.log('Bonus FX 2.0 / sphere: confirmed return energy, focused progressive rays, local release and masked double-sphere front.');
