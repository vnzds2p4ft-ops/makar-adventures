import fs from 'node:fs';
import path from 'node:path';
const root = 'ci/parallel-gameplay-v21', base = 'puzzling-potions/src';
const marker = '// MAKAR_PARALLEL_GAMEPLAY_V21';
function edit(file, patches) {
    const p = path.join(base, file);
    let s = fs.readFileSync(p, 'utf8');
    if (s.includes(marker)) return;
    for (const [from, to, count = 1] of patches) {
        const hits = [...s.matchAll(new RegExp(from.source, 'g'))];
        if (hits.length !== count) throw Error('Parallel Gameplay 2.1: patch mismatch ' + file + ': ' + from + ' (' + hits.length + ')');
        s = s.replace(new RegExp(from.source, 'g'), to);
    }
    fs.writeFileSync(p, marker+'\n'+s);
}
fs.copyFileSync(root+'/GuardedParallelPolicy.ts',base+'/match3/GuardedParallelPolicy.ts');
edit('match3/ObstaclePreview2509.ts', [
    [/import \{ supportsStaticV2Parallel, staticV2MatchFootprint \} from '\.\/ParallelObstaclePolicy';/, "$&\nimport { supportsGuardedV2Parallel, guardedV2Footprint, MAX_GUARDED_TURNS } from './GuardedParallelPolicy';"],
    [/private turnPending\s*=\s*false;/, 'private turnPending = 0;'],
    [/private staticParallel = true;/, `private staticParallel = true;
    private guardedParallel = false;
    private guardedCells: FieldCell[] = [];
    public supportsGuardedParallelActions(): boolean {
        return this.guardedParallel && !this.eggPending && this.turnPending < MAX_GUARDED_TURNS;
    }
    private currentGuard(): FieldCell[] {
        return guardedV2Footprint(this.field.snapshot(), this.field.frozenBonuses(), this.isActive);
    }
    public canParallelAction(cells: readonly FieldCell[]): boolean {
        if (this.staticParallel) return true;
        if (!this.supportsGuardedParallelActions()) return false;
        const guard = this.turnPending ? this.guardedCells : this.currentGuard();
        return !cells.some(p => guard.some(g => g.row === p.row && g.column === p.column));
    }
    public hasPendingTurns(): boolean { return this.turnPending > 0 || this.eggPending; }`],
    [/return this.staticParallel \? staticV2MatchFootprint/, 'return this.staticParallel || this.guardedParallel ? staticV2MatchFootprint'],
    [/this\.turnPending\s*=\s*false;\s*this\.eggPending\s*=\s*false;/, 'this.turnPending = 0;\n        this.eggPending = false;\n        this.guardedCells = [];', 2],
    [/this\.staticParallel = supportsStaticV2Parallel\(this\.field\.snapshot\(\)\);/, '$&\n        this.guardedParallel = supportsGuardedV2Parallel(this.field.snapshot());'],
    [/this\.turnPending\s*=\s*true;\s*this\.eggPending\s*=\s*true;/, 'if (this.guardedParallel && !this.hasPendingTurns()) this.guardedCells = this.currentGuard();\n            this.turnPending++;'],
    [/if\s*\(!this\.turnPending\)\s*\{\s*settleEgg\(\);\s*return false;\s*\}\s*this\.turnPending\s*=\s*false;/, `// A moving device owns its full cascade and egg phase before the next ticket.
        if (this.eggPending) {
            settleEgg();
            return false;
        }
        if (!this.turnPending) return false;
        // Static fields have no turn clocks. Device fields settle each paid move.
        if (this.staticParallel) this.turnPending = 0;
        else this.turnPending--;
        this.eggPending = this.field.snapshot().some(o => o.kind === 'dinoEgg');`],
]);
edit('match3/Match3Board.ts', [
    [/public parallelMatchFootprint\?: \(cells: readonly Match3Position\[\]\) => Match3Position\[\];/, '$&\n    public parallelActionAllowed?: (cells: readonly Match3Position[]) => boolean;'],
    [/public settleV2Turn\?:\s*\(\)\s*=>\s*Promise<boolean>;/, '$&\n    public hasPendingV2Turns?: () => boolean;'],
]);
edit('screens/GameScreen.ts', [
    [/this\.obstaclesV2\.adapter\.supportsParallelLocalActions\(\)\s*&&\s*this\.obstacles\.supportsParallelLocalActions\(\);/, `(this.obstaclesV2.adapter.supportsParallelLocalActions() ||
            (!this.match3.process.isProcessing() && this.obstaclesV2.adapter.supportsGuardedParallelActions())) &&
            this.obstacles.supportsParallelLocalActions();`],
    [/this\.match3\.board\.parallelMatchFootprint = \(cells\) => this\.obstaclesV2\.adapter\.parallelMatchFootprint\(cells\);/, '$&\n        this.match3.board.parallelActionAllowed = (cells) => this.obstaclesV2.adapter.canParallelAction(cells);'],
    [/board\.settleV2Turn\s*=\s*modeV2[\s\S]*?: undefined;/, '$&\n        board.hasPendingV2Turns = modeV2 ? () => this.level.outcome() !== \'win\' && v2.hasPendingTurns() : undefined;'],
    [/this\.match3\.board\.settleV2Turn\s*=\s*undefined;/, '$&\n        this.match3.board.hasPendingV2Turns = undefined;'],
]);
edit('match3/Match3Actions.ts', [
    [/public allowParallelLocal\?: \(\) => boolean;/, '$&\n    private primaryGuardAllowed = true;'],
    [/!this\.busy \|\|\s*this\.localWindow \|\|\s*this\.match3\.process\.isProcessing\(\) \|\|\s*!this\.allowParallelLocal\?\.\(\) \|\|/, '$&\n            !this.primaryGuardAllowed ||', 3],
    [/this\.busy = true;\s*\/\/ Start reserving before the first tween/, 'this.busy = true;\n        this.primaryGuardAllowed = board.parallelActionAllowed?.([from, to]) !== false;\n        // Start reserving before the first tween'],
    [/const epoch = board\.getAnimationEpoch\(\);\s*\/\/ Known area chains/, 'const epoch = board.getAnimationEpoch();\n        this.primaryGuardAllowed = board.parallelActionAllowed?.([position]) !== false;\n        // Known area chains'],
    [/if \(cells\) this\.localWindow = \{ epoch, cells, earlyRefill: true \};/, 'if (cells && board.parallelActionAllowed?.(cells) !== false) this.localWindow = { epoch, cells, earlyRefill: true };'],
    [/targets\.some\(\s*\(p\) => !board\.commonTypes\.includes\(board\.grid\[p\.row\]\?\.\[p\.column\]\) \|\| !this\.impactStable\(p\),?\s*\)\s*\)\s*\{\s*pending\.publish\(\);/, 'targets.some((p) => !board.commonTypes.includes(board.grid[p.row]?.[p.column]) || !this.impactStable(p)) ||\n                board.parallelActionAllowed?.([origin, ...targets, ...pending.matches]) === false\n            ) {\n                pending.publish();'],
    [/targets\.some\(\s*\(p\) => !board\.commonTypes\.includes\(board\.grid\[p\.row\]\?\.\[p\.column\]\) \|\| !this\.impactStable\(p\),?\s*\)\s*\)\s*return;\s*\/\/ Reserve every target column/, 'targets.some((p) => !board.commonTypes.includes(board.grid[p.row]?.[p.column]) || !this.impactStable(p)) ||\n            board.parallelActionAllowed?.([origin, ...targets]) === false\n        ) return;\n        // Reserve every target column'],
    [/if \(!plan \|\| !board\.parallelMatchFootprint\) return plan;/, 'if (!plan || board.parallelActionAllowed?.(plan.cells) === false) return;\n        if (!board.parallelMatchFootprint) return plan;'],
    [/return \{ \.\.\.plan, cells: \[\.\.\.plan\.cells, \.\.\.extra\] \};/, 'const cells = [...plan.cells, ...extra];\n        if (board.parallelActionAllowed?.(cells) === false) return;\n        return { ...plan, cells };'],
    [/return planLocalTap\(/, 'const cells = planLocalTap('],
    [/(const cells = planLocalTap\([\s\S]*?\);)\s*\}\s*private async executePlannedSwap/, '$1\n        return cells && board.parallelActionAllowed?.(cells) !== false ? cells : undefined;\n    }\n    private async executePlannedSwap'],
]);
edit('match3/Match3Process.ts', [
    [/if \(moved\) \{\s*this\.runProcessRound\(\);/, 'if (moved || this.match3.board.hasPendingV2Turns?.()) {\n                    this.runProcessRound();'],
]);
// The former double-begin assertion explicitly tested boolean coalescing.
const oldTest = 'puzzling-potions/scripts/ac2509-obstacle-preview-regression.cjs';
let oldSource = fs.readFileSync(oldTest, 'utf8');
const oldBegin = 'a.beginTurn();a.beginTurn();eq(a.completeTurn(()=>true),true);';
if (oldSource.includes(oldBegin)) {
    oldSource = oldSource.replace(oldBegin, 'a.beginTurn();eq(a.completeTurn(()=>true),true);');
    fs.writeFileSync(oldTest, oldSource);
}
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/parallel-gameplay-v21-regression.cjs');
const packagePath='puzzling-potions/package.json', pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const regression='node scripts/parallel-gameplay-v21-regression.cjs';
if (!pkg.scripts.prebuild.includes(regression)) {
    pkg.scripts.prebuild=regression+' && '+pkg.scripts.prebuild;
    pkg.scripts['test:parallel-gameplay-v21']=regression;
    fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Parallel Gameplay 2.1: guarded device footprints and one environmental ticket per paid move.');
