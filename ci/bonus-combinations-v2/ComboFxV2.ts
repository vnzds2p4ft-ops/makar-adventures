// Presentation only. The original combo handler owns targets, counts, reservations and damage.
const families = ['spear', 'bomb', 'tnt', 'coral', 'aqua', 'sphere'] as const;
export type ComboFamily = (typeof families)[number];
export type ComboMode = 'native' | 'ignition' | 'flight' | 'payload' | 'conversion';
const colours: Record<ComboFamily, number> = {
    spear: 0xffd26c,
    bomb: 0xffa345,
    tnt: 0xff6544,
    coral: 0xf3936f,
    aqua: 0x49c9bc,
    sphere: 0xc795ff,
};
const family = (name: string): ComboFamily | undefined =>
    (
        ({
            'special-row': 'spear',
            'special-column': 'spear',
            'special-blast': 'bomb',
            'special-tnt': 'tnt',
            'special-snitch-green': 'coral',
            'special-snitch-gold': 'aqua',
            'special-colour': 'sphere',
        }) as Record<string, ComboFamily>
    )[name];
type PairSpec = { mode: ComboMode; strength: number; life: number; count: number; scale: number };
const specs: Record<string, PairSpec> = {
    'spear-spear': { mode: 'native', strength: 1, life: 0, count: 4, scale: 1 },
    'spear-bomb': { mode: 'ignition', strength: 1, life: 160, count: 3, scale: 1.44 },
    'spear-tnt': { mode: 'ignition', strength: 1.16, life: 180, count: 5, scale: 1.49 },
    'bomb-bomb': { mode: 'native', strength: 1.05, life: 0, count: 0, scale: 1.46 },
    'bomb-tnt': { mode: 'native', strength: 1.12, life: 0, count: 0, scale: 1.49 },
    'tnt-tnt': { mode: 'native', strength: 1.21, life: 0, count: 0, scale: 1.51 },
    'coral-coral': { mode: 'flight', strength: 0.84, life: 146, count: 2, scale: 1.19 },
    'coral-aqua': { mode: 'flight', strength: 0.93, life: 158, count: 3, scale: 1.22 },
    'aqua-aqua': { mode: 'flight', strength: 1.08, life: 174, count: 5, scale: 1.25 },
    'spear-coral': { mode: 'payload', strength: 0.78, life: 140, count: 1, scale: 1.18 },
    'spear-aqua': { mode: 'payload', strength: 0.87, life: 150, count: 2, scale: 1.2 },
    'bomb-coral': { mode: 'payload', strength: 0.89, life: 152, count: 1, scale: 1.19 },
    'bomb-aqua': { mode: 'payload', strength: 0.98, life: 162, count: 2, scale: 1.21 },
    'tnt-coral': { mode: 'payload', strength: 1.0, life: 163, count: 1, scale: 1.21 },
    'tnt-aqua': { mode: 'payload', strength: 1.1, life: 173, count: 2, scale: 1.23 },
    'spear-sphere': { mode: 'conversion', strength: 0.8, life: 142, count: 0, scale: 1 },
    'bomb-sphere': { mode: 'conversion', strength: 0.89, life: 151, count: 0, scale: 1 },
    'tnt-sphere': { mode: 'conversion', strength: 1, life: 162, count: 0, scale: 1 },
    'coral-sphere': { mode: 'conversion', strength: 0.85, life: 148, count: 0, scale: 1 },
    'aqua-sphere': { mode: 'conversion', strength: 0.95, life: 158, count: 0, scale: 1 },
    'sphere-sphere': { mode: 'native', strength: 1.18, life: 0, count: 0, scale: 1.08 },
};
export function comboFxProfile(a: string, b: string) {
    const x = family(a),
        y = family(b);
    if (!x || !y) return;
    const [first, second] = [x, y].sort((p, q) => families.indexOf(p) - families.indexOf(q));
    const key = first + '-' + second,
        spec = specs[key];
    return { ...spec, key, first, second, colour: colours[first], accent: colours[second] };
}
export type ComboFxProfile = NonNullable<ReturnType<typeof comboFxProfile>>;
const unit = (t: number) => Math.max(0, Math.min(1, t));
export function comboMergeScale(p: ComboFxProfile, reduced: boolean) {
    return reduced ? Math.min(1.13, p.scale) : p.scale;
}
export function comboMergeLight(p: ComboFxProfile, reduced: boolean) {
    return { colour: p.accent, alpha: reduced ? 0.22 : Math.min(0.48, 0.25 + 0.15 * p.strength), extent: 1.12 };
}
export function comboCueBudget(p: ComboFxProfile, load: number, reduced: boolean) {
    return {
        life: reduced ? Math.round(p.life * 0.66) : p.life,
        glints:
            reduced || load >= 7
                ? 0
                : load >= 4
                  ? 3
                  : p.mode === 'ignition'
                    ? 8
                    : p.mode === 'flight'
                      ? Math.min(7, p.count + 2)
                      : 5,
        arcs: reduced || load >= 7 ? 0 : p.mode === 'ignition' ? 4 : 2,
    };
}
export function comboCuePose(p: ComboFxProfile, age: number, reduced: boolean, life: number) {
    const t = unit(age / Math.max(1, life)),
        expand = 1 - (1 - t) ** 2.2,
        fade = (1 - t) ** 1.8;
    const ignition = p.mode === 'ignition',
        convert = p.mode === 'conversion';
    return {
        t,
        fade,
        coreSize: (ignition ? 0.75 : 0.42) + (ignition ? 0.87 : 0.42) * expand,
        coreAlpha: Math.min(reduced ? 0.35 : ignition ? 0.89 : 0.67, p.strength * fade),
        radius: convert ? 0.67 - 0.27 * expand : 0.26 + (ignition ? 0.49 : 0.37) * expand,
        arcAlpha: reduced ? 0 : 0.74 * fade,
        arcWidth: ignition ? 0.052 : 0.036,
        arcSpan: ignition ? 0.36 : convert ? 1.08 : 1.25,
        rotation: ignition ? 0 : convert ? -expand * 0.74 : expand * 0.72,
    };
}
export function comboCueGlint(p: ComboFxProfile, age: number, life: number, index: number, count: number) {
    const t = unit(age / Math.max(1, life)),
        theta = (index * Math.PI * 2) / Math.max(1, count) + 0.32;
    const r = (p.mode === 'ignition' ? 0.3 : 0.34) + (p.mode === 'ignition' ? 0.53 : 0.34) * (1 - (1 - t) ** 2);
    return {
        x: Math.cos(theta) * r,
        y: Math.sin(theta) * r,
        alpha: (1 - t) ** 1.5 * 0.84,
        size: (0.026 + 0.009 * (index % 3)) * (1 - 0.55 * t),
        colour: index % 2 ? p.accent : p.colour,
    };
}
