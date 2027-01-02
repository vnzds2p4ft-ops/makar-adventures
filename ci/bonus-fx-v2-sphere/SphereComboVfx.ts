// MAKAR_BONUS_FX_V2_SPHERE
import { Container, Graphics, Sprite } from 'pixi.js';
import { energySprite, energyFrame, energyTexture } from './BonusEnergyVfx';
import { sphereComboFocusedPose, sphereFootprint } from './SphereFxV2';

type Point = { x: number; y: number };
type Wave = {
    root: Container;
    front: Graphics;
    mask?: Graphics;
    core: Sprite;
    glow: Sprite;
    tile: number;
    extent: number;
    travel: number;
    epoch: number;
    reduced: boolean;
    age: number;
};

/** Full-board effect uses one compact hot centre and an actual radial front;
 * it never paints a dark overlay or applies damage itself. */
export class SphereComboVfx {
    private readonly active: Wave[] = [];
    private readonly idle: Wave[] = [];
    constructor(private readonly layer: Container) {}

    launch(
        point: Point,
        tile: number,
        extent: number,
        travel: number,
        epoch: number,
        reduced: boolean,
        targets?: readonly Point[],
    ) {
        if (this.active.length >= 3) this.remove(0);
        let wave = this.idle.pop();
        if (!wave) {
            const root = new Container(),
                front = new Graphics();
            const glow = energySprite('glow', 0xb894ff),
                core = energySprite('plasma', 0xfff1e1);
            root.eventMode = front.eventMode = 'none';
            glow.blendMode = 'add';
            core.blendMode = 'add';
            root.addChild(glow, core, front);
            wave = { root, front, core, glow, tile, extent, travel, epoch, reduced, age: 0 };
        }
        wave.tile = tile;
        wave.extent = extent;
        wave.travel = Math.max(1, travel);
        wave.epoch = epoch;
        wave.reduced = reduced;
        wave.age = 0;
        wave.root.position.set(point.x, point.y);
        if (targets) {
            const mask = wave.mask ?? new Graphics();
            if (!wave.mask) {
                wave.mask = mask;
                wave.root.addChild(mask);
            }
            mask.clear();
            for (const r of sphereFootprint(point, targets, tile)) mask.rect(r.x, r.y, r.size, r.size);
            mask.fill(0xffffff);
            wave.front.mask = mask;
        } else if (wave.mask) {
            wave.front.mask = null;
            wave.mask.clear();
        }
        this.layer.addChild(wave.root);
        this.active.push(wave);
        this.draw(wave);
    }

    private draw(w: Wave) {
        const p = sphereComboFocusedPose(w.age, w.tile, w.extent, w.travel, w.reduced);
        const ion = w.reduced ? undefined : energyFrame?.('ion', Math.min(1, w.age / 170));
        if (ion) w.core.texture = ion;
        else if (w.reduced && energyTexture) w.core.texture = energyTexture('plasma');
        w.core.width = w.core.height = p.coreScale;
        w.core.alpha = p.coreAlpha;
        w.glow.width = w.glow.height = p.glowSize;
        w.glow.alpha = p.glowAlpha;
        const g = w.front;
        g.clear();
        if (p.radius < 0.5 || p.waveAlpha < 0.01) return;
        if (!w.reduced) {
            // The diffuse purple shape and narrow luminous rim travel together.
            // No opaque field-size fill; live chips are always readable.
            g.circle(0, 0, p.radius).stroke({ color: 0x9c73f0, width: w.tile * 0.24, alpha: p.waveAlpha * 0.19 });
            g.circle(0, 0, p.radius).stroke({ color: 0xa9f4fa, width: w.tile * 0.095, alpha: p.waveAlpha * 0.62 });
            if (p.wakeRadius > 0.5)
                g.circle(0, 0, p.wakeRadius).stroke({ color: 0xb794ff, width: w.tile * 0.062, alpha: p.wakeAlpha });
        }
        g.circle(0, 0, p.radius).stroke({ color: 0xfff6ed, width: w.tile * 0.043, alpha: p.waveAlpha });
    }

    tick(dt: number, epoch: number) {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const w = this.active[i];
            w.age += Math.max(0, dt);
            if (w.epoch !== epoch || w.age >= w.travel + 170) this.remove(i);
            else this.draw(w);
        }
    }

    private remove(index: number) {
        const [w] = this.active.splice(index, 1);
        if (!w) return;
        w.root.parent?.removeChild(w.root);
        w.front.clear();
        if (w.mask) {
            w.front.mask = null;
            w.mask.clear();
        }
        this.idle.push(w);
    }

    clear() {
        while (this.active.length) this.remove(this.active.length - 1);
        for (const w of this.idle) w.root.destroy({ children: true });
        this.idle.length = 0;
    }
    destroy() {
        this.clear();
    }
}

// SPECIAL_EFFECTS_V1
