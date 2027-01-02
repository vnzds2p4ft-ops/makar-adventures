/** Visual-only priority. None of these values owns grid cells or changes time. */
export type SecondaryVisual = 'fragment' | 'glint' | 'ring' | 'obstacle';
type FocusItem = { focusGain?: number };
type OptionalParticle = { secondary?: boolean; smoke?: boolean; radial?: boolean; age: number; life: number };
const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const loadValue = (n: number) => Math.max(0, Number.isFinite(n) ? n : 0);
const floor: Record<SecondaryVisual, number> = { fragment: 0.63, glint: 0.32, ring: 0.45, obstacle: 0.52 };
/** A single match stays at its original strength. Crowded boards keep essential
 * contacts, rays, bonus bodies and goal feedback at their existing strength. */
export function secondaryGain(kind: SecondaryVisual, load: number) {
    const t = clamp((loadValue(load) - 5) / 21),
        k = t * t * (3 - 2 * t);
    return 1 - (1 - floor[kind]) * k;
}
export function combinedVisualLoad(
    base: number,
    fragments: number,
    combo: number,
    sphereWave: number,
    obstacles: number,
) {
    return Math.min(
        80,
        loadValue(base) +
            Math.min(16, loadValue(fragments) / 9) +
            loadValue(combo) +
            loadValue(sphereWave) +
            loadValue(obstacles),
    );
}
/** Temporary cosmetic coverage occupies only actual authored board cells;
 * dynamic treasure release does not redraw the mask or alter its geometry. */
export function focusMaskRuns(rows: number, columns: number, tile: number, mask?: readonly string[]) {
    if (
        !Number.isInteger(rows) ||
        !Number.isInteger(columns) ||
        rows <= 0 ||
        columns <= 0 ||
        !Number.isFinite(tile) ||
        tile <= 0
    )
        return [];
    const runs: { x: number; y: number; width: number; height: number }[] = [];
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; ) {
            if (mask?.[r]?.[c] === '0') {
                c++;
                continue;
            }
            const first = c++;
            while (c < columns && mask?.[r]?.[c] !== '0') c++;
            runs.push({
                x: (first - columns / 2) * tile,
                y: (r - rows / 2) * tile,
                width: (c - first) * tile,
                height: tile,
            });
        }
    return runs;
}
/** Secondary requests cannot evict a primary flash/pressure front. Primary
 * requests reclaim a decorative particle first, then an already fading tail. */
export function visualEviction(items: readonly OptionalParticle[], secondary: boolean, replacePrimary = false) {
    let candidate = -1,
        oldest = -Infinity;
    for (let i = 0; i < items.length; i++) {
        const v = items[i];
        if (v.radial || !(v.secondary || v.smoke)) continue;
        if (v.age > oldest) {
            oldest = v.age;
            candidate = i;
        }
    }
    if (candidate >= 0 || secondary) return candidate;
    let progress = -1;
    for (let i = 0; i < items.length; i++) {
        const v = items[i];
        if (v.radial) continue;
        const p = v.age / Math.max(1, v.life);
        if ((replacePrimary || p >= 0.62) && p > progress) {
            candidate = i;
            progress = p;
        }
    }
    return candidate;
}
export class VisualFocusV2 {
    private weight = 0;
    get load() {
        return this.weight;
    }
    update(base: number, fragments: number, combo: number, sphereWave: number, obstacles: number) {
        this.weight = combinedVisualLoad(base, fragments, combo, sphereWave, obstacles);
        return this.weight;
    }
    /** No rebound in an old particle as other effects expire. */
    retain(item: FocusItem, kind: SecondaryVisual, load = this.weight) {
        item.focusGain = Math.min(item.focusGain ?? 1, secondaryGain(kind, load));
        return item.focusGain;
    }
    gain(kind: SecondaryVisual) {
        return secondaryGain(kind, this.weight);
    }
    eviction(items: readonly OptionalParticle[], secondary: boolean, replacePrimary = false) {
        return visualEviction(items, secondary, replacePrimary);
    }
    shake(power: number, live: boolean, reduced: boolean) {
        return live || reduced ? 0 : Math.max(0, power);
    }
    clear() {
        this.weight = 0;
    }
}
