import type { Match3 } from './Match3';
import { match3ForEach, Match3Position, Match3Type } from './Match3Utility';

/** Combined effects are resolved once, after both source cells are consumed. */
export class Match3Combo {
    constructor(private readonly match3: Match3) {}

    public async trigger(a: Match3Type, b: Match3Type, origin: Match3Position) {
        const board = this.match3.board;
        const epoch = board.getAnimationEpoch();
        const active = () => board.getAnimationEpoch() === epoch;
        const names = [board.typesMap[a], board.typesMap[b]];
        const snitch = (n: string) => n === 'special-snitch-green' || n === 'special-snitch-gold';
        const disco = (n: string) => n === 'special-colour' || n === 'special-super-colour';
        const rocket = (n: string) => n === 'special-row' || n === 'special-column';
        const cells = () => {
            const list: { position: Match3Position; type: Match3Type }[] = [];
            match3ForEach(board.grid, (position, type) => {
                if (type) list.push({ position, type });
            });
            return list;
        };
        const priority = (type: Match3Type) => board.targetPriority?.(type) ?? 0;
        const best = (exclude: Set<string>) =>
            cells()
                .filter((p) => !exclude.has(`${p.position.row}:${p.position.column}`))
                .sort(
                    (x, y) =>
                        priority(y.type) - priority(x.type) ||
                        Number(board.commonTypes.includes(y.type)) - Number(board.commonTypes.includes(x.type)),
                )[0];
        const clear = async (positions: Match3Position[], visual = 'special-blast') => {
            if (!active()) return;
            board.specialVisual(visual, origin, positions);
            await board.popPieces(positions, true);
        };
        if (names.every(disco)) {
            await clear(cells().map((p) => p.position));
            return;
        }
        if (names.some(disco)) {
            const other = disco(names[0]) ? b : a;
            const count = names.includes('special-super-colour') ? 2 : 1;
            const colors = new Map<Match3Type, number>();
            for (const p of cells())
                if (board.commonTypes.includes(p.type)) colors.set(p.type, (colors.get(p.type) ?? 0) + 1);
            const chosen = [...colors.keys()]
                .sort((x, y) => priority(y) - priority(x) || colors.get(y)! - colors.get(x)!)
                .slice(0, count);
            const targets = cells().filter((p) => chosen.includes(p.type));
            // Transform cells into bonuses before any resulting chain reactions.
            for (const p of targets) {
                if (!active()) return;
                if (board.getTypeByPosition(p.position) !== p.type) continue;
                await board.spawnPiece(p.position, other);
            }
            for (const p of targets) {
                if (!active()) return;
                if (board.getTypeByPosition(p.position) === other) await board.popPiece(p.position, true);
            }
            return;
        }
        if (names.some(snitch)) {
            const both = names.every(snitch);
            const gold = names.filter((n) => n === 'special-snitch-gold').length;
            const count = both ? (gold === 2 ? 5 : gold === 1 ? 3 : 2) : gold ? 2 : 1;
            const flyer = gold ? 'special-snitch-gold' : 'special-snitch-green';
            const other = snitch(names[0]) ? b : a;
            const used = new Set<string>();
            for (let i = 0; i < count && active(); i++) {
                const target = best(used);
                if (!target) break;
                const p = target.position;
                used.add(`${p.row}:${p.column}`);
                if (!(await board.flySnitch(flyer, origin, p, epoch, both ? undefined : board.typesMap[other]))) return;
                if (!board.getTypeByPosition(p)) continue;
                await board.popPiece(p, true);
                if (!active()) return;
                if (!both) await this.match3.special.trigger(other, p);
            }
            return;
        }
        // Area combinations: two rockets create a cross; bomb/TNT plus rocket
        // creates parallel rows and columns; two area bonuses enlarge the radius.
        const positions = cells()
            .filter(({ position: p }) => {
                const dr = Math.abs(p.row - origin.row),
                    dc = Math.abs(p.column - origin.column);
                if (names.every(rocket)) return dr === 0 || dc === 0;
                if (names.some(rocket)) {
                    const width = names.includes('special-tnt') ? 2 : 1;
                    return dr <= width || dc <= width;
                }
                const radius = 2 + names.filter((n) => n === 'special-tnt').length;
                return dr <= radius && dc <= radius;
            })
            .map((p) => p.position);
        await clear(positions);
    }
}
