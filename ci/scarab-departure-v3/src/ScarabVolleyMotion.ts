import type { ScarabPoint } from './ScarabV7Motion';

/** One spatial lane per native 3D scarab; no changes to reserved damage targets. */
export type ScarabStation = ScarabPoint & { scale: number; scanRadius: number; side: number; row: number; visualDelayMs?: number };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The measured V8 alpha silhouette fits a radius of 1.05 * tile * scale
 * even while turning. Reserve a little more for each beetle's local scan.
 * On a small field reduce the group's scale rather than stack models.
 * All positions are in the board's centered coordinates. */
export function scarabVolleySlots(
    origin: ScarabPoint,
    targets: ScarabPoint[],
    tile: number,
    width: number,
    height: number,
    reduced = false,
): (ScarabStation | undefined)[] {
    const count = targets.length;
    if (count < 2 || tile <= 0 || width <= 0 || height <= 0) return targets.map(() => undefined);
    const layout: number[][] =
        count === 2
            ? [[-0.5, 0], [0.5, 0]]
            : count === 3
              ? [[-0.5, 0.5], [0, -0.5], [0.5, 0.5]]
              : count === 4
                ? [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]
                : count === 5
                  ? [[-0.5, -1], [0.5, -1], [0, 0], [-0.5, 1], [0.5, 1]]
                  : Array.from({ length: count }, (_, i) => {
                        const columns = Math.ceil(Math.sqrt(count * width / height));
                        const rows = Math.ceil(count / columns);
                        return [i % columns - (columns - 1) / 2, Math.floor(i / columns) - (rows - 1) / 2];
                    });
    const minX = Math.min(...layout.map(([x]) => x)), maxX = Math.max(...layout.map(([x]) => x));
    const minY = Math.min(...layout.map(([, y]) => y)), maxY = Math.max(...layout.map(([, y]) => y));
    const margin = 1.20, pitch = 2.48;
    const scale = Math.min(
        reduced ? 1 : count === 2 ? 1.30 : 1.14,
        width / (tile * (2 * margin + pitch * (maxX - minX))),
        height / (tile * (2 * margin + pitch * (maxY - minY))),
    );
    const step = pitch * tile * scale, edge = margin * tile * scale;
    const x = clamp(origin.x, -width / 2 + edge - minX * step, width / 2 - edge - maxX * step);
    const y = clamp(origin.y - 1.1 * tile, -height / 2 + edge - minY * step, height / 2 - edge - maxY * step);
    // Assign the launch order to spatial lanes BEFORE the target permutation:
    // in a pair left = 0 ms, right = 110 ms, even if targets arrive reversed.
    const ranks = count === 3 ? [0, 2, 1] : layout.map((_, i) => i);
    const gap = count > 3 ? 95 : 110;
    const slots: ScarabStation[] = layout.map(([sx, sy], i) => ({
        x: x + sx * step,
        y: y + sy * step,
        scale,
        scanRadius: 0.115 * scale * tile,
        side: Math.sign(sx),
        row: Math.sign(sy),
        visualDelayMs: count <= 5 ? ranks[i] * gap : 0,
    }));
    // Assign the visual lanes to the existing targets; minimize crossing and
    // total travel. Search is bounded for the supported 2–5 combo sizes.
    if (count <= 5) {
        let best = slots.slice(), bestCost = Infinity;
        const assign = (chosen: ScarabStation[], remaining: ScarabStation[], cost: number) => {
            if (cost >= bestCost) return;
            if (!remaining.length) { best = chosen; bestCost = cost; return; }
            const target = targets[chosen.length];
            remaining.forEach((slot, i) => assign(
                [...chosen, slot],
                remaining.filter((_, j) => i !== j),
                cost + Math.hypot(slot.x - target.x, slot.y - target.y),
            ));
        };
        assign([], slots, 0);
        return best;
    }
    // Large chain reactions are rare; a greedy assignment avoids factorial work.
    const remaining = slots.slice();
    return targets.map((target) => {
        let closest = 0;
        for (let i = 1; i < remaining.length; i++)
            if (Math.hypot(remaining[i].x - target.x, remaining[i].y - target.y) <
                Math.hypot(remaining[closest].x - target.x, remaining[closest].y - target.y)) closest = i;
        return remaining.splice(closest, 1)[0];
    });
}
