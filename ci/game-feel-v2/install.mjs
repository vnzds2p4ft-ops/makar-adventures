import fs from 'node:fs';
import path from 'node:path';
const root='ci/game-feel-v2',base='puzzling-potions/src',marker='// MAKAR_GAME_FEEL_PHYSICS_V2';
function edit(file, patches) {
    const p=path.join(base,file);
    let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))return;
    for(const [from,to,count=1] of patches) {
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Game Feel V2 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
fs.copyFileSync(root+'/FallPhysicsV2.ts',base+'/match3/FallPhysicsV2.ts');
edit('match3/GameplayMotion.ts',[
    [/export const FALL_POWER\s*=\s*3\.6;/,'export const FALL_POWER = 2.25;'],
    [/\(reduced\s*\?\s*0\.125\s*:\s*0\.2\)/,'(reduced ? 0.078 : 0.128)'],
    [/Normal nine-row board travel follows the shared curve/,'Normal eleven-row board travel follows the shared curve'],
]);
edit('ui/GameFeel.ts',[
    [/LANDING_MS\s*=\s*115;/,'LANDING_MS = 105;'],
]);
edit('match3/Match3Piece.ts',[
    [/import\s*\{\s*PieceGesture,\s*fallDuration,\s*fallTravel,\s*swapDuration\s*\}\s*from\s*['"]\.\/GameplayMotion['"];/,"$&\nimport { fallEntryAlpha, type FallTrack } from './FallPhysicsV2';"],
    [/\/\*\* Fall to position animation \*\/\s*public async animateFall\(x:\s*number,\s*y:\s*number,\s*columnReady\?:\s*Promise<void>\)/,`/** The shared timeline uses the actual formation duration without
     * changing the approved four-turn bonus choreography. */
    public gravityFallDuration(distance: number): number {
        const reduced = reducedEffects();
        const normal = fallDuration(distance, this.shadowSize, reduced);
        const motion = this.birthMotion;
        if (!motion || reduced || Math.abs(distance) <= 0.5) return normal;
        return motion.bomb3d || motion.rigid3d
            ? bombFallDuration(normal, Math.max(motion.elapsed, BOMB_LIFT_MS))
            : Math.max(normal, FORMATION_DROP_MIN_SECONDS);
    }

    /** Fall to position animation */
    public async animateFall(x: number, y: number, columnReady?: Promise<void>, track?: FallTrack)`],
    [/const ready\s*=\s*columnReady\s*\?\?\s*\(formed\s*\?\s*this\.waitForFormation\(\)\s*:\s*undefined\);/,`const ready = columnReady ?? (formed ? this.waitForFormation() : undefined);
        const reveal = () => { if (track?.entryY !== undefined) this.alpha = fallEntryAlpha(this.y, track.entryY, this.shadowSize); };
        reveal();`],
    [/const duration\s*=\s*\(motion\?\.bomb3d \|\| motion\?\.rigid3d\)\s*&&\s*!reduced[\s\S]*?\s*:\s*normalDuration;/,`const duration = track?.duration ?? (
            (motion?.bomb3d || motion?.rigid3d) && !reduced
                ? bombFallDuration(normalDuration, motion.elapsed)
                : formed && !reduced
                  ? Math.max(normalDuration, FORMATION_DROP_MIN_SECONDS)
                  : normalDuration);`],
    [/if \(this\.feelMotion\?\.token === feelToken && this\.feelMotion\.kind === 'fall'\)\s*this\.feelMotion\.elapsed = progress \* this\.feelMotion\.duration;/,`reveal();
            if (this.feelMotion?.token === feelToken && this.feelMotion.kind === 'fall')
                this.feelMotion.elapsed = progress * this.feelMotion.duration;`],
    [/ease:\s*easeSoftLanding,\s*onUpdate:/,'ease: track?.ease ?? easeSoftLanding,\n            onUpdate:'],
    [/if \(falling && this\.birthActive\) this\.stopBirth\(\);/,"if (track?.entryY !== undefined) this.alpha = 1;\n        $&"],
]);
edit('match3/Match3Board.ts',[
    [/public parallelMatchFootprint\?: \(cells: readonly Match3Position\[\]\) => Match3Position\[\];/,'$&\n    public earlyCascadeFootprint?: (cells: readonly Match3Position[]) => Match3Position[];'],
]);
edit('ui/ObstacleLayer.ts',[
    [/public supportsParallelLocalActions\(\)\s*\{/,`/** Full legacy collateral, including linked locks, for early automatic cascades. */
    public cascadeImpactFootprint(cells: readonly {row:number;column:number}[]) {
        const hits = this.state.cells.filter(o => cells.some(p =>
            obstacleAcceptsHit(o.kind, Math.abs(o.row-p.row)+Math.abs(o.column-p.column), false)));
        const locks = hits.some(o => o.kind === 'key')
            ? this.state.cells.filter(o => o.kind === 'lock' || o.kind === 'colorLock') : [];
        return [...cells, ...hits, ...locks].map(p => ({row:p.row,column:p.column}));
    }
    public supportsParallelLocalActions() {`],
]);
edit('screens/GameScreen.ts',[
    [/this\.match3\.board\.parallelMatchFootprint\s*=\s*\(cells\) => this\.obstaclesV2\.adapter\.parallelMatchFootprint\(cells\);/,`$&
        this.match3.board.earlyCascadeFootprint = (cells) => [
            ...this.obstacles.cascadeImpactFootprint(cells),
            ...this.obstaclesV2.adapter.parallelMatchFootprint(cells),
        ];`],
]);
edit('match3/Match3Process.ts',[
    [/import \{ AsyncQueue \} from ['"]\.\.\/utils\/asyncUtils['"];/,"$&\nimport { FallBatch } from './FallPhysicsV2';\nimport { fallDuration } from './GameplayMotion';"],
    [/Promise\.all\(\[this\.applyGravity\(\),\s*this\.refillGrid\(\)\]\)/,'this.fallAndRefill()'],
    [/Promise\.all\(\[this\.applyGravity\(c\),\s*this\.refillGrid\(c\)\]\)/,'this.fallAndRefill(c)'],
    [/Promise\.all\(\[this\.applyGravity\(column\),\s*this\.refillGrid\(column\)\]\)/,'this.fallAndRefill(column)'],
    [/join\(\[this\.applyGravity\(column\),\s*this\.refillGrid\(column\)\]\)/,'join([this.fallAndRefill(column)])'],
    [/join\(\[this\.applyGravity\(c\),\s*this\.refillGrid\(c\)\]\)/,'join([this.fallAndRefill(c)])'],
    [/await Promise\.all\(\s*\[\.\.\.columns\]\.map\(async \(column\) => \{\s*await this\.refillIndependentColumns\(\[column\], window\.epoch\);\s*if \(!window\.closed && window\.epoch === board\.getAnimationEpoch\(\)\) releaseLiveColumns\(window, \[column\]\);\s*\}\),?\s*\);/,
      `// A valid group whose entire footprint has landed can resolve while
        // unrelated columns are still falling. Device-owned fields keep the
        // original exclusive cascade checkpoint.
        const busy = new Set(columns);
        const dirty = new Set<number>();
        const waves = new Set<Promise<void>>();
        let waveCount = 0;
        let failed = false;
        const active = () => !window.closed && window.epoch === board.getAnimationEpoch() && this.match3.isPlaying();
        const pump = () => {
            if (failed || !active() || !busy.size || waveCount >= 3 ||
                board.canRefillBeforeDevices?.() !== true || board.hasPendingEaterFlights?.()) return;
            const occupied = new Set([...busy, ...[...(window.entries ?? [])].flatMap(e => e.cells.map(p => p.column))]);
            const wave = this.beginSphereCascade(window, occupied, dirty, true);
            if (!wave) return;
            waveCount++;
            for (const c of wave.columns) { busy.add(c); dirty.delete(c); }
            const task = wave.completion.then(() => {
                if (!active()) return;
                for (const c of wave.columns) { busy.delete(c); dirty.add(c); }
                pump();
            }).catch(error => {
                failed = true;
                console.warn('[Game Feel V2] Early cascade fallback', error);
            });
            waves.add(task);
            void task.then(() => waves.delete(task));
        };
        const gravity = [...columns].map(async column => {
            await this.refillIndependentColumns([column], window.epoch);
            if (!active()) return;
            busy.delete(column);
            releaseLiveColumns(window, [column]);
            dirty.add(column);
            pump();
        });
        // Never abandon a sibling tween/reservation on an exceptional path.
        const results = await Promise.allSettled(gravity);
        while (waves.size) await Promise.all([...waves]);
        const rejected = results.find(r => r.status === 'rejected');
        if (rejected?.status === 'rejected') throw rejected.reason;`],
    [/dirty: ReadonlySet<number>,\s*\): \{ columns: number\[\]; completion: Promise<void> \} \| undefined/,`dirty: ReadonlySet<number>,
        duringGravity = false,
    ): { columns: number[]; completion: Promise<void> } | undefined`],
    [/!active\(\) \|\|\s*this\.processing \|\|\s*!window\.earlyRefill/,`!active() ||
            (duringGravity ? !this.processing || this.fallWindow !== window : this.processing) ||
            !window.earlyRefill`],
    [/const owned = new Set\(\(window\.cells \?\? \[\]\)\.map\(\(p\) => p\.column\)\);/,
      `$&
        const impactFootprint = (cells: Match3Position[]) =>
            (duringGravity ? board.earlyCascadeFootprint?.(cells) : undefined) ??
            board.parallelMatchFootprint?.(cells) ?? cells;`],
    [/\(board\.parallelMatchFootprint\?\.\(g\.cells\) \?\? g\.cells\)\.every\(\(p\) => stableColumn\(p\.column\)\)/,'impactFootprint(g.cells).every((p) => stableColumn(p.column))'],
    [/\(board\.parallelMatchFootprint\?\.\(group\.cells\) \?\? group\.cells\)\.map\(\(p\) => p\.column\)/,'impactFootprint(group.cells).map((p) => p.column)'],
    [/private async applyGravity\(onlyColumn\?:\s*number\)/,`private async fallAndRefill(onlyColumn?: number) {
        // Both phases commit synchronously before any awaited animation.
        // One column context lets incoming chips follow the exact moving stack.
        const batch = new FallBatch(this.match3.config.tileSize);
        const tasks = [this.applyGravity(onlyColumn, batch), this.refillGrid(onlyColumn, batch)];
        try { await Promise.all(tasks); }
        catch (error) { await Promise.allSettled(tasks); throw error; }
    }

    private async applyGravity(onlyColumn?: number, batch = new FallBatch(this.match3.config.tileSize))`],
    [/piece\.animateFall\(newPosition\.x,\s*newPosition\.y,\s*formation\.get\(to\.column\)\)/,`piece.animateFall(newPosition.x, newPosition.y, formation.get(to.column),
                    batch.add(to.column, piece.y, newPosition.y,
                        piece.gravityFallDuration?.(newPosition.y - piece.y) ?? fallDuration(newPosition.y - piece.y, this.match3.config.tileSize)))`],
    [/private async refillGrid\(onlyColumn\?:\s*number\)/,'private async refillGrid(onlyColumn?: number, batch = new FallBatch(this.match3.config.tileSize))'],
    [/animPromises\.push\(piece\.animateFall\(x,\s*y,\s*formation\.get\(position\.column\)\)\);/,`animPromises.push(piece.animateFall(x, y, formation.get(position.column),
                batch.add(position.column, piece.y, y,
                    piece.gravityFallDuration?.(y - piece.y) ?? fallDuration(y - piece.y, this.match3.config.tileSize),
                    top > 0 ? start.y : undefined)));`],
]);
const core='puzzling-potions/scripts/ac2205-core-physics-regression.cjs';
let old=fs.readFileSync(core,'utf8');
if(!old.includes('fallDuration(50,50,false)>=.12')){
    const from='fallDuration(50,50,false)>=.2';
    if(!old.includes(from))throw Error('Legacy fall duration assertion not found');
    old=old.replace(from,'fallDuration(50,50,false)>=.12&&gravity.fallDuration(50,50,false)<=.14');
    fs.writeFileSync(core,old);
}
// Extracted historical test classes use explicit dependency bindings. Keep
// their assertions and mock behavior intact when adding the shared batch.
for(const name of ['ac2107-phoenix-parallel','ac229-live-settlement','ac2108-sphere-flow','ac2205-core-physics']){
    const file='puzzling-potions/scripts/'+name+'-regression.cjs';
    let test=fs.readFileSync(file,'utf8');
    const binding="...require('../src/match3/FallPhysicsV2.ts'),...require('../src/match3/GameplayMotion.ts'),";
    if(!test.includes(binding)){
        const re=/(cls\('src\/match3\/Match3Process.ts','Match3Process',\{)/;
        if(!re.test(test))throw Error('Game Feel V2 legacy class fixture missing '+name);
        test=test.replace(re,'$1'+binding);
        fs.writeFileSync(file,test);
    }
}
const randomSpear='puzzling-potions/scripts/ac2102-random-spear-regression.cjs';
let spear=fs.readFileSync(randomSpear,'utf8');
if(!spear.includes('async fallAndRefill(){}')){
    const pair='async applyGravity(){},async refillGrid(){}';
    if(!spear.includes(pair))throw Error('Game Feel V2 legacy spear fixture missing');
    fs.writeFileSync(randomSpear,spear.replace(pair,'async fallAndRefill(){}'));
}
const pkg='puzzling-potions/package.json',p=JSON.parse(fs.readFileSync(pkg,'utf8'));
const regression='node scripts/game-feel-physics-v2-regression.cjs';
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/game-feel-physics-v2-regression.cjs');
if(!p.scripts.prebuild.includes(regression)){
    p.scripts.prebuild=regression+' && '+p.scripts.prebuild;
    p.scripts['test:game-feel-physics-v2']=regression;
    fs.writeFileSync(pkg,JSON.stringify(p,null,2)+'\n');
}
console.log('Game Feel 2.0: shared V4 gravity clock, safe formation follower, internal segment inlet, immediate contact release.');
