import type { ObstacleKind } from '../match3/Campaign';
import type { FieldObstacleKind } from '../match3/ObstacleField2508';
import { Graphics, type Container } from 'pixi.js';

type Kind = ObstacleKind | FieldObstacleKind;
type Point = Readonly<{ x: number; y: number }>;
type Material = 'glass' | 'wood' | 'stone' | 'plant' | 'metal' | 'honey' | 'shell' | 'sand' | 'water' | 'magic';
export const obstacleMaterials: Readonly<Record<Kind, Material>> = {
    ice: 'glass',
    iceV2: 'glass',
    iceGuardian: 'glass',
    magicCrystal: 'glass',
    stormCrystal: 'glass',
    regeneratingCrystal: 'glass',
    prismCrystal: 'glass',
    frostTotem: 'glass',
    crate: 'wood',
    coconut: 'wood',
    chest: 'wood',
    gemChest: 'wood',
    dinoCage: 'wood',
    stone: 'stone',
    layered: 'stone',
    hidden: 'stone',
    idol: 'stone',
    rayIdol: 'stone',
    ancientAltar: 'stone',
    ancientStatue: 'stone',
    ancientGolem: 'stone',
    sarcophagus: 'stone',
    platform: 'stone',
    movingGuardian: 'stone',
    vine: 'plant',
    vegetation: 'plant',
    flower: 'plant',
    moss: 'plant',
    seeds: 'plant',
    fruitVine: 'plant',
    glowingMushrooms: 'plant',
    chameleon: 'plant',
    parrot: 'plant',
    seekerBird: 'plant',
    lock: 'metal',
    colorLock: 'metal',
    key: 'metal',
    chain: 'metal',
    reinforcedChain: 'metal',
    generator: 'metal',
    phoenixEater: 'metal',
    gear: 'metal',
    treasury: 'metal',
    treasuryKey: 'metal',
    rotatingDisc: 'metal',
    movingPlatform: 'metal',
    magicTrap: 'metal',
    honey: 'honey',
    magma: 'honey',
    shell: 'shell',
    pearlShell: 'shell',
    dinoEgg: 'shell',
    turtle: 'shell',
    sealedAmphora: 'shell',
    storyItem: 'shell',
    sand: 'sand',
    sandVortex: 'sand',
    sandAmphora: 'sand',
    sandAmphoraFill: 'sand',
    sandWorm: 'sand',
    magicWater: 'water',
    fountain: 'water',
    waterAltar: 'water',
    portal: 'magic',
    ball: 'magic',
    atlantisHeart: 'magic',
    windTotem: 'magic',
    shockTotem: 'magic',
    pairedRune: 'magic',
    lightningOrb: 'magic',
    magicBarrier: 'magic',
    magicVortex: 'magic',
};
type Profile = { dark: number; body: number; light: number; gravity: number; reach: number; duration: number };
const profiles: Readonly<Record<Material, Profile>> = {
    glass: { dark: 0x297eaa, body: 0x80d2e7, light: 0xe1f9ff, gravity: 0.19, reach: 0.35, duration: 230 },
    wood: { dark: 0x8b512c, body: 0xc58c54, light: 0xf3cf93, gravity: 0.36, reach: 0.29, duration: 245 },
    stone: { dark: 0x5e7078, body: 0x99a3a1, light: 0xe1dac2, gravity: 0.42, reach: 0.22, duration: 240 },
    plant: { dark: 0x447139, body: 0x83ad50, light: 0xd1e79b, gravity: 0.24, reach: 0.28, duration: 260 },
    metal: { dark: 0x786247, body: 0xc5a56b, light: 0xffe3a3, gravity: 0.36, reach: 0.27, duration: 225 },
    honey: { dark: 0xa96a20, body: 0xe3a13a, light: 0xffdf84, gravity: 0.18, reach: 0.17, duration: 260 },
    shell: { dark: 0xa38b8b, body: 0xe7c5b6, light: 0xfff1dc, gravity: 0.35, reach: 0.27, duration: 230 },
    sand: { dark: 0xa77a45, body: 0xd6ac6f, light: 0xf4dfab, gravity: 0.12, reach: 0.32, duration: 245 },
    water: { dark: 0x238baf, body: 0x72d6df, light: 0xd5fbff, gravity: 0.22, reach: 0.28, duration: 235 },
    magic: { dark: 0x705998, body: 0xb8a1e6, light: 0xf3e2ff, gravity: 0.04, reach: 0.28, duration: 215 },
};
export const obstacleFxLimits = { active: 24, detail: 10, finalFragments: 6, partialFragments: 3 } as const;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
export function confirmedObstacleFx(change: { action: string; before: number; after: number }) {
    return change.after < change.before && ['damage', 'collect', 'reveal', 'refract'].includes(change.action);
}
export function obstacleFxPlan(kind: Kind, destroyed: boolean, reduced: boolean, detail: boolean) {
    const material = obstacleMaterials[kind],
        profile = profiles[material];
    return {
        material,
        profile,
        duration: reduced ? 100 : destroyed ? profile.duration : Math.round(profile.duration * 0.66),
        count: reduced || !detail ? 0 : destroyed ? obstacleFxLimits.finalFragments : obstacleFxLimits.partialFragments,
        strength: destroyed ? 0.86 : 0.58,
    };
}
export function obstacleFxPose(
    index: number,
    count: number,
    t: number,
    profile: Profile,
    direction: Point,
    destroyed: boolean,
) {
    const f = clamp(t),
        theta = index * 2.399963 + 0.4 / (count || 1),
        travel = 1 - (1 - f) * (1 - f);
    const spread = profile.reach * (destroyed ? 1 : 0.52);
    const radius = 0.16 + spread * travel;
    return {
        x: Math.cos(theta) * radius + direction.x * travel * 0.09,
        y: Math.sin(theta) * radius + direction.y * travel * 0.09 + profile.gravity * f * f * 0.44,
        rotation: theta + (index % 2 ? 1 : -1) * f * 0.95,
        size: (destroyed ? 0.053 : 0.039) * (1 + (index % 3) * 0.25) * (1 - 0.36 * f),
        alpha: Math.min(1, (1 - f) * 2.4),
    };
}
type Impact = {
    art: Graphics;
    key: string;
    kind: Kind;
    destroyed: boolean;
    point: Point;
    tile: number;
    direction: Point;
    elapsed: number;
    reduced: boolean;
    detail: boolean;
};
/** All positions are board-local. Never owns pieces, moves, promises, timers or input. */
export class ObstacleMaterialFx {
    private readonly active: Impact[] = [];
    private readonly pool: Graphics[] = [];
    constructor(private readonly parent: Container) {}
    private key(point: Point, kind: Kind) {
        return kind + ':' + point.x + ':' + point.y;
    }
    impact(
        point: Point,
        tile: number,
        kind: Kind,
        destroyed: boolean,
        reduced: boolean,
        direction: Point = { x: 0, y: 0 },
    ) {
        if (!Number.isFinite(point.x + point.y + tile) || tile <= 0) return;
        const key = this.key(point, kind);
        const previous = this.active.find((a) => a.key === key && a.elapsed === 0);
        if (previous) {
            previous.destroyed = destroyed;
            previous.direction = direction;
            this.draw(previous);
            return;
        }
        const old = this.active.length >= obstacleFxLimits.active ? this.active.shift() : undefined;
        const art = old?.art ?? this.pool.pop() ?? new Graphics();
        art.eventMode = 'none';
        art.visible = true;
        art.position.set(point.x, point.y);
        this.parent.addChild(art);
        const impact = { art, key, kind, destroyed, point, tile, direction, elapsed: 0, reduced, detail: false };
        this.active.push(impact);
        this.draw(impact);
    }
    /** Upgrade a confirmed contact only. Authored sequences leave the contact alone. */
    debris(point: Point, kind: Kind) {
        const impact = this.active.find((a) => a.key === this.key(point, kind) && a.elapsed === 0);
        if (!impact) return false;
        impact.detail = impact.detail || this.active.filter((a) => a.detail).length < obstacleFxLimits.detail;
        this.draw(impact);
        return true;
    }
    private edge(art: Graphics, radius: number, angle: number, half: number) {
        for (let i = 0; i <= 4; i++) {
            const a = angle - half + (i * half) / 2;
            const x = Math.cos(a) * radius,
                y = Math.sin(a) * radius;
            if (i === 0) art.moveTo(x, y);
            else art.lineTo(x, y);
        }
        return art;
    }
    private draw(a: Impact) {
        const { art, tile: s, direction: d } = a,
            {
                material,
                profile: p,
                duration,
                count,
                strength,
            } = obstacleFxPlan(a.kind, a.destroyed, a.reduced, a.detail);
        const t = clamp(a.elapsed / duration),
            fade = (1 - t) * strength;
        art.clear();
        if (fade <= 0) return;
        // Two short edge glints, never a white square or a full-cell overlay.
        const angle = d.x || d.y ? Math.atan2(-d.y, -d.x) : -Math.PI * 0.75;
        const radius = s * (0.3 + (a.reduced ? 0 : 0.09 * t));
        for (let i = 0; i < 2; i++) {
            const start = angle + i * Math.PI;
            this.edge(art, radius, start, 0.38).stroke({
                width: s * 0.045,
                color: p.dark,
                alpha: fade * 0.38,
                cap: 'round',
            });
            this.edge(art, radius, start, 0.32).stroke({
                width: s * 0.026,
                color: p.light,
                alpha: fade,
                cap: 'round',
            });
        }
        for (let i = 0; i < count; i++) {
            const q = obstacleFxPose(i, count, t, p, d, a.destroyed),
                x = q.x * s,
                y = q.y * s,
                r = q.size * s,
                alpha = q.alpha * strength;
            const c = Math.cos(q.rotation),
                n = Math.sin(q.rotation);
            const poly = (points: number[]) =>
                points.map((v, j) => (j % 2 ? y + points[j - 1] * n + v * c : x + v * c - points[j + 1] * n));
            if (material === 'water' || material === 'honey' || material === 'sand') {
                art.ellipse(
                    x,
                    y,
                    r * (material === 'sand' ? 0.85 : 1.1),
                    r * (material === 'honey' ? 1.25 : 0.74),
                ).fill({ color: p.body, alpha });
                if (material !== 'sand')
                    art.circle(x - r * 0.25, y - r * 0.28, r * 0.28).fill({ color: p.light, alpha: alpha * 0.8 });
            } else if (material === 'plant') {
                art.poly(poly([-r * 1.8, 0, 0, -r * 0.65, r * 1.8, 0, 0, r * 0.65])).fill({ color: p.body, alpha });
                art.poly(poly([-r * 1.5, 0, -r * 0.15, -r * 0.62, r * 1.5, 0])).fill({
                    color: p.light,
                    alpha: alpha * 0.8,
                });
            } else if (material === 'metal') {
                art.poly(poly([-r * 1.25, -r * 0.7, r * 0.95, -r * 0.7, r * 1.25, r * 0.55, -r * 0.95, r * 0.75])).fill(
                    { color: p.dark, alpha },
                );
                art.poly(poly([-r * 1.25, -r * 0.7, r * 0.95, -r * 0.7, r * 0.7, -r * 0.22, -r * 0.9, -r * 0.18])).fill(
                    { color: p.light, alpha },
                );
            } else {
                const elongation = material === 'wood' ? 1.8 : material === 'glass' ? 1.35 : 1;
                art.poly(
                    poly([-r * elongation, -r * 0.52, r * 0.3, -r, r * elongation, r * 0.58, -r * 0.42, r * 0.82]),
                ).fill({ color: p.body, alpha });
                art.poly(poly([-r * elongation, -r * 0.52, r * 0.3, -r, r * 0.2, r * 0.17])).fill({
                    color: p.light,
                    alpha: alpha * 0.85,
                });
                art.poly(poly([-r * 0.42, r * 0.82, r * 0.2, r * 0.17, r * elongation, r * 0.58])).fill({
                    color: p.dark,
                    alpha: alpha * 0.7,
                });
            }
        }
    }
    tick(dt: number, reduced: boolean) {
        const delta = Number.isFinite(dt) ? Math.max(0, dt) : 0;
        if (!delta) return;
        for (let i = this.active.length - 1; i >= 0; i--) {
            const a = this.active[i];
            a.elapsed += delta;
            a.reduced = a.reduced || reduced;
            if (a.elapsed >= obstacleFxPlan(a.kind, a.destroyed, a.reduced, a.detail).duration) {
                this.parent.removeChild(a.art);
                a.art.clear();
                this.pool.push(a.art);
                this.active.splice(i, 1);
            } else this.draw(a);
        }
    }
    clear() {
        for (const a of this.active) a.art.destroy();
        for (const art of this.pool) art.destroy();
        this.active.length = this.pool.length = 0;
    }
}
