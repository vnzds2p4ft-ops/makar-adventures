import type { Match3Position, Match3Type } from './Match3Utility';

export type FinaleCharge = Readonly<{ cell: Match3Position; type: Match3Type; virtual: boolean }>;
export type FinaleHooks = {
    active: () => boolean;
    wait: (ms: number) => Promise<boolean>;
    countdown: (remaining: number) => void;
    launch: (charge: FinaleCharge) => Promise<boolean>;
    specials: () => Match3Position[];
    playable: (p: Match3Position) => boolean;
    activate: (p: Match3Position) => Promise<void>;
    held?: (p: Match3Position) => boolean;
    activateHeld?: (p: Match3Position) => Promise<void>;
    detonate: (charge: FinaleCharge) => Promise<void>;
    settle: () => Promise<void>;
};
const same = (a: Match3Position, b: Match3Position) => a.row === b.row && a.column === b.column;
const key = (p: Match3Position) => p.row + ':' + p.column;
const order = ['special-blast', 'special-row', 'special-column', 'special-blast', 'special-tnt'];

/** Every leftover move gets a charge; prefer distinct ordinary exposed chips.
 * A very crowded board uses virtual overflow charges instead of overwriting
 * blockers, holes, existing bonuses or another just-placed bonus. */
export function planVictoryCharges(
    moves: number,
    eligible: readonly Match3Position[],
    activeCells: readonly Match3Position[],
    types: Readonly<Record<number, string>>,
    available: readonly Match3Type[],
    random = Math.random,
): FinaleCharge[] {
    const count = Number.isFinite(moves) ? Math.max(0, Math.floor(moves)) : 0;
    const pool = [...new Map(eligible.filter(p => activeCells.some(c => same(c,p))).map(p => [key(p),p])).values()];
    const anchors = [...new Map(activeCells.map(p => [key(p),p])).values()];
    // Fisher–Yates on a copy, spreading the finale across the live board.
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.max(0,Math.min(i,Math.floor(random() * (i+1))));
        [pool[i],pool[j]] = [pool[j],pool[i]];
    }
    const weighted = order.map(n => available.find(t => types[t] === n)).filter((t): t is Match3Type => t !== undefined);
    const palette = weighted.length ? weighted : [...available];
    if (!palette.length || !anchors.length) return [];
    return Array.from({length:count},(_,i) => ({
        cell: {...(pool[i] ?? anchors[(i-pool.length)%anchors.length])},
        type: palette[i%palette.length],
        virtual: i >= pool.length,
    }));
}

/** One winning attempt, two strictly ordered phases. No match scanner,
 * special formation, move event, or repeated refill belongs to this runner. */
export async function runVictoryFinale26(h: FinaleHooks, moves: number, charges: readonly FinaleCharge[]) {
    const count = Number.isFinite(moves) ? Math.max(0, Math.floor(moves)) : 0;
    if (!h.active()) return;
    const flights: Promise<boolean>[] = [];
    let cancelled = false;
    // Space the individual countdown pulses; adapt only for unusually large
    // surpluses so the victory sequence doesn't become a long cutscene.
    const launchGap = count <= 8 ? 225 : count <= 16 ? 175 : Math.max(82, Math.floor(2800 / count));
    for (let i = 0; i < count && h.active(); i++) {
        h.countdown(count-i-1);
        const charge = charges[i];
        if (charge) flights.push(Promise.resolve().then(() => h.active() ? h.launch(charge) : false).catch(() => false));
        if (i+1<count && !(await h.wait(launchGap))) { cancelled = true; break; }
    }
    const landed = await Promise.all(flights);
    if (cancelled || !h.active()) return;
    // A readable beat after the last flash: all the bonuses are on the board
    // before any of them start charging.
    if (count && !(await h.wait(340))) return;
    if (!h.active()) return;
    const overflow = charges.filter((c,i)=>c.virtual || !landed[i]);
    const issued = new Set<string>();
    let fired = 0;
    let extra = 0;
    // Launch existing and newly formed specials in one overlapping volley.
    // Synchronously reserving cells inside popPiece makes chained hits safe.
    // Very crowded boards use bounded volleys to preserve mobile stability.
    const drain = async (includeOverflow: boolean) => {
        while (!cancelled && h.active()) {
            const pending = h.specials().filter(p=>!issued.has(key(p)) && h.playable(p)).slice(0,16);
            const extras = includeOverflow ? overflow.slice(extra,extra+16-pending.length) : [];
            if (!pending.length && !extras.length) break;
            const actions: (() => Promise<void>)[] = pending.map(p=>async()=>{
                if (h.active() && h.playable(p) && !issued.has(key(p))) {
                    issued.add(key(p)); fired++;
                    await h.activate(p);
                }
            });
            actions.push(...extras.map(charge=>async()=>{
                if (h.active()) { fired++; await h.detonate(charge); }
            }));
            extra += extras.length;
            const waves: Promise<void>[]=[];
            for(let i=0;i<actions.length;i++){
                if (!h.active()) { cancelled=true; break; }
                waves.push(actions[i]());
                if ((i+1)%4===0 && i+1<actions.length && !(await h.wait(30))) {
                    cancelled=true; break;
                }
            }
            // Start the entire volley before waiting for any long explosion.
            await Promise.allSettled(waves);
        }
    };
    await drain(true);
    // Waves can free blocked bonuses. Release held leftovers without
    // destroying the blocker or running ordinary match processing.
    while (!cancelled && h.active() && h.held && h.activateHeld) {
        const next = h.specials().find(p => !issued.has(key(p)) && h.held!(p));
        if (!next) break;
        issued.add(key(next)); fired++;
        await Promise.allSettled([h.activateHeld(next)]);
        await drain(false);
    }
    if (fired && !cancelled && h.active()) await h.settle();
}
