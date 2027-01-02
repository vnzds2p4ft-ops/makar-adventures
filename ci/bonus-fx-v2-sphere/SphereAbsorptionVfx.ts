// MAKAR_BONUS_FX_V2_SPHERE
import { atmosphereAlpha, atmosphereLoad, atmosphereTints } from './EffectHarmony248';
import { energySprite } from './BonusEnergyVfx';
import { approvedBonusAlias } from './BonusArt214';
import { Cache, Container, Graphics, Sprite, Texture } from 'pixi.js';
import {
    sphereCoreScale,
    sphereCoreDimensions,
    sphereChargePeak,
    sphereReleasePose,
    SPHERE_PEAK_MS,
    SPHERE_COLLAPSE_MS,
} from './SphereAbsorptionMotion';
import { sphereIntakePacket, sphereMixColour, spherePeakScale, sphereCollapseFlash } from './SphereArcMotion';
import {
    sphereRayBudget,
    sphereRayPalette,
    sphereRayPose,
    sphereRayNoise,
    sphereChargeLighting,
    sphereReleaseLighting,
    type SphereRayMode,
} from './SphereFxV2';

type Point = { x: number; y: number };
type Orb = {
    point: Point;
    tile: number;
    shadow: Sprite;
    halo: Sprite;
    root: Container;
    coreAxis: Container;
    core: Sprite;
    lower?: Sprite;
    plasma?: Sprite;
    spin: number;
    ring: Sprite;
    back: Sprite;
    base: number;
    ringBase: number;
    split: boolean;
    ringAngle: number;
    drop: number;
    hits: number;
    hitFlash: number;
    colour: number;
    lightColour: number;
    reduced: boolean;
    releaseFrom: number;
    scale: number;
    release: number;
    epoch: number;
};
type SphereArc = {
    g: Graphics;
    source: Point;
    target: Point;
    tile: number;
    colour: number;
    age: number;
    life: number;
    epoch: number;
    travel: number;
    rayLife: number;
    mode: SphereRayMode;
    confirmed: boolean;
    confirmedAt?: number;
    palette: readonly (readonly [number, number, number])[];
    dx: number;
    dy: number;
    nx: number;
    ny: number;
    n: number;
    path: { x: number; y: number; baseX: number; baseY: number; envelope: number }[];
};
/** Original jewel textures, independent growing core and falling ring.
 * Shared atlas textures and bounded presentation objects: no gameplay mutations. */
