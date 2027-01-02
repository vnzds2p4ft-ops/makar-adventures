// A scarab may acquire a fixed, disjoint flight plan before a paid tap.
// The existing target scorer and global volley claim remain authoritative.
import type { Match3Board } from './Match3Board';
import { match3ForEach, match3IncludesPosition, type Match3Position, type Match3Type } from './Match3Utility';
import { reservePhoenixTargets } from './PhoenixTargeting';
import { targetColumnFootprint, uniqueCells } from './LiveSwap';

type Target = { position: Match3Position; type: Match3Type };

export interface PreparedScarab {
    readonly epoch: number;
    readonly origin: Match3Position;
    readonly type: Match3Type;
    readonly neighbours: Match3Position[];
    readonly targets: Target[];
    readonly cells: Match3Position[];
    readonly partialRelease: boolean;
    readonly primary: boolean;
    release(): void;
}

export function scarabKey(epoch: number, origin: Match3Position) {
    return epoch + ':' + origin.row + ':' + origin.column;
}

/** No speculative pop, goal credit, RNG draw or grid mutation. A rejected
 * secondary gesture releases its target lease before any move is spent. */
export function prepareScarab(
    board: Match3Board,
    origin: Match3Position,
    epoch: number,
    reserved: readonly Match3Position[],
    impactStable: (p: Match3Position) => boolean,
    primary: boolean,
): PreparedScarab | undefined {
    const type = board.getTypeByPosition(origin);
    const name = board.typesMap[type];
    if (
        (name !== 'special-snitch-green' && name !== 'special-snitch-gold') ||
        board.getAnimationEpoch() !== epoch ||
        board.canRefillBeforeDevices?.() !== true ||
        !board.parallelImpactFootprint ||
        !impactStable(origin)
    ) return;
    const count = name === 'special-snitch-gold' ? 2 : 1;
    const neighbours = [[-1,0],[1,0],[0,-1],[0,1]]
        .map(([dr,dc]) => ({row:origin.row+dr,column:origin.column+dc}))
        .filter(p => board.getTypeByPosition(p) && !board.isProtectedBonus?.(p));
    // An unbounded chain is not eligible for the new parallel path.
    if (neighbours.some(p => !board.commonTypes.includes(board.getTypeByPosition(p)) || !impactStable(p))) return;
    const key = (p: Match3Position) => p.row + ':' + p.column;
    const reservedKeys = new Set(reserved.map(key));
    const inspect = (targets: readonly Match3Position[]) => {
        const direct = uniqueCells([origin,...neighbours,...targets]);
        const impact = uniqueCells(board.parallelImpactFootprint!(direct));
        // The target and collateral must already be stable. The complete
        // columns are owned until every incoming flight has landed.
        if (impact.some(p => !impactStable(p))) return;
        const cells = targetColumnFootprint(board.grid,origin,impact);
        if (cells.some(p => reservedKeys.has(key(p))) || board.parallelActionAllowed?.(cells) === false) return;
        return {cells, partialRelease: impact.every(p => match3IncludesPosition(direct,p))};
    };
    if (!inspect([])) return;
    const candidates: Target[]=[];
    match3ForEach(board.grid,(position,t) => {
        if (!t || board.isProtectedBonus?.(position) || match3IncludesPosition([origin,...neighbours],position)) return;
        // A primary tap keeps exactly the original target preference. A
        // secondary tap may pick amongst available common targets.
        if (!primary && (!board.commonTypes.includes(t) || !impactStable(position) || !inspect([position]))) return;
        candidates.push({position,type:t});
    });
    const lease=reservePhoenixTargets(board,epoch,candidates,count,undefined,origin,
        t=>board.targetPriority?.(t.type,t.position)??0,t=>board.commonTypes.includes(t.type));
    const targets=lease.targets;
    const accepted = targets.length === count &&
        new Set(targets.map(t => key(t.position))).size === count &&
        targets.every(t => board.commonTypes.includes(t.type) && impactStable(t.position))
        ? inspect(targets.map(t=>t.position)) : undefined;
    if (!accepted) { lease.release(); return; }
    let released=false;
    return {
        epoch, origin:{...origin}, type, neighbours, targets, cells:accepted.cells,
        partialRelease:accepted.partialRelease, primary,
        release() { if(!released){released=true;lease.release();} },
    };
}
