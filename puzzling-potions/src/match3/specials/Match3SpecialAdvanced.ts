import type { Match3 } from '../Match3';
import type { Match3SpecialHandler } from '../Match3Special';
import { match3ForEach, Match3Position, Match3Type } from '../Match3Utility';

/** Four additional bonuses. Creation is managed centrally by Match3Special. */
export class Match3SpecialAdvanced implements Match3SpecialHandler {
    constructor(
        public readonly match3: Match3,
        public readonly pieceType: Match3Type,
    ) {}

    public async process() {
        /* centrally resolved */
    }

    public async trigger(type: Match3Type, origin: Match3Position) {
        if (type !== this.pieceType) return;
        const board = this.match3.board;
        const name = board.typesMap[type];
        const epoch = board.getAnimationEpoch();
        if (name === 'special-tnt') {
            const targets: Match3Position[] = [];
            for (let dr = -2; dr <= 2; dr++)
                for (let dc = -2; dc <= 2; dc++) {
                    const p = { row: origin.row + dr, column: origin.column + dc };
                    if ((dr || dc) && board.getTypeByPosition(p)) targets.push(p);
                }
            board.specialVisual('special-blast', origin, targets);
            await board.popPieces(targets, true);
            return;
        }
        const occupied: { position: Match3Position; type: Match3Type }[] = [];
        match3ForEach(board.grid, (position, t) => {
            if (t) occupied.push({ position, type: t });
        });
        if (name === 'special-super-colour') {
            const counts = new Map<Match3Type, number>();
            for (const p of occupied)
                if (board.commonTypes.includes(p.type)) counts.set(p.type, (counts.get(p.type) ?? 0) + 1);
            const colors = [...counts.keys()]
                .sort(
                    (a, b) =>
                        (board.targetPriority?.(b) ?? 0) - (board.targetPriority?.(a) ?? 0) ||
                        counts.get(b)! - counts.get(a)! ||
                        a - b,
                )
                .slice(0, 2);
            board.specialVisual('special-colour-start', origin, []);
            const pending: Promise<void>[] = [];
            for (const color of colors)
                for (const target of occupied.filter((p) => p.type === color)) {
                    if (board.getAnimationEpoch() !== epoch) break;
                    if (board.getTypeByPosition(target.position) !== color) continue;
                    board.specialVisual('special-colour-hit', origin, [target.position]);
                    if (!(await board.waitForSpecial(board.colourBeamMs, epoch))) break;
                    if (board.getTypeByPosition(target.position) === color)
                        pending.push(board.popPiece(target.position, true));
                    if (!(await board.waitForSpecial(35, epoch))) break;
                }
            await Promise.all(pending);
            return;
        }
        // Aim at remaining level goals first; ordinary pieces before other bonuses.
        const count = name === 'special-snitch-gold' ? 2 : 1;
        const targets = occupied.sort(
            (a, b) =>
                (board.targetPriority?.(b.type) ?? 0) - (board.targetPriority?.(a.type) ?? 0) ||
                Number(board.commonTypes.includes(b.type)) - Number(board.commonTypes.includes(a.type)) ||
                a.position.row - b.position.row ||
                a.position.column - b.position.column,
        );
        let hits = 0;
        const source = board.getPieceByPosition(origin);
        if (source) source.visible = false;
        for (const target of targets) {
            if (hits >= count || board.getAnimationEpoch() !== epoch) break;
            if (!board.getTypeByPosition(target.position)) continue;
            if (!(await board.flySnitch(name, origin, target.position, epoch))) break;
            if (!board.getTypeByPosition(target.position)) continue;
            await board.popPiece(target.position, true);
            hits++;
        }
    }
}