export class SphereAbsorptionVfx {
    private readonly active = new Map<string, Orb>();
    private readonly arcs: SphereArc[] = [];
    private readonly idleArcs: Graphics[] = [];
    private readonly clouds: {
        root: Container;
        parts: Sprite[];
        point: Point;
        tile: number;
        extent: number;
        strength: number;
        atmosphereLoad: number;
        age: number;
        life: number;
        epoch: number;
    }[] = [];
    private readonly idleClouds: { root: Container; parts: Sprite[] }[] = [];
    get atmosphereWeight() {
        return this.clouds.length * 3 + this.active.size + this.arcs.length / 4;
    }
    lightning(
        source: Point,
        target: Point,
        tile: number,
        colour: number,
        life: number,
        epoch: number,
        travel?: number,
        mode: SphereRayMode = travel === undefined ? 'convert' : 'absorb',
    ) {
        if (this.arcs.length >= 12) return false;
        const g = this.idleArcs.pop() ?? new Graphics();
        g.eventMode = 'none';
        this.layer.addChild(g);
        const dx = target.x - source.x,
            dy = target.y - source.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const n = Math.max(4, Math.min(16, Math.ceil((len / tile) * 3.2)));
        const duration = Math.max(90, life),
            flight = Math.min(duration, Math.max(1, travel ?? duration - 75));
        const path = Array.from({ length: n + 1 }, (_, i) => {
            const u = i / n;
            return {
                x: 0,
                y: 0,
                baseX: source.x + dx * u,
                baseY: source.y + dy * u,
                envelope: Math.sin(u * Math.PI) * tile * Math.min(0.19, (len / tile) * 0.13),
            };
        });
        this.arcs.push({
            g,
            source: { ...source },
            target: { ...target },
            tile,
            colour,
            age: 0,
            life: duration,
            rayLife: duration,
            epoch,
            travel: flight,
            mode,
            confirmed: false,
            palette: sphereRayPalette(colour, mode),
            dx,
            dy,
            nx: -dy / len,
            ny: dx / len,
            n,
            path,
        });
        this.drawArc(this.arcs[this.arcs.length - 1]);
        return true;
    }
    private drawArc(a: SphereArc) {
        const { g, source: s, target: t, tile, age, life, travel, n, path, nx, ny, dx, dy } = a;
        const budget = sphereRayBudget(this.arcs.length);
        for (let i = 0; i <= n; i++) {
            const q = path[i],
                noise = sphereRayNoise(i, age, q.envelope);
            q.x = q.baseX + nx * noise;
            q.y = q.baseY + ny * noise;
        }
        const pose = sphereRayPose(age, travel, a.rayLife, a.mode);
        const tip = pose.tip * n,
            index = Math.min(n - 1, Math.floor(tip));
        const end = {
            x: path[index].x + (path[index + 1].x - path[index].x) * (tip - index),
            y: path[index].y + (path[index + 1].y - path[index].y) * (tip - index),
        };
        g.clear();
        if (tip > 0.001 && pose.alpha > 0.001) {
            // Bright compact plasma inside a coloured translucent penumbra. Segments
            // follow actual flight, while the small branches never reach another cell.
            const palette =
                budget.layers === 5
                    ? a.palette
                    : budget.layers === 3
                      ? [a.palette[0], a.palette[2], a.palette[4]]
                      : [a.palette[2], a.palette[4]];
            for (const [color, width, opacity] of palette) {
                g.moveTo(s.x, s.y);
                for (let i = 1; i <= index; i++) g.lineTo(path[i].x, path[i].y);
                g.lineTo(end.x, end.y).stroke({
                    color,
                    width: tile * width * pose.width,
                    alpha: opacity * pose.alpha,
                    cap: 'round',
                    join: 'round',
                });
            }
            for (let i = 2, count = 0; i < index && count < budget.branches; i += 4, count++) {
                const q = path[i],
                    v = (count % 2 ? 1 : -1) * tile * (0.16 + 0.105 * Math.sin(age * 0.024 + i));
                g.moveTo(q.x, q.y)
                    .lineTo(q.x + nx * v * 0.5 + (dx / n) * 0.28, q.y + ny * v * 0.5 + (dy / n) * 0.28)
                    .lineTo(q.x + nx * v + (dx / n) * 0.64, q.y + ny * v + (dy / n) * 0.64)
                    .stroke({
                        color: 0xded1ff,
                        width: tile * 0.028,
                        alpha: 0.54 * pose.alpha,
                        cap: 'round',
                        join: 'round',
                    });
            }
            g.circle(end.x, end.y, tile * 0.087).fill({ color: a.colour, alpha: 0.48 * pose.tipLight });
            g.circle(end.x, end.y, tile * 0.041).fill({ color: 0xfffaed, alpha: 0.95 * pose.tipLight });
            if (pose.targetLight > 0) {
                g.circle(t.x, t.y, tile * 0.21).fill({ color: a.colour, alpha: 0.17 * pose.targetLight });
                g.circle(t.x, t.y, tile * 0.095).fill({ color: 0xfff8ed, alpha: 0.47 * pose.targetLight });
            }
        }
        // Confirmed packets start when the real destruction callback arrives, not
        // merely when the outgoing ray reaches a protected or surviving chip.
        if (a.mode === 'absorb' && a.confirmedAt !== undefined) {
            for (let i = 0; i < budget.packets; i++) {
                const packet = sphereIntakePacket(age, a.confirmedAt, life, i);
                if (packet.alpha <= 0.001) continue;
                const at = packet.u * n,
                    j = Math.min(n - 1, Math.floor(at)),
                    k = at - j,
                    q = path[j],
                    next = path[j + 1];
                const x = q.x + (next.x - q.x) * k,
                    y = q.y + (next.y - q.y) * k,
                    r = tile * packet.radius * 0.82;
                g.circle(x, y, r * 1.9).fill({ color: a.colour, alpha: packet.alpha * 0.22 });
                g.circle(x, y, r).fill({ color: a.colour, alpha: packet.alpha * 0.91 });
                g.circle(x - r * 0.19, y - r * 0.19, r * 0.43).fill({ color: 0xfff9f3, alpha: packet.alpha });
            }
        }
    }
    smokeRing(point: Point, tile: number, extent: number, life: number, epoch: number, strength = 1) {
        if (this.clouds.length >= 4) return;
        const cached = this.idleClouds.pop();
        const root = cached?.root ?? new Container();
        root.eventMode = 'none';
        root.position.set(point.x, point.y);
        const parts =
            cached?.parts ??
            Array.from({ length: 16 }, (_, i) => {
                const s = energySprite('smoke');
                s.anchor.set(0.5);
                s.tint = i % 3 === 0 ? atmosphereTints.sphereAccent : atmosphereTints.sphere;
                root.addChild(s);
                return s;
            });
        // Pool keeps only detached roots with shared atlas textures. Every
        // borrowed part starts invisible and at the new origin.
        for (const part of parts) {
            part.position.set(0, 0);
            part.rotation = 0;
            part.width = part.height = tile * 0.78;
            part.alpha = 0;
        }
        this.layer.addChild(root);
        this.clouds.push({
            root,
            parts,
            point: { ...point },
            tile,
            extent,
            strength,
            age: 0,
            life,
            epoch,
            atmosphereLoad: 1,
        });
    }
    constructor(private readonly layer: Container) {}
    private key(p: { row: number; column: number }) {
        return p.row + ':' + p.column;
    }
    begin(
        p: { row: number; column: number },
        point: Point,
        tile: number,
        bottom: number,
        epoch: number,
        reduced = false,
        artSize = tile * 1.05,
    ) {
        if (this.active.size >= 6) return false;
        const key = this.key(p);
        this.remove(key);
        const root = new Container();
        root.eventMode = 'none';
        root.position.set(point.x, point.y);
        const approved = approvedBonusAlias('special-colour');
        const split =
            !!approved &&
            Cache.has('ac-sphere-core') &&
            Cache.has('ac-sphere-ring') &&
            Cache.has('ac-sphere-ring-back');
        const polar = split && Cache.has('ac-sphere-upper') && Cache.has('ac-sphere-lower');
        const coreTexture = Texture.from(
            polar ? 'ac-sphere-upper' : split ? 'ac-sphere-core' : (approved ?? 'special-colour'),
        );
        if (!coreTexture || coreTexture === Texture.EMPTY || !coreTexture.width) return false;
        const core = new Sprite(coreTexture),
            lower = polar ? new Sprite(Texture.from('ac-sphere-lower')) : undefined;
        const base = artSize,
            ringBase = base,
            ringAngle = 0;
        for (const part of [core, lower])
            if (part) {
                part.anchor.set(0.5);
                part.width = part.height = base;
            }
        const ring = new Sprite(split ? Texture.from('ac-sphere-ring') : coreTexture),
            back = new Sprite(split ? Texture.from('ac-sphere-ring-back') : coreTexture);
        for (const part of [ring, back]) {
            part.anchor.set(0.5);
            part.width = part.height = ringBase;
        }
        back.visible = split;
        ring.visible = split;
        const coreAxis = new Container();
        coreAxis.addChild(core);
        if (lower) coreAxis.addChild(lower);
        const plasma = energySprite('plasma', 0xc88afe);
        plasma.width = plasma.height = base;
        plasma.alpha = 0;
        coreAxis.addChild(plasma);
        const shadow = new Sprite(Texture.from('makar-contact-shadow'));
        shadow.anchor.set(0.5);
        shadow.width = tile * 0.94;
        shadow.height = tile * 0.26;
        shadow.y = tile * 0.49;
        shadow.alpha = 0.6;
        const halo = energySprite('glow', 0xb38cff);
        halo.blendMode = 'add';
        halo.width = halo.height = base * 1.26;
        halo.alpha = reduced ? 0.24 : 0.32;
        root.addChild(shadow, halo, back, coreAxis, ring);
        this.layer.addChild(root);
        root.position.set(point.x, point.y);
        this.active.set(key, {
            point: { ...point },
            tile,
            root,
            shadow,
            halo,
            coreAxis,
            ring,
            back,
            core,
            lower,
            plasma,
            spin: 0,
            base,
            ringBase,
            split,
            ringAngle,
            drop: Math.max(tile * 0.4, bottom - point.y + tile * 0.35),
            hits: 0,
            hitFlash: 0,
            colour: 0xb38cff,
            lightColour: 0xb38cff,
            reduced,
            releaseFrom: 1,
            scale: 1,
            release: -1,
            epoch,
        });
        return true;
    }
    hit(p: { row: number; column: number }, epoch: number, target?: Point, colour?: number) {
        const item = this.active.get(this.key(p));
        if (item?.epoch !== epoch || item.release >= 0) return;
        let arc: SphereArc | undefined;
        let best = Infinity;
        for (const a of this.arcs) {
            if (
                a.confirmed ||
                a.epoch !== epoch ||
                a.mode !== 'absorb' ||
                Math.hypot(a.source.x - item.point.x, a.source.y - item.point.y) > 0.5
            )
                continue;
            if (target && Math.hypot(a.target.x - target.x, a.target.y - target.y) > 0.5) continue;
            // If a newly refilled cell is targeted twice, prefer the ray nearest
            // its own contact clock instead of an older unconfirmed ray.
            const score = Math.abs(a.age - a.travel);
            if (score < best) {
                best = score;
                arc = a;
            }
        }
        if (arc && (target || best <= 65)) {
            arc.confirmed = true;
            arc.confirmedAt = Math.max(arc.age, arc.travel);
            arc.life = Math.max(arc.life, arc.confirmedAt + 96);
            colour ??= arc.colour;
        }
        item.hits++;
        item.hitFlash = 1;
        if (colour !== undefined) item.colour = sphereMixColour(item.colour, colour, 0.42);
    }
    end(p: { row: number; column: number }, epoch: number) {
        const item = this.active.get(this.key(p));
        if (item?.epoch === epoch && item.release < 0) {
            item.releaseFrom = item.scale;
            item.release = 0;
        }
    }
    tick(dt: number, epoch: number, sceneLoad = 0) {
        for (const [key, item] of this.active) {
            if (item.epoch !== epoch) {
                this.remove(key);
                continue;
            }
            // World-space art is anchored to one grid cell. Growing sprite bounds
            // cannot move the root or influence its position.
            item.root.position.set(item.point.x, item.point.y);
            // Frame-rate-independent charge smoothing; tint only the
            // separate light/plasma layers, never the approved jewel sprites.
            item.lightColour = sphereMixColour(item.lightColour, item.colour, 1 - Math.exp(-dt / 52));
            item.halo.tint = item.lightColour;
            if (item.plasma) item.plasma.tint = sphereMixColour(0xe4bbff, item.lightColour, 0.7);
            if (item.release < 0) {
                item.scale += (sphereCoreScale(item.hits) - item.scale) * (1 - Math.exp(-dt / 32));
                const dims = sphereCoreDimensions(item.split ? item.scale : 1);
                item.core.width = item.base * dims.width;
                item.core.height = item.base * dims.height;
                item.hitFlash = Math.max(0, item.hitFlash - dt / 135);
                const light = sphereChargeLighting(item.hits, item.hitFlash, item.reduced);
                item.halo.width = item.core.width * light.haloScale;
                item.halo.height = item.core.height * light.haloScale;
                item.halo.alpha = light.halo;
                item.shadow.width = item.tile * (0.94 + Math.min(0.25, (item.scale - 1) * 0.12));
                item.spin += dt * (0.018 + Math.min(0.018, item.hits * 0.0012));
                if (item.lower) {
                    // Both halves stay registered to the same round globe.
                    // Only the internal luminous plasma moves.
                    item.lower.width = item.core.width;
                    item.lower.height = item.core.height;
                }
                if (item.plasma) {
                    item.plasma.width = item.base * dims.width;
                    item.plasma.height = item.base * dims.height;
                    item.plasma.rotation = -item.spin * 0.35;
                    item.plasma.alpha = light.plasma;
                }
            } else {
                item.release += dt;
                item.scale = spherePeakScale(
                    item.releaseFrom,
                    sphereChargePeak(item.hits),
                    item.release,
                    SPHERE_PEAK_MS,
                );
                const pose = sphereReleasePose(item.release, item.scale, item.drop);
                const flash = item.reduced ? 0 : sphereCollapseFlash(item.release, SPHERE_PEAK_MS, SPHERE_COLLAPSE_MS);
                const light = sphereReleaseLighting(pose.coreAlpha, flash, item.reduced);
                const dims = sphereCoreDimensions(item.split ? item.scale : 1),
                    collapse = pose.coreScale / Math.max(0.001, item.scale);
                item.core.width = item.base * dims.width * collapse;
                item.core.height = item.base * dims.height * collapse;
                item.core.alpha = pose.coreAlpha;
                if (item.lower) {
                    item.lower.width = item.core.width;
                    item.lower.height = item.core.height;
                    item.lower.alpha = pose.coreAlpha;
                }
                if (item.plasma) {
                    item.plasma.width = item.core.width;
                    item.plasma.height = item.core.height;
                    item.plasma.alpha = Math.min(
                        item.reduced ? 0.15 : 0.58,
                        (Math.min(0.4, item.hits * 0.045) + flash * 0.18) * pose.coreAlpha,
                    );
                }
                item.halo.width = Math.max(item.core.width * 1.24, item.tile * light.flashSize * flash);
                item.halo.height = Math.max(item.core.height * 1.24, item.tile * light.flashSize * flash);
                item.halo.tint = sphereMixColour(item.lightColour, 0xfff3db, flash);
                item.halo.alpha = light.halo;
                item.shadow.alpha = 0.6 * pose.coreAlpha;
                for (const part of [item.ring, item.back]) {
                    part.y = pose.ringY;
                    part.rotation = item.ringAngle + pose.ringRotation;
                    part.height = item.ringBase * pose.ringTilt;
                    part.alpha = pose.ringAlpha;
                }
                if (pose.done) this.remove(key);
            }
        }
        for (let i = this.arcs.length - 1; i >= 0; i--) {
            const a = this.arcs[i];
            a.age += dt;
            if (a.epoch !== epoch || a.age >= a.life) {
                a.g.parent?.removeChild(a.g);
                a.g.clear();
                this.idleArcs.push(a.g);
                this.arcs.splice(i, 1);
            } else this.drawArc(a);
        }
        for (let i = this.clouds.length - 1; i >= 0; i--) {
            const c = this.clouds[i];
            c.age += dt;
            if (c.epoch !== epoch || c.age >= c.life) {
                c.root.parent?.removeChild(c.root);
                this.idleClouds.push({ root: c.root, parts: c.parts });
                this.clouds.splice(i, 1);
                continue;
            }
            c.atmosphereLoad = atmosphereLoad(c.atmosphereLoad, Math.max(sceneLoad, this.clouds.length * 3));
            const t = c.age / c.life,
                r = c.tile * 0.13 + c.extent * (1 - (1 - t) ** 1.65);
            const opacity = atmosphereAlpha(
                c.strength * 0.67 * Math.min(1, t * 6) * (1 - t) ** 1.45,
                'sphere',
                c.atmosphereLoad,
            );
            for (let j = 0; j < c.parts.length; j++) {
                const s = c.parts[j],
                    a = (j * Math.PI * 2) / c.parts.length + 0.14 * t;
                s.position.set(Math.cos(a) * r, Math.sin(a) * r);
                s.width = s.height = c.tile * (0.78 + 1.03 * t) * (1 + 0.13 * Math.sin(j * 5));
                s.rotation = a + t * 0.4;
                s.alpha = opacity;
            }
        }
    }
    private remove(key: string) {
        const item = this.active.get(key);
        if (!item) return;
        this.active.delete(key);
        item.root.parent?.removeChild(item.root);
        item.root.destroy({ children: true });
    }
    clear() {
        for (const key of this.active.keys()) this.remove(key);
        for (const a of this.arcs) {
            a.g.parent?.removeChild(a.g);
            a.g.destroy();
        }
        this.arcs.length = 0;
        for (const g of this.idleArcs) g.destroy();
        this.idleArcs.length = 0;
        for (const c of this.clouds) {
            c.root.parent?.removeChild(c.root);
            c.root.destroy({ children: true });
        }
        this.clouds.length = 0;
        for (const c of this.idleClouds) c.root.destroy({ children: true });
        this.idleClouds.length = 0;
    }
    destroy() {
        this.clear(); /* Shared atlas textures stay alive. */
    }
}
