import fs from 'node:fs';
import path from 'node:path';
const root='ci/parallel-gameplay-v3',base='puzzling-potions/src',marker='// MAKAR_PARALLEL_GAMEPLAY_V3';
function edit(file, patches) {
    const p=path.join(base,file);
    let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))return;
    for(const [from,to,count=1] of patches) {
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Parallel Gameplay 3.0 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
fs.copyFileSync(root+'/ParallelScarabV3.ts',base+'/match3/ParallelScarabV3.ts');

edit('ui/ObstacleLayer.ts',[
    [/public cascadeImpactFootprint\(cells: readonly \{\s*row:\s*number;\s*column:\s*number\s*\}\[\]\)/,'public cascadeImpactFootprint(cells: readonly {row:number;column:number}[], special = false)'],
    [/obstacleAcceptsHit\(o\.kind,\s*Math\.abs\(o\.row\s*-\s*p\.row\)\s*\+\s*Math\.abs\(o\.column\s*-\s*p\.column\),\s*false\)/,'obstacleAcceptsHit(o.kind, Math.abs(o.row-p.row)+Math.abs(o.column-p.column), special)'],
]);
edit('match3/Match3Board.ts',[
    [/public earlyCascadeFootprint\?: \(cells: readonly Match3Position\[\]\) => Match3Position\[\];/,'$&\n    public parallelImpactFootprint?: (cells: readonly Match3Position[]) => Match3Position[];'],
]);
edit('match3/ObstaclePreview2509.ts',[
    [/public parallelMatchFootprint\(cells: readonly FieldCell\[\]\): FieldCell\[\] \{/,`/** Static V2 special damage is direct; growth next to a match does
     * not occur for a bonus. Guarded devices retain the conservative mask. */
    public parallelSpecialFootprint(cells: readonly FieldCell[]): FieldCell[] {
        return this.staticParallel ? [...cells] : this.parallelMatchFootprint(cells);
    }
    $&`],
]);
edit('screens/GameScreen.ts',[
    [/this\.match3\.board\.parallelMatchFootprint\s*=\s*\(cells\) => this\.obstaclesV2\.adapter\.parallelMatchFootprint\(cells\);\s*this\.match3\.board\.earlyCascadeFootprint\s*=\s*\(cells\)\s*=>\s*\[\s*\.\.\.this\.obstacles\.cascadeImpactFootprint\(cells\),\s*\.\.\.this\.obstaclesV2\.adapter\.parallelMatchFootprint\(cells\),\s*\];/,`this.match3.board.parallelMatchFootprint = (cells) => [
            ...this.obstacles.cascadeImpactFootprint(cells),
            ...this.obstaclesV2.adapter.parallelMatchFootprint(cells),
        ];
        this.match3.board.earlyCascadeFootprint = (cells) => this.match3.board.parallelMatchFootprint!(cells);
        this.match3.board.parallelImpactFootprint = (cells) => [
            ...this.obstacles.cascadeImpactFootprint(cells, true),
            ...this.obstaclesV2.adapter.parallelSpecialFootprint(cells),
        ];`],
]);
edit('match3/Match3Actions.ts',[
    [/import \{ Match3 \} from ['"]\.\/Match3['"];/,"$&\nimport { prepareScarab, scarabKey, type PreparedScarab } from './ParallelScarabV3';"],
    [/private pendingPhoenixSwap\?: PendingPhoenixSwap;/,`$&
    private readonly preparedScarabs = new Map<string, PreparedScarab>();
    private readonly preparedOwners = new Map<string, {window: LiveActionWindow; entry: LiveActionReservation}>();
    public getPreparedScarab(origin: Match3Position, epoch: number, type: number) {
        if (!this.preparedScarabs.size) return;
        const plan = this.preparedScarabs.get(scarabKey(epoch, origin));
        return plan?.type === type ? plan : undefined;
    }
    private async runPreparedScarab(plan: PreparedScarab, run: () => Promise<void>,
        owner?: {window: LiveActionWindow; entry: LiveActionReservation}) {
        const key = scarabKey(plan.epoch, plan.origin);
        this.preparedScarabs.set(key, plan);
        if (owner) this.preparedOwners.set(key, owner);
        try { await run(); }
        finally {
            if (this.preparedScarabs.get(key) === plan) {
                this.preparedScarabs.delete(key);
                this.preparedOwners.delete(key);
            }
            plan.release();
        }
    }
    /** Settle and relinquish only a secondary entry's finished target
     * column. Never rescan or release the remaining primary/secondary rays. */
    public async settlePreparedScarabColumn(origin: Match3Position, column: number, epoch: number) {
        const key = scarabKey(epoch, origin);
        const plan = this.preparedScarabs.get(key), owner = this.preparedOwners.get(key);
        const board = this.match3.board;
        if (!plan || plan.primary || !plan.partialRelease || !owner || column === origin.column ||
            owner.window.closed || !owner.window.entries?.has(owner.entry) || epoch !== board.getAnimationEpoch()) return;
        const cells=owner.entry.cells.filter(p=>p.column===column);
        if(cells.length) await this.match3.process.settleLiveColumns(owner.window,cells,owner.entry,true);
    }
    private prepareScarabTap(position: Match3Position, reserved: Match3Position[], primary: boolean) {
        const board = this.match3.board;
        if (!board.parallelImpactFootprint || !this.liveStable(position, reserved)) return;
        return prepareScarab(board, position, board.getAnimationEpoch(), reserved, p => this.impactStable(p, reserved), primary);
    }`],
    // A special can expose a linked lock in another action's column, even
    // when the direct effect itself is disjoint.
    [/if \(!plan \|\| board\.parallelActionAllowed\?\.\(plan\.cells\) === false\) return;\s*if \(!board\.parallelMatchFootprint\) return plan;/,`if (!plan || board.parallelActionAllowed?.(plan.cells) === false) return;
        if (!board.parallelMatchFootprint && !board.parallelImpactFootprint) return plan;`],
    [/const extra = plan\.groups\s*\.flatMap\(\(?g\)?\s*=>\s*board\.parallelMatchFootprint!\(g\.cells\)\)\s*\.filter\(\(?p\)?\s*=>\s*!match3IncludesPosition\(plan\.cells,\s*p\)\);/,`const effect = plan.impactCells ? board.parallelImpactFootprint?.(plan.impactCells) ?? plan.impactCells : [];
        const extra = [...plan.groups.flatMap(g => board.parallelMatchFootprint?.(g.cells) ?? g.cells), ...effect]
            .filter(p => !match3IncludesPosition(plan.cells, p));`],
    [/return \{ \.\.\.plan, cells \};/,'return { ...plan, cells, impactCells: plan.impactCells ? effect : undefined };'],
    [/return cells && board\.parallelActionAllowed\?\.\(cells\) !== false \? cells : undefined;/,`if (!cells) return;
        const impact = board.parallelImpactFootprint?.(cells) ?? cells;
        if (impact.some(p => !this.impactStable(p, reserved))) return;
        return board.parallelActionAllowed?.(impact) !== false ? impact : undefined;`],
    // Old dynamic target/combination paths cannot release per-column claims
    // if they would leave a pending collateral target unowned. Keep their
    // original serial fallback in that case.
    [/if \(cells && board\.parallelActionAllowed\?\.\(cells\) !== false\)\s*this\.localWindow = \{ epoch, cells, earlyRefill: true \};/,`const impact = cells && (board.parallelImpactFootprint?.(cells) ?? cells);
        if (impact && impact.every(p=>this.impactStable(p) || match3IncludesPosition([origin],p)) &&
            board.parallelActionAllowed?.(impact) !== false)
            this.localWindow = { epoch, cells: impact, earlyRefill: true };`],
    [/const pending = this\.pendingPhoenixSwap;\s*if \(pending && pending\.epoch === epoch/,`const pending = this.pendingPhoenixSwap;
        const direct = [origin,...targets];
        const collateral = board.parallelImpactFootprint?.(direct) ?? direct;
        const dynamicColumns = targetColumnFootprint(board.grid,origin,targets);
        const crossColumn = [...new Set(dynamicColumns.map(p=>p.column))].some(column => {
            const scope = dynamicColumns.filter(p=>p.column===column);
            return (board.parallelImpactFootprint?.(scope) ?? scope).some(p=>p.column!==column);
        });
        if (crossColumn || collateral.some(p => !match3IncludesPosition(direct,p))) {
            // Legacy targeted flow resamples columns; it cannot split a
            // linked collateral claim safely. The prepared scarab path can.
            if (pending && pending.epoch === epoch && match3IncludesPosition([pending.source],origin)) {
                this.pendingPhoenixSwap = undefined;
                pending.publish();
            }
            return;
        }
        if (pending && pending.epoch === epoch`],
    [/this\.pendingPhoenixSwap\?\.publish\(\);\s*this\.pendingPhoenixSwap = undefined;/,`this.pendingPhoenixSwap?.publish();
        this.pendingPhoenixSwap = undefined;
        for (const plan of this.preparedScarabs.values()) plan.release();
        this.preparedScarabs.clear();
        this.preparedOwners.clear();`],
    // Secondary taps retain exactly one move receipt and use the entry
    // owner's reservation. No global early-refill flag is shared.
    [/const cells = this\.plannedTap\(\s*position,\s*window \? liveWindowCells\(window\) : this\.match3\.process\.liveReservedCells,?\s*\);\s*if \(!cells\) return;\s*const epoch = liveBoard\.getAnimationEpoch\(\);\s*const run = async \(\) => \{\s*this\.match3\.onMove\?\.\(\{ from: position, to: position, valid: true \}\);\s*await liveBoard\.popPiece\(position\);\s*\};\s*if \(window\) this\.tryLocalWindow\(cells, run\);\s*else if \(epoch === liveBoard\.getAnimationEpoch\(\)\) this\.match3\.process\.tryDuringFall\(run, cells\);/,`const reserved = window ? liveWindowCells(window) : this.match3.process.liveReservedCells;
            const prepared = this.prepareScarabTap(position, reserved, false);
            const cells = prepared?.cells ?? this.plannedTap(position, reserved);
            if (!cells) return;
            const epoch = liveBoard.getAnimationEpoch();
            const pop = async () => {
                this.match3.onMove?.({ from: position, to: position, valid: true });
                await liveBoard.popPiece(position);
            };
            const run = async (entry: LiveActionReservation, ownerWindow: LiveActionWindow) =>
                prepared ? this.runPreparedScarab(prepared,pop,{window:ownerWindow,entry}) : pop();
            const accepted = window ? this.tryLocalWindow(cells, (_epoch,entry)=>run(entry,window)) :
                epoch === liveBoard.getAnimationEpoch() && this.match3.process.tryDuringFall(run,cells);
            if (!accepted) prepared?.release();`],
    [/const reserved = this\.allowParallelLocal\?\.\(\) \? this\.plannedTap\(position\) : undefined;\s*const window: LiveActionWindow \| undefined = reserved\s*\? \{ epoch, cells: reserved, earlyRefill: true \}\s*:\s*undefined;/,`const prepared = this.allowParallelLocal?.() ? this.prepareScarabTap(position, [], true) : undefined;
        const reserved = prepared?.cells ?? (this.allowParallelLocal?.() ? this.plannedTap(position) : undefined);
        const window: LiveActionWindow | undefined = reserved
            ? { epoch, cells: reserved, earlyRefill: true, targetOrigin: prepared?.partialRelease ? position : undefined }
            : undefined;`],
    [/await board\.popPiece\(piece\);\s*if \(epoch !== board\.getAnimationEpoch\(\)\) return;\s*\/\/ Targeted specials/,`if (prepared) await this.runPreparedScarab(prepared, () => board.popPiece(piece));
            else await board.popPiece(piece);
            if (epoch !== board.getAnimationEpoch()) return;
            // Targeted specials`],
    [/if \(epoch === board\.getAnimationEpoch\(\)\) \{\s*board\.earlyRefillOrigin = undefined;\s*this\.localWindow = undefined;/,'prepared?.release();\n            $&'],
    [/\/\/ Targeted specials can open their window only after selecting targets\./,'// Unprepared targeted specials open their window after selecting targets.'],
]);
edit('match3/Match3Process.ts',[
    [/if \(this\.processing && cells\.length && this\.match3\.actions\?\.allowParallelLocal\?\.\(\)\)\s*await this\.withLiveWindow\(\s*\(window\) =>\s*this\.match3\.board\.popPieces\(cells, false, undefined, false, \(column\) =>\s*this\.settleLiveColumns\(\s*window,\s*cells\.filter\(\(p\) => p\.column === column\),?\s*\),?\s*\),\s*cells,?\s*\);\s*else await this\.match3\.board\.popPieces\(cells\);/,
     `if (this.processing && cells.length && this.match3.actions?.allowParallelLocal?.()) {
            const board = this.match3.board;
            const footprint = board.parallelMatchFootprint?.(cells) ?? cells;
            const linked = footprint.some(p=>!match3IncludesPosition(cells,p));
            await this.withLiveWindow(async window => {
                if (linked) {
                    // A legacy key/neighbor can change another column. No
                    // independent refill until the entire batch has hit.
                    await board.popPieces(cells);
                    await this.settleLiveColumns(window, footprint);
                } else await board.popPieces(cells,false,undefined,false,column =>
                    this.settleLiveColumns(window,cells.filter(p=>p.column===column)));
            },footprint);
        } else await this.match3.board.popPieces(cells);`],
]);
edit('match3/specials/Match3SpecialAdvanced.ts',[
    [/const neighbours = \[/,'const prepared = this.match3.actions?.getPreparedScarab?.(origin, epoch, type);\n        const neighbours = prepared?.neighbours ?? ['],
    [/const reservation = reservePhoenixTargets\(/,'const reservation = prepared ?? reservePhoenixTargets('],
    [/const early =\s*armed\?\.row === origin\.row &&\s*armed\?\.column === origin\.column &&\s*neighbours\.every\(\(p\) => board\.commonTypes\.includes\(board\.getTypeByPosition\(p\)\)\) &&\s*targets\.every\(\(t\) => board\.commonTypes\.includes\(t\.type\)\);/,`const direct = [origin,...neighbours,...targets.map(t=>t.position)];
            const collateral = board.parallelImpactFootprint?.(direct) ?? direct;
            const noCollateral = collateral.every(p=>direct.some(q=>q.row===p.row&&q.column===p.column));
            const early = prepared ? prepared.partialRelease :
                armed?.row === origin.row && armed?.column === origin.column && noCollateral &&
                neighbours.every(p => board.commonTypes.includes(board.getTypeByPosition(p))) &&
                targets.every(t => board.commonTypes.includes(t.type));`],
    [/const handled = await this\.match3\.actions\?\.settleScarabColumn\?\.\(origin, c, epoch\);\s*if \(!handled\) await board\.settleEarlyColumn\(origin, c, epoch\);/,`if (prepared && !prepared.primary) {
                                await this.match3.actions?.settlePreparedScarabColumn?.(origin,c,epoch);
                            } else {
                                const handled = await this.match3.actions?.settleScarabColumn?.(origin,c,epoch);
                                if (!handled) await board.settleEarlyColumn(origin,c,epoch);
                            }`],
    [/this\.match3\.actions\?\.openTargetWindow\?\.\(origin,\s*\[\.\.\.neighbours,\s*\.\.\.targets\.map\(\(t\) => t\.position\)\],\s*epoch\);/,'if (!prepared) $&'],
]);
// Match batches may include legacy + V2 coordinates twice; deduplicate
// before extending an action's reservation (existing owner helpers already
// deduplicate, but the callback stays useful in the group counter).
const file='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(file,'utf8'));
const test='node scripts/parallel-gameplay-v3-regression.cjs';
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/parallel-gameplay-v3-regression.cjs');
if(!pkg.scripts.prebuild.includes(test)){
    pkg.scripts.prebuild=test+' && '+pkg.scripts.prebuild;
    pkg.scripts['test:parallel-gameplay-v3']=test;
    fs.writeFileSync(file,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Parallel Gameplay 3.0: pre-reserved scarab volleys, paid independent taps, conservative collateral claims.');
