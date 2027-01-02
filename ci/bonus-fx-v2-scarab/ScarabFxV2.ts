// Presentation only: the existing native atlas, trajectory clock and hit ownership remain authoritative.
import { FACE_AT, LOOK_LEFT, SEPARATE_END } from './ScarabV7Motion';
import type { ScarabPoint } from './ScarabV7Motion';
type Pose = {
    x: number;
    y: number;
    groundX: number;
    groundY: number;
    heading: number;
    height: number;
    scale: number;
    index: number;
    progress: number;
    contact: boolean;
    flipX: boolean;
};
type Bounds = { left: number; right: number; top: number; bottom: number };
export const scarabClamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = (v: number) => {
    const t = scarabClamp(v);
    return t * t * (3 - 2 * t);
};
export function scarabPalette(name: string) {
    return name.includes('gold')
        ? { colour: 0x49c9bc, core: 0xc9fff1, edge: 0x247a86 }
        : { colour: 0xf3936f, core: 0xffebc1, edge: 0xcf654d };
}
export function scarabFlightBudget(active: number, reduced: boolean) {
    return { wake: reduced || active >= 8 ? 0 : active >= 4 ? 3 : 6, cue: !reduced, glints: !reduced && active < 4 };
}
export function scarabPresentation(
    p: Pose,
    time: number,
    ageMs: number,
    attackAt: number,
    contactTime: number,
    tile: number,
    bounds: Bounds,
    grouped: boolean,
    reduced: boolean,
    target: ScarabPoint,
) {
    if (reduced) return { ...p, cue: 0, cargoOffset: 0.23 * (1 - p.progress), wake: 0 };
    const rise = smooth(time / (grouped ? FACE_AT : SEPARATE_END));
    const scale = p.scale * (1 - (grouped ? 0.14 : 0.2) * rise);
    const diving = time > attackAt && !p.contact;
    const u = scarabClamp((time - attackAt) / (contactTime - attackAt));
    // Very small banked arc during the approach, bounded by the board and zero at both ends.
    const arc = diving ? tile * 0.17 * Math.sin(Math.PI * u) ** 2 : 0;
    const dx = Math.cos(p.heading) * arc,
        dy = Math.sin(p.heading) * arc;
    const x = scarabClamp(p.x + dx, bounds.left, bounds.right),
        y = scarabClamp(p.y + dy, bounds.top, bounds.bottom);
    const bank = diving ? 0.16 * Math.sin(2 * Math.PI * u) : 0;
    // The old positive stagger freezes atlas frame 102. Cycle actual flight frames
    // on the active frame clock while waiting, rather than freezing the wings.
    const holding = !p.contact && Math.abs(time - attackAt) < 1e-7;
    const index = holding ? 103 + (Math.floor(Math.max(0, ageMs) / 16.667) % 11) : p.index;
    const cue = smooth((time - (LOOK_LEFT - 0.07)) / 0.16) * (1 - smooth((u - 0.77) / 0.23)) * 0.62;
    return {
        ...p,
        x: p.contact ? target.x : x,
        y: p.contact ? target.y : y,
        scale,
        heading: p.heading + bank,
        index,
        groundX: scarabClamp(p.groundX + dx, bounds.left, bounds.right),
        groundY: scarabClamp(p.groundY + dy, bounds.top, bounds.bottom),
        cue: p.contact ? 0 : cue,
        cargoOffset: p.contact ? 0 : 0.27 * (1 - smooth(u)) * scale,
        wake: diving ? smooth(u / 0.15) * (1 - smooth((u - 0.76) / 0.24)) : 0,
    };
}
export function scarabWakeSamples(time: number, attackAt: number, contactTime: number, count: number) {
    const length = Math.min(0.126, Math.max(0, time - attackAt));
    if (count <= 0 || length < 0.012 || time >= contactTime) return [];
    return Array.from({ length: count + 1 }, (_, i) => {
        const t = i / count;
        return { time: time - t * length, width: 0.105 * (1 - t) ** 0.8 + 0.013, alpha: 0.72 * (1 - t) ** 1.2 };
    });
}
export type ScarabBurstStyle = 'scarab-land' | 'scarab-launch' | 'scarab-clear';
export function scarabContactPose(style: ScarabBurstStyle, t: number, power: number, reduced: boolean) {
    t = scarabClamp(t);
    const fade = (1 - t) ** 1.7,
        wave = 1 - (1 - t) ** 2.5;
    const hit = style === 'scarab-land',
        clear = style === 'scarab-clear';
    return {
        wave,
        fade,
        glowSize: power * (hit ? 0.5 : clear ? 0.4 : 0.46) + power * (hit ? 0.74 : clear ? 0.43 : 0.56) * wave,
        glowAlpha: (reduced ? 0.44 : hit ? 0.94 : clear ? 0.62 : 0.81) * (1 - t) ** 2.7,
        ringSize: power * (0.28 + (hit ? 1.12 : clear ? 0.65 : 0.89) * wave),
        ringAlpha: clear ? 0 : (reduced ? 0.21 : hit ? 0.56 : 0.39) * fade,
        airSize: power * (0.6 + 0.65 * wave),
        airAlpha: 0,
        sparkRadius: wave * (hit ? 0.53 : clear ? 0.31 : 0.45),
        sparkOffset: 0.065,
        sparkRotation: 0.36 * wave,
    };
}
export function scarabContactSpec(style: ScarabBurstStyle) {
    return style === 'scarab-land'
        ? { power: 1, life: 178 }
        : style === 'scarab-clear'
          ? { power: 0.82, life: 132 }
          : { power: 0.95, life: 148 };
}
