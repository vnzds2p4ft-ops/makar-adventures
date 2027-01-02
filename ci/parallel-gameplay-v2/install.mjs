import fs from 'node:fs';
import path from 'node:path';

const base = 'puzzling-potions/src';
const root = 'ci/parallel-gameplay-v2';
const marker = '// MAKAR_PARALLEL_GAMEPLAY_V2';
function edit(file, patches, phase = marker) {
    const p = path.join(base, file);
    let s = fs.readFileSync(p, 'utf8');
    if (s.includes(phase)) return;
    for (const [from, to] of patches) {
        const index = s.indexOf(from);
        if (index < 0 || s.indexOf(from, index+from.length) >= 0)
            throw new Error('Parallel Gameplay 2.0: patch mismatch ' + file + ': ' + from.slice(0, 100));
        s = s.replace(from, to);
    }
    fs.writeFileSync(p, phase+'\n'+s);
}
fs.copyFileSync(root+'/ParallelObstaclePolicy.ts', base+'/match3/ParallelObstaclePolicy.ts');

edit('match3/ObstaclePreview2509.ts', [
    ["import { isTreasureRegion, makeTreasureRegion } from './TreasureRegionV2';",
     "import { isTreasureRegion, makeTreasureRegion } from './TreasureRegionV2';\nimport { supportsStaticV2Parallel, staticV2MatchFootprint } from './ParallelObstaclePolicy';"],
    ['    public mode?: ObstaclePreviewMode; public hasHazards=false;',
     '    public mode?: ObstaclePreviewMode; public hasHazards=false;\n    private staticParallel = true;\n    public supportsParallelLocalActions(): boolean { return this.staticParallel; }\n    public parallelMatchFootprint(cells: readonly FieldCell[]): FieldCell[] {\n        return this.staticParallel ? staticV2MatchFootprint(cells, this.field.snapshot()) : [...cells];\n    }'],
    ['        this.field.reset(mode ? (items ?? obstaclePreview(mode).items) : []);',
     '        this.field.reset(mode ? (items ?? obstaclePreview(mode).items) : []);\n        this.staticParallel = supportsStaticV2Parallel(this.field.snapshot());'],
]);
edit('screens/GameScreen.ts', [
    ['this.match3.actions.allowParallelLocal = () => !this.obstaclesV2.active && this.obstacles.supportsParallelLocalActions();',
     'this.match3.actions.allowParallelLocal = () => this.obstaclesV2.adapter.supportsParallelLocalActions() && this.obstacles.supportsParallelLocalActions();\n        this.match3.board.parallelMatchFootprint = (cells) => this.obstaclesV2.adapter.parallelMatchFootprint(cells);'],
    ['this.match3.board.canRefillBeforeDevices = () => !this.obstaclesV2.active && !this.obstacles.hasGravityDevices();',
     'this.match3.board.canRefillBeforeDevices = () => this.obstaclesV2.adapter.supportsParallelLocalActions() && !this.obstacles.hasGravityDevices();'],
]);
edit('match3/Match3Board.ts', [
    ['    public canRefillBeforeDevices?: () => boolean;',
     '    public canRefillBeforeDevices?: () => boolean;\n    public parallelMatchFootprint?: (cells: readonly Match3Position[]) => Match3Position[];'],
]);
edit('match3/Match3Actions.ts', [
    ['    private plannedSwap(from: Match3Position, to: Match3Position, reserved: Match3Position[] = []) {\n        const board = this.match3.board;\n        return planLocalSwap(',
     '    private plannedSwap(from: Match3Position, to: Match3Position, reserved: Match3Position[] = []) {\n        const board = this.match3.board;\n        const plan = planLocalSwap('],
    ["            (p) => !board.isFrozen?.(p),\n        );\n    }\n    private plannedTap",
     "            (p) => !board.isFrozen?.(p),\n        );\n        if (!plan || !board.parallelMatchFootprint) return plan;\n        // Neighbor damage can uncover a formerly locked chip. Claim its cell\n        // before spending the move, and never unlock another action's target.\n        const extra = plan.groups.flatMap(g => board.parallelMatchFootprint!(g.cells))\n            .filter(p => !match3IncludesPosition(plan.cells, p));\n        if (extra.some(p => !this.impactStable(p, reserved))) return;\n        return { ...plan, cells: [...plan.cells, ...extra] };\n    }\n    private plannedTap"],
    ['pending = { epoch, source, matches: groups.flatMap((g) => g.cells), publish };',
     'pending = { epoch, source, matches: groups.flatMap((g) => board.parallelMatchFootprint?.(g.cells) ?? g.cells), publish };'],
    ['const independent = groups.flatMap((g) => g.cells).filter((p) => !affected.has(p.column));',
     'const independent = groups.flatMap((g) => board.parallelMatchFootprint?.(g.cells) ?? g.cells).filter((p) => !affected.has(p.column));'],
]);
edit('match3/Match3Process.ts', [
    ["            ).flat();\n            if (reserved.length && this.match3.actions?.allowParallelLocal?.())",
     "            ).flatMap(group => board.parallelMatchFootprint?.(group) ?? group);\n            if (reserved.length && this.match3.actions?.allowParallelLocal?.())"],
    ["        if (this.match3.board.onV2Match) {\n            await Promise.all(matches.map((group) => this.match3.board.popPieces(group)));\n            return;\n        }",
     `        if (this.match3.board.onV2Match) {
            const board = this.match3.board;
            if (!this.processing || !this.match3.actions?.allowParallelLocal?.()) {
                await Promise.all(matches.map((group) => this.match3.board.popPieces(group)));
                return;
            }
            // V2 rules require a separate color/impact batch for every actual match.
            // Publish all direct and collateral cells before the first pop.
            const footprints = matches.map(group => board.parallelMatchFootprint?.(group) ?? group);
            const pending = new Map<number, number>();
            for (const cells of footprints)
                for (const column of new Set(cells.map(p => p.column)))
                    pending.set(column, (pending.get(column) ?? 0) + 1);
            await this.withLiveWindow(async window => {
                await Promise.all(matches.map(async (group, i) => {
                    await board.popPieces(group);
                    if (window.epoch !== board.getAnimationEpoch()) return;
                    // Each column is ready only when every group that can damage it has finished.
                    const ready = [...new Set(footprints[i].map(p => p.column))].filter(column => {
                        const count = (pending.get(column) ?? 1) - 1;
                        pending.set(column, count);
                        return count === 0;
                    });
                    await Promise.all(ready.map(column => this.settleLiveColumns(window,
                        footprints.flat().filter(p => p.column === column))));
                }));
            }, footprints.flat());
            return;
        }`],
    ['g.cells.some((p) => dirty.has(p.column)) && g.cells.every((p) => stableColumn(p.column))',
     'g.cells.some((p) => dirty.has(p.column)) && (board.parallelMatchFootprint?.(g.cells) ?? g.cells).every((p) => stableColumn(p.column))'],
    ['const affected = [...new Set(group.cells.map((p) => p.column))];',
     'const affected = [...new Set((board.parallelMatchFootprint?.(group.cells) ?? group.cells).map((p) => p.column))];'],
    ['group.cells.every((p) => {\n                        const piece = board.getPieceByPosition(p);',
     '(board.parallelMatchFootprint?.(group.cells) ?? group.cells).every((p) => {\n                        const piece = board.getPieceByPosition(p);'],
    ['!!piece && (!piece.isLocked() || !!board.iceMatchable?.(p))',
     '!!piece && (!piece.isLocked() || !!board.isFrozen?.(p))'],
    ['const affected = new Set(groups.flatMap((g) => g.cells.map((p) => p.column)));',
     'const affected = new Set(groups.flatMap(g => (board.parallelMatchFootprint?.(g.cells) ?? g.cells).map(p => p.column)));'],
]);
console.log('Parallel Gameplay 2.0 A: static V2 obstacles, separate match batches, collateral reservations and independent gravity.');

