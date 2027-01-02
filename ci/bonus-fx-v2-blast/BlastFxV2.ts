/** Cosmetic pressure, hot core, material sparks for the original V4 explosives.
 * Distances are in tiles. Gameplay remains on BOMB_WAVE_CELL_MS. */
import { BOMB_WAVE_CELL_MS, type StandaloneBlast } from './BombWaveMotion';
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : lo));
const styles = {
    bomb:       { rank: 1, core: 2.04, heat: 200, life: 296, lobes: 4, sparks: 11, shake: 0.85, push: 0.115 },
    tnt:        { rank: 2, core: 2.78, heat: 248, life: 340, lobes: 6, sparks: 16, shake: 1.35, push: 0.155 },
    'bomb-bomb':{ rank: 3, core: 3.05, heat: 262, life: 354, lobes: 6, sparks: 18, shake: 1.70, push: 0.165 },
    'bomb-tnt': { rank: 4, core: 3.42, heat: 280, life: 384, lobes: 7, sparks: 20, shake: 1.95, push: 0.175 },
    'tnt-tnt':  { rank: 5, core: 3.82, heat: 300, life: 418, lobes: 8, sparks: 24, shake: 2.15, push: 0.185 },
} as const;
export function focusedBlastPlan(kind: StandaloneBlast, extent: number, activeLayers: number, reduced: boolean) {
    const s = styles[kind], reach = Math.max(0, extent);
    const pressureEnd = reach * BOMB_WAVE_CELL_MS + 82;
    const busy = activeLayers >= 4, peak = activeLayers >= 8;
    return {
        ...s, reach, pressureEnd,
        duration: Math.max(reduced ? 170 : s.life, pressureEnd + 26),
        core: Math.min(s.core, Math.max(1.03, 1.08 + 1.18 * reach)),
        lobes: reduced || peak ? 0 : busy ? 3 : s.lobes,
        sparks: reduced || peak ? 0 : busy ? 6 : s.sparks,
        smoke: !reduced && !busy,
        reduced,
        secondBand: s.rank > 1 && !reduced && !peak,
        energy: peak ? .66 : busy ? .82 : 1,
    };
}
export type FocusedBlastPlan = ReturnType<typeof focusedBlastPlan>;
export function focusedBlastPose(age: number, tile: number, plan: FocusedBlastPlan) {
    const ms = Math.max(0, age);
    const burst = 1 - Math.exp(-ms / 35);
    const decay = (end: number, power: number) => clamp(1 - ms / end) ** power;
    const heatEnd=plan.reduced?105:plan.heat;
    const hold=plan.reduced?22:43+plan.rank*5;
    const heat = clamp(1 - Math.max(0, ms - hold) / (heatEnd - hold)) ** 1.3;
    const wave = Math.min(plan.reach + 0.22, Math.max(0.14, ms / BOMB_WAVE_CELL_MS));
    const pressure = clamp((plan.pressureEnd - ms) / 82);
    return {
        coreSize: tile * (0.95 + (plan.core - 0.95) * burst),
        coreAlpha: (plan.reduced ? 0.38 : 0.96) * plan.energy * heat,
        flashSize: tile * (0.85 + (plan.rank > 1 ? 0.36 : 0.25) * burst),
        flashAlpha: (plan.reduced ? .29 : .92) * decay(86, 1.8),
        haloSize: tile * (1.12 + (plan.core - .75) * burst),
        haloAlpha: (plan.reduced ? .12 : .50) * plan.energy * heat,
        shockRadius: tile * wave,
        shockAlpha: (plan.reduced ? .25 : .76) * pressure,
        shockWidth: tile * (.018 + .018 * pressure),
        secondRadius: tile * Math.max(0, wave - .35),
        secondAlpha: plan.secondBand && wave > .40 ? .29 * pressure : 0,
        smokeSize: tile * Math.min(plan.core + .25, .86 + plan.core * .62 * burst),
        smokeAlpha: plan.smoke ? .115 * Math.min(1, Math.max(0, ms - 82) / 65) * decay(Math.min(280, plan.duration), 1.25) : 0,
    };
}
/** Lobe sizes are based on the fire core, not the full damage diameter. */
export function focusedLobePose(age: number, tile: number, plan: FocusedBlastPlan, index: number) {
    const ms = Math.max(0, age), seed = .5 + .5 * Math.sin(index * 9.137 + plan.rank * 1.42);
    const theta = index / Math.max(1, plan.lobes) * Math.PI * 2 + (seed-.5)*.27;
    const grow = 1 - Math.exp(-ms / (33 + seed * 14)), curl = 1 - Math.exp(-ms / 125);
    const radius = tile * plan.core * (.12 + .16 * seed) * grow;
    const arc = theta + (seed-.5)*.35*curl;
    const span = tile * Math.min(plan.core * .58, .43 + plan.core * .30 * grow);
    const hold=39+plan.rank*4;
    const fade = clamp(1 - Math.max(0, ms-hold)/(plan.heat-hold)) ** 1.3;
    return { x:Math.cos(arc)*radius, y:Math.sin(arc)*radius-tile*.10*curl,
        width:span*(.83+.17*seed),height:span*(.95+.13*seed),rotation:arc+Math.PI*.5,
        alpha:Math.min(1,ms/22)*fade*(.75+.20*seed)*plan.energy };
}
/** Sparks travel on their own short ballistic arcs behind the pressure front. */
export function focusedEmberPose(age: number, tile: number, plan: FocusedBlastPlan, index: number) {
    const ms=Math.max(0,age), seed=.5+.5*Math.sin(index*12.9898+plan.rank*5.12);
    const angle=index*2.399963+plan.rank*.43;
    const life=Math.min(plan.duration, 210+plan.rank*22+seed*55), t=clamp(ms/life);
    const reach=Math.min(plan.reach+.15, .74+plan.rank*.33+seed*.72);
    const radial=Math.min(reach*(1-Math.exp(-ms/88)), Math.max(0,ms/BOMB_WAVE_CELL_MS));
    const x=Math.cos(angle)*tile*radial,y=Math.sin(angle)*tile*radial+tile*.26*t*t;
    const tail=tile*(.06+.12*seed)*(1-t);
    return { x,y,tailX:x-Math.cos(angle)*tail,tailY:y-Math.sin(angle)*tail,
        radius:tile*(.016+.016*seed)*(1-.45*t),alpha:Math.min(1,ms/14)*(1-t)**1.65*plan.energy };
}
export function blastNeighbourResponse(kind: StandaloneBlast, distanceToFootprint: number, distanceToOrigin: number, reduced: boolean) {
    const s=styles[kind], near=distanceToFootprint;
    return { amplitude: reduced || near>1.46 || near<=0 ? 0 : s.push*clamp(1-(near-1)*.75,.38,1),
        delay:Math.max(0,distanceToOrigin)*BOMB_WAVE_CELL_MS,
        shake:reduced?0:s.shake, shakeLife:128+s.rank*10 };
}
