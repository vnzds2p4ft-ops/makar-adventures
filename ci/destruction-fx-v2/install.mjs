import fs from 'node:fs';
const root='ci/destruction-fx-v2', base='puzzling-potions/src/ui', marker='// MAKAR_DESTRUCTION_FX_V2';
fs.copyFileSync(root+'/DestructionFxV2.ts',base+'/DestructionFxV2.ts');
const p=base+'/GameEffects.ts';
let s=fs.readFileSync(p,'utf8');
function edit(from,to,count=1) {
    const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
    if(hits.length!==count)throw Error('Destruction FX 2.0 patch mismatch '+from+' ('+hits.length+')');
    s=s.replace(re,to);
}
if(!s.includes(marker)){
    edit(/import \{ chipCutIndex \} from ['"]\.\/RigidChipMotion['"];/,
        "$&\nimport { destructionPlan, destructionSeed, localCutPose, supportsDestructionV2, destructionCascadeAccent, type DestructionMode, type LocalCut } from './DestructionFxV2';");
    edit(/import \{ feelCascade \} from ['"]\.\/GameFeel['"];\s*/,'');
    edit(/rigidName\?: string;\s*\}\[\] = \[\];/,
        'rigidName?: string;\n        local?: {cut:LocalCut; scaleX:number; scaleY:number; epoch:number};\n    }[] = [];');
    edit(/private visualGeneration = 0;/,'$&\n    private destructionSerial = 0;');
    edit(/private breakTile\(name: string, point: XY, tile: number, compression = 1\) \{/,
        `/** Current campaign uses compact, board-local destruction. Legacy
     * non-campaign material effects retain the original fragment fallback. */
    private breakTile(name: string, point: XY, tile: number, compression = 1, mode?: DestructionMode, combo = 1) {
        if (mode && supportsDestructionV2(name)) {
            this.breakTileLocal(name, point, tile, compression, mode, combo);
            return;
        }`);
    edit(/private tickSprites\(dt: number, sceneLoad = 0\) \{/,
        `/** Purely visual, no await or interaction with tile ownership. */
    private breakTileLocal(name: string, point: XY, tile: number, compression: number, mode: DestructionMode, combo: number) {
        const epoch = this.game.match3.board.getAnimationEpoch();
        const seed = destructionSeed(point.x, point.y, epoch, ++this.destructionSerial);
        const plan = destructionPlan(name, mode, combo, this.fragments.length,
            this.softParticles.length + this.pulses.length * 0.5, reducedEffects(), seed);
        const size = tile * pieceArtScale(name);
        this.soft(point, plan.light, tile * plan.flashSize, plan.flashLife, plan.flashOpacity, false, 0, 0, 0, energyKey('glow'));
        if (plan.ring && this.pulses.length < 32)
            this.pulse(point, plan.colour, tile * plan.ringRadius, plan.ringStrength, plan.ringLife);
        for (let i=0; i<plan.glints; i++) {
            const sign=i===0?-1:1;
            this.soft({x:point.x+tile*sign*0.15,y:point.y-tile*0.12}, i===0?plan.light:plan.colour,
                tile*0.20, 124+i*16, 0.75, false, 0, tile*sign*0.82, -tile*0.48, energyKey('spark'));
        }
        for (const cut of plan.cuts) {
            const rigid = this.rigidFragmentTexture(name, cut.index, 0);
            const sprite = this.takeSprite(rigid ?? Texture.from(\`\${name}-fragment-\${cut.index}\`));
            const anchor = (rigid ? this.rigidFragmentOrigin(name, cut.index) : undefined) ?? tileFragmentAnchor(cut.index);
            const origin = {x:point.x+(anchor.x-0.5)*size*compression,y:point.y+(anchor.y-0.5)*size*compression};
            sprite.blendMode = 'normal';
            sprite.position.set(origin.x, origin.y);
            sprite.width = sprite.height = size * cut.size;
            this.fragmentLayer.addChild(sprite);
            this.fragments.push({sprite, point: origin, tile:size, index:cut.index, age:0,
                distance:0, life:cut.life, spread:1, spin:Math.abs(cut.spin)/5.7, seed:cut.seed,
                rigidName:rigid?name:undefined, local:{cut, scaleX:sprite.scale.x, scaleY:sprite.scale.y, epoch}});
        }
    }
    private tickLocalCut(f: (typeof this.fragments)[number]) {
        const local = f.local!;
        const pose = localCutPose(local.cut, f.age, f.tile);
        f.sprite.position.set(f.point.x + pose.x, f.point.y + pose.y);
        f.sprite.rotation = pose.rotation;
        f.sprite.alpha = pose.alpha;
        f.sprite.scale.set(local.scaleX*pose.scale, local.scaleY*pose.scale);
        this.rotateRigidFragment(f);
    }
    private tickSprites(dt: number, sceneLoad = 0, epoch?: number) {`);
    edit(/if \(f\.age >= f\.life\) \{/,
        'if (f.age >= f.life || (f.local && epoch !== undefined && f.local.epoch !== epoch)) {');
    edit(/const pose = tileFragmentPose\(f\.index, f\.age, f\.tile, f\);/,
        'if (f.local) { this.tickLocalCut(f); return true; }\n            $&');
    edit(/this\.tickSprites\(dt, sceneLoad\);/,'this.tickSprites(dt, sceneLoad, epoch);');
    edit(/if \(data\.causedBySpecial\) \{\s*\/\/ Keep contact light subordinate[\s\S]*?this\.breakTile\(data\.piece\.name, boardPoint, tile, compression\);/,
        `const compression = data.causedBySpecial ? 1 : Math.max(0.4, Math.min(1, data.piece.scale.x));
            this.breakTile(data.piece.name, boardPoint, tile, compression, data.causedBySpecial?'impact':'match', data.combo);`);
    edit(/const profile = feelCascade\(data\.combo, reducedEffects\(\)\);\s*if \(profile\.active\) \{[\s\S]*?this\.shakeAge = 240;\s*\}\s*\}/,
        `const accent = destructionCascadeAccent(data.combo, reducedEffects(), this.pulses.length + this.softParticles.length);
        if (accent.active) {
            const board = this.game.match3.board;
            for (const cell of matchCentres(data.matches, accent.centres)) {
                const point = board.getViewPositionByGridPosition(cell);
                this.pulse(point, 0xffdf9b, board.tileSize*accent.radius, accent.opacity, accent.life);
            }
        }`);
    fs.writeFileSync(p,marker+'\n'+s);
}
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/destruction-fx-v2-regression.cjs');
const packagePath='puzzling-potions/package.json', pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const test='node scripts/destruction-fx-v2-regression.cjs';
if(!pkg.scripts.prebuild.includes(test)){
    pkg.scripts.prebuild=test+' && '+pkg.scripts.prebuild;
    pkg.scripts['test:destruction-fx-v2']=test;
    fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Destruction FX 2.0: compact 3D cuts, local impacts, adaptive budget and non-blocking lifecycle.');
