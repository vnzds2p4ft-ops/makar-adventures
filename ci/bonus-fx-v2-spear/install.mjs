import fs from 'node:fs';
const root='ci/bonus-fx-v2-spear',base='puzzling-potions/src',marker='// MAKAR_BONUS_FX_V2_SPEAR';
fs.copyFileSync(root+'/SpearFxV2.ts',base+'/match3/SpearFxV2.ts');
function edit(file,edits) {
    const p=base+'/'+file;let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))return;
    for(const [from,to,count=1] of edits) {
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Bonus FX V2 spear patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
edit('match3/MatteSpearVfx.ts',[
    [/import \{ atmosphereAlpha, atmosphereLoad, atmosphereTints \} from ['"]\.\.\/ui\/EffectHarmony248['"];/,
        "import { spearPresentation, spearWakeHalfWidth, spearContactPose, spearVisualLimits } from './SpearFxV2';"],
    [/async function splitFlash\(board: Match3Board, origin: Match3Position, vertical: boolean, epoch: number, tile: number\)/,
        'async function splitFlash(board: Match3Board, origin: Match3Position, vertical: boolean, epoch: number, tile: number, combo = false)'],
    [/await timeline\(board, epoch, 160, \(t\) => \{\s*pulse\.width = pulse\.height = tile \* \(0\.38 \+ 1\.05 \* t\);\s*pulse\.alpha = 0\.74 \* \(1 - t\) \*\* 1\.6;/,
        'await timeline(board, epoch, spearPresentation(combo, reducedEffects()).splitLife, (t) => {\n            pulse.width = tile * (0.34 + 0.74 * t);\n            pulse.height = tile * (0.32 + 0.45 * t);\n            pulse.alpha = (reducedEffects() ? 0.32 : 0.75) * (1 - t) ** 1.8;'],
    [/async function impact\(board: Match3Board, at: Match3Position, epoch: number, tile: number\) \{[\s\S]*?\n\}\n\/\*\* Cold flash/,
        `async function impact(board: Match3Board, at: Match3Position, epoch: number, tile: number, vertical: boolean, sign: number, combo: boolean) {
    if (visibleSpearImpacts >= 14) return;
    visibleSpearImpacts++;
    const c = layer(), a = point(board, at), reduced = reducedEffects();
    c.position.set(a.x, a.y);
    c.rotation = (vertical ? Math.PI / 2 : 0) + (sign < 0 ? Math.PI : 0);
    const burst = energySprite('fire', 0xffe4ae);
    const sparks = !reduced && visibleSpearImpacts < 11 ? energySprite('spark', 0xfff0bd) : undefined;
    c.addChild(burst);
    if (sparks) c.addChild(sparks);
    try {
        await timeline(board, epoch, reduced ? 84 : combo ? 126 : 148, (t) => {
            const fire = reduced ? undefined : energyFrame?.('fire', t);
            if (fire) burst.texture = fire;
            const pose = spearContactPose(t, combo, reduced, visibleSpearImpacts);
            burst.width = tile * pose.fireWidth;
            burst.height = tile * pose.fireHeight;
            burst.alpha = pose.fireAlpha;
            if (sparks) {
                sparks.width = tile * pose.sparkWidth;
                sparks.height = tile * pose.sparkHeight;
                sparks.alpha = pose.sparkAlpha;
                sparks.position.set(tile * pose.sparkX, 0);
            }
        });
    } finally {
        visibleSpearImpacts--;
        dispose(c);
    }
}
/** Cold flash`],
    [/alreadyCharged = false,\s*\) \{/,
        'alreadyCharged = false,\n    sharedImpactClaims?: ReadonlySet<string>,\n) {'],
    [/const \{ ramp, tailLife \} = profile;/,
        'const { ramp } = profile;\n    const fx = spearPresentation(combo, reducedEffects());\n    const { tailLife } = fx;'],
    [/splitFlash\(board, origin, vertical, epoch, tile\)/,
        'splitFlash(board, origin, vertical, epoch, tile, combo)'],
    [/const limit = Math\.max\(offset, sign \* \(edge - initial\) \+ tile \* 0\.65\);/,
        'const screenLimit = Math.max(offset, sign * (edge - initial) + tile * 0.65);'],
    [/const boardEdge = Math\.min\(limit, Math\.max\(tile \* 0\.5, \.\.\.targets\.map\(\(?x\)? => x\.d \+ tile \* 0\.5\)\)\);/,
        'const {boardEdge, limit, logicalLimit} = spearVisualLimits(screenLimit, offset, tile, targets.map(x=>x.d), fx.exitBeyondBoard);'],
    [/limit,\s*targets,\s*boardEdge,/,'limit, logicalLimit,\n            targets,\n            boardEdge,'],
    [/fronts\.map\(\(?v\)? => v\.limit - offset\)/,'fronts.map(v => v.logicalLimit - offset)'],
    [/const trailScale = profile\.showcase[\s\S]*?const trailAlpha = profile\.showcase[^;]+;/,
        'const {trailScale, trailColour, trailAlpha} = fx;'],
    [/const steps = reducedEffects\(\) \? 3 : combo \? 6 : 12;/,'const steps = fx.steps;'],
    [/const shape = \(x: number, a: number\) =>[\s\S]*?Math\.sin\(\(x \/ tile\) \* 6 \+ elapsed \/ 48\)\);/,
        'const shape = (x: number, a: number) => spearWakeHalfWidth(tile, x, a, elapsed, fx);'],
    [/for \(let n = 0; n < 4; n\+\+\)/,'for (let n = 0; n < fx.layers; n++)'],
    [/const wave = tile \* 0\.018 /,'const wave = tile * 0.009 '],
    [/const last = Math\.floor\(elapsed \/ 24\),\s*first = Math\.max\(0, Math\.ceil\(\(elapsed - tailLife\) \/ 24\)\);/,
        'if (!fx.emberCount) continue;\n            const last = Math.floor(elapsed / fx.emberInterval),\n                first = Math.max(0, Math.ceil((elapsed - tailLife) / fx.emberInterval));'],
    [/const emitted = n \* 24,/,'const emitted = n * fx.emberInterval,'],
    [/for \(let p = 0; p < 2; p\+\+\)/,'for (let p = 0; p < fx.emberCount; p++)'],
    [/\(0\.35 \+ 0\.36 \* seed\) \* age/,'(0.15 + 0.19 * seed) * age'],
    [/const size = tile \* \(0\.012 \+ 0\.018 \* seed\)/,'const size = tile * (0.013 + 0.014 * seed)'],
    [/flame\(v\.coreFlame, tile \* 0\.68, elapsed \/ 100 \+ 0\.24\);\s*if \(profile\.showcase\) \{[\s\S]*?v\.coreFlame\.height \*= 0\.7;/,
        'flame(v.coreFlame, tile * 0.68, elapsed / 100 + 0.24);\n                        v.g.width *= fx.jetLength; v.g.height *= fx.jetWidth;\n                        v.coreFlame.width *= fx.coreLength; v.coreFlame.height *= fx.coreWidth;\n                        if (profile.showcase) {'],
    [/v\.halo\.alpha = reducedEffects\(\) \? 0\.21 : 0\.44 \+ 0\.13 \* lift;/,'v.halo.alpha = fx.haloAlpha + (reducedEffects() ? 0 : 0.08 * lift);'],
    [/v\.coreFlame\.alpha = reducedEffects\(\) \? 0\.25 : 0\.86;\s*v\.g\.alpha = reducedEffects\(\) \? 0\.38 : 0\.95;/,
        'v.coreFlame.alpha = fx.coreAlpha;\n                        v.g.alpha = fx.jetAlpha;'],
    [/if \(!v\.edgeShown && travel >= v\.boardEdge\)/,'if (!v.edgeShown && v.boardEdge <= v.limit && travel >= v.boardEdge)'],
    [/timeline\(board, epoch, 150, \(t\) => \{/,'timeline(board, epoch, fx.edgeLife, (t) => {'],
    [/ring\.height = tile \* \(0\.4 \+ 0\.52 \* t\);/,'ring.height = tile * (0.34 + 0.40 * t);'],
    [/ring\.alpha = 0\.48 \* \(1 - t\) \*\* 2;/,'ring.alpha = (reducedEffects() ? 0.19 : 0.42) * (1 - t) ** 2;'],
    [/while \(v\.next < v\.targets\.length && d >= Math\.max\(0, v\.targets\[v\.next\]\.d - tile \* 0\.34\)\)/,
        'while (v.next < v.targets.length && travel >= Math.max(0, v.targets[v.next].d - tile * 0.34))'],
    [/const p = v\.targets\[v\.next\+\+\]\.p,/,'if (board.getAnimationEpoch() !== epoch) break;\n                        $&'],
    [/if \(board\.getPieceByPosition\(p\)\) void safe\(impact\(board, p, epoch, tile\)\);/,
        `// A crossing lane may share a target already claimed by the same
                        // combo. Frozen/covered effects have their own material cue.
                        if (!sharedImpactClaims?.has(key) && board.getPieceByPosition(p) &&
                            (board.getTypeByPosition?.(p) ?? 1) > 0 && !board.isProtectedBonus?.(p) && !board.isFrozen?.(p))
                            void safe(impact(board, p, epoch, tile, vertical, v.sign, combo));`],
]);
edit('ui/GameEffects.ts',[
    [/if \(mixedBomb\) return;/,`$&
            if (name === 'special-combo-rocket-rocket') {
                // The four physical heads and their two split impulses own
                // the cross. Avoid a redundant generic centre burst/shake.
                if (!enhancedFeedbackAvailable())
                    throttle('makar-special-vfx', 95, () => sfx.play('common/sfx-special.wav', { volume: 0.55 }));
                return;
            }`],
]);
edit('match3/Match3Board.ts',[
    [/runSpearWave\(this, lane\.at, lane\.targets, epoch, hit, lane\.vertical, true\)/,
        'runSpearWave(this, lane.at, lane.targets, epoch, hit, lane.vertical, true, false, seen)'],
]);
// The historical AST-extracted harness needs the production presentation
// functions in its lexical bindings, just as the runtime module imports them.
const old='puzzling-potions/scripts/ac2104-vertical-spear-regression.cjs';
let test=fs.readFileSync(old,'utf8');
if(!test.includes('SpearFxV2.ts')) {
    const anchor=" const run=get(file,'runSpearWave',{";
    if(!test.includes(anchor))throw Error('Spear V2 vertical regression anchor missing');
    test=test.replace(anchor," const fxSource=fs.readFileSync('src/match3/SpearFxV2.ts','utf8');\n const fxModule={exports:{}};new Function('exports',transpile(fxSource))(fxModule.exports);\n"+anchor+"\n  ...fxModule.exports,");
    fs.writeFileSync(old,test);
}
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/bonus-fx-v2-spear-regression.cjs');
const packagePath='puzzling-potions/package.json', pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const regression='node scripts/bonus-fx-v2-spear-regression.cjs';
if(!pkg.scripts.prebuild.includes(regression)){
    pkg.scripts.prebuild=regression+' && '+pkg.scripts.prebuild;
    pkg.scripts['test:bonus-fx-v2-spear']=regression;
    fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Bonus FX 2.0 / spear: local narrow wake, contact detail, board-edge fade, crossing visual claims and unchanged damage clock.');
