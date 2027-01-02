import { Container, Graphics, Sprite } from 'pixi.js';
import { energySprite, energyFrame, energyTexture } from './BonusEnergyVfx';
import { comboCueBudget, comboCuePose, comboCueGlint, type ComboFxProfile } from './ComboFxV2';
type Point = { x: number; y: number };
type Cue = {
    root: Container;
    g: Graphics;
    core: Sprite;
    profile: ComboFxProfile;
    tile: number;
    age: number;
    epoch: number;
    reduced: boolean;
    life: number;
};
export class ComboPairVfx {
    private readonly live: Cue[] = [];
    private readonly idle: Cue[] = [];
    constructor(private readonly layer: Container) {}
    get atmosphereWeight() {
        return this.live.length * 0.5;
    }
    launch(point: Point, tile: number, profile: ComboFxProfile, epoch: number, reduced: boolean) {
        // Full native blasts/cross/radial waves already own the opening.
        if (profile.mode === 'native') return false;
        if (this.live.length >= 10) this.release(0);
        let cue = this.idle.pop();
        if (!cue) {
            const root = new Container(),
                g = new Graphics(),
                core = energySprite('glow', profile.colour);
            root.eventMode = g.eventMode = core.eventMode = 'none';
            root.addChild(core, g);
            cue = { root, g, core, profile, tile, age: 0, epoch, reduced, life: 0 };
        }
        Object.assign(cue, {
            profile,
            tile,
            age: 0,
            epoch,
            reduced,
            life: comboCueBudget(profile, this.live.length, reduced).life,
        });
        cue.root.position.set(point.x, point.y);
        this.layer.addChild(cue.root);
        this.live.push(cue);
        this.draw(cue);
        return true;
    }
    private draw(c: Cue) {
        const { profile: p, tile, age, g, core, reduced, life } = c;
        const b = comboCueBudget(p, this.live.length, reduced),
            q = comboCuePose(p, age, reduced, life);
        const tex = reduced ? undefined : energyFrame(p.mode === 'ignition' ? 'fire' : 'ion', q.t);
        core.texture = tex ?? energyTexture('glow');
        core.tint = p.mode === 'ignition' ? 0xffe1a1 : p.accent;
        core.width = core.height = tile * q.coreSize;
        core.alpha = q.coreAlpha;
        g.clear();
        // Two material-coloured curves converge/peel outward from the real focal cell.
        // Ignition only uses short golden jets; actual spear heads own line travel.
        for (let i = 0; i < b.arcs; i++) {
            const a = (p.mode === 'ignition' ? (i * Math.PI) / 2 : i * Math.PI) + q.rotation;
            const r = tile * q.radius,
                color = i % 2 ? p.accent : p.colour;
            const start = a - q.arcSpan / 2,
                end = a + q.arcSpan / 2;
            const inner = p.mode === 'ignition' ? r * 0.66 : r;
            g.moveTo(Math.cos(start) * inner, Math.sin(start) * inner);
            g.quadraticCurveTo(Math.cos(a) * r, Math.sin(a) * r, Math.cos(end) * inner, Math.sin(end) * inner).stroke({
                color,
                width: tile * q.arcWidth * 1.8,
                alpha: q.arcAlpha * 0.48,
                cap: 'round',
            });
            g.moveTo(Math.cos(start) * inner, Math.sin(start) * inner);
            g.quadraticCurveTo(Math.cos(a) * r, Math.sin(a) * r, Math.cos(end) * inner, Math.sin(end) * inner).stroke({
                color: 0xfff4dd,
                width: tile * q.arcWidth * 0.55,
                alpha: q.arcAlpha * 0.85,
                cap: 'round',
            });
        }
        for (let i = 0; i < b.glints; i++) {
            const v = comboCueGlint(p, age, life, i, b.glints);
            g.circle(v.x * tile, v.y * tile, v.size * tile).fill({ color: v.colour, alpha: v.alpha });
        }
    }
    tick(dt: number, epoch: number) {
        for (let i = this.live.length - 1; i >= 0; i--) {
            const c = this.live[i];
            c.age += Math.max(0, dt);
            if (c.epoch !== epoch || c.age >= c.life) this.release(i);
            else this.draw(c);
        }
    }
    private release(i: number) {
        const [c] = this.live.splice(i, 1);
        if (!c) return;
        c.root.parent?.removeChild(c.root);
        c.g.clear();
        this.idle.push(c);
    }
    clear() {
        while (this.live.length) this.release(this.live.length - 1);
        for (const c of this.idle) c.root.destroy({ children: true });
        this.idle.length = 0;
    }
    destroy() {
        this.clear();
    }
}