const scarabMarker = '// MAKAR_PARALLEL_GAMEPLAY_V2_SCARAB';
edit('match3/LiveSwap.ts', [
    ['    earlyRefill?: boolean;', '    earlyRefill?: boolean;\n    targetOrigin?: Match3Position;\n    targetSettlement?: Promise<void>;'],
], scarabMarker);
edit('match3/Match3Actions.ts', [
    ['    drainLiveWindow,\n', '    drainLiveWindow,\n    releaseLiveColumns,\n'],
    ['this.localWindow = { epoch, cells: targetColumnFootprint(board.grid, origin, targets), earlyRefill: true };',
     'this.localWindow = { epoch, cells: targetColumnFootprint(board.grid, origin, targets), earlyRefill: true, targetOrigin: origin };'],
    ['    /** Actual target columns were reserved by openTargetWindow.', `    /** A standalone scarab reserves targets first. After the last hit in
     * a column, settle it under the existing owner, then release it while
     * sibling scarabs are still airborne. Pending targets stay reserved.
     * Return false only when the original exclusive path owns the effect. */
    public async settleScarabColumn(origin: Match3Position, column: number, epoch: number): Promise<boolean> {
        const board = this.match3.board, process = this.match3.process;
        const window = this.localWindow;
        if (!window || window.epoch !== epoch || window.closed || !window.targetOrigin ||
            !match3IncludesPosition([window.targetOrigin], origin) || column === origin.column ||
            !process.settleLiveColumns || !this.allowParallelLocal?.()) return false;
        const active = () => this.localWindow === window && !window.closed &&
            epoch === board.getAnimationEpoch() && this.match3.isPlaying();
        const settle = async () => {
            if (!active()) return;
            const footprint = (window.cells ?? []).filter(p => p.column === column);
            if (!footprint.length) return;
            await process.settleLiveColumns(window, footprint, undefined, false);
            if (!active()) return;
            // The primary owner serializes these short cascade passes, not the
            // independent player actions. Never borrow another pending target.
            const busy = new Set((window.cells ?? []).map(p => p.column).filter(c => c !== column));
            let dirty = new Set([column]);
            for (let wave = 0; wave < 4 && active(); wave++) {
                const cascade = process.beginSphereCascade?.(window, busy, dirty);
                if (!cascade) break;
                await cascade.completion;
                dirty = new Set(cascade.columns);
            }
            if (!active()) return;
            const stable = board.grid.every((row, r) => {
                const p = { row: r, column }, type = row[column];
                if (type < 0) return true;
                const piece = board.getPieceByPosition(p);
                return type > 0 && !!piece && piece.type === type &&
                    !board.isProtectedBonus?.(p) && (!piece.isLocked() || !!board.isFrozen?.(p));
            });
            if (stable) releaseLiveColumns(window, [column]);
        };
        const work = (window.targetSettlement ?? Promise.resolve()).then(settle);
        window.targetSettlement = work.catch(error => {
            // Leave the reservation intact for final settlement on failure.
            console.warn('[Match3] Scarab column settlement fallback', error);
        });
        await window.targetSettlement;
        return true;
    }
    /** Actual target columns were reserved by openTargetWindow.`],
], scarabMarker);
edit('match3/specials/Match3SpecialAdvanced.ts', [
    ['                            await board.settleEarlyColumn(origin, c, epoch);',
     '                            const handled = await this.match3.actions?.settleScarabColumn?.(origin, c, epoch);\n                            if (!handled) await board.settleEarlyColumn(origin, c, epoch);'],
], scarabMarker);
console.log('Parallel Gameplay 2.0 B: released scarab columns, bounded safe cascades while another target remains in flight.');

fs.copyFileSync(root+'/regression.cjs', 'puzzling-potions/scripts/parallel-gameplay-v2-regression.cjs');
const packagePath = 'puzzling-potions/package.json';
const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
const regression = 'node scripts/parallel-gameplay-v2-regression.cjs';
if (!pkg.scripts.prebuild.includes(regression)) {
    pkg.scripts.prebuild = regression+' && '+pkg.scripts.prebuild;
    pkg.scripts['test:parallel-gameplay-v2'] = regression;
    fs.writeFileSync(packagePath, JSON.stringify(pkg, null, 2)+'\n');
}
