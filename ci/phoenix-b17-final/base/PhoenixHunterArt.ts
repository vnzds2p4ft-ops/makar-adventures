import { Assets, Cache, Rectangle, Sprite, Texture, Container } from 'pixi.js';
import {loadPhoenixImpactB17} from './PhoenixImpactB17';
// Preserve the existing 80-phase motion contract. The B17 art has 36
// anchored frames; its sampling does not change target, combo or game timing.
export const HUNTER_FRAMES = 80;
const colours = ['coral', 'aqua'] as const;
type HunterColour = (typeof colours)[number];
type HunterFrames = { frames: Texture[]; baked: boolean; b17: boolean };
const ready = new Map<HunterColour, HunterFrames>();
const pending = new Map<HunterColour, Promise<void>>();
const key = (colour: HunterColour, frame: number) => 'ac-phoenix-hunter-2503:' + colour + ':' + frame;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
async function loadColour(colour: HunterColour) {
    if (ready.has(colour)) return;
    const variants = [
        { suffix: 'b17', frames: 36, stride: 260, size: 256, columns: 6, baked: true, b17: true },
        { suffix: 'b16', frames: 36, stride: 260, size: 256, columns: 6, baked: true, b17: false },
        { suffix: 'v24', frames: 80, stride: 180, size: 176, columns: 10, baked: false, b17: false },
        { suffix: '2503', frames: 80, stride: 180, size: 176, columns: 10, baked: false, b17: false },
    ];
    for (const variant of variants) {
        const alias = 'ac-phoenix-hunter-' + variant.suffix + '-' + colour;
        try {
            await Assets.load({alias, src: new URL('adventure-crafted/bonuses/phoenix-hunter-' + colour + '-' + variant.suffix + '.webp', document.baseURI).href});
            const source = Texture.from(alias).source;
            const frames = Array.from({length: variant.frames}, (_, i) => new Texture({
                source, frame: new Rectangle((i % variant.columns) * variant.stride + 2, Math.floor(i / variant.columns) * variant.stride + 2, variant.size, variant.size),
            }));
            // The original public key contract remains, including 80-phase
            // alias users and V24 fallback.
            for (let i=0; i<HUNTER_FRAMES; i++) Cache.set(key(colour, i), frames[Math.round(i*(frames.length-1)/(HUNTER_FRAMES-1))]);
            ready.set(colour, {frames, baked: variant.baked, b17: variant.b17});
            return;
        } catch { /* independent per-colour fallback; existing art remains */ }
    }
}
export async function loadPhoenixHunter() {
    await Promise.all([loadPhoenixImpactB17(), ...colours.map(c => {
        if (ready.has(c)) return Promise.resolve();
        const prior = pending.get(c);
        if (prior) return prior;
        const task = loadColour(c).finally(() => pending.delete(c));
        pending.set(c, task);
        return task;
    })]);
}
export function createHunterRig(name: string, foldedKey: string, size: number, carryKey?: string) {
    const colour = name === 'special-snitch-gold' ? 'aqua' : 'coral';
    const entry = ready.get(colour);
    if (!entry || !Cache.has(key(colour, 0))) return;
    const {frames, baked, b17} = entry;
    const root = new Container();
    const art = (texture: Texture, extent: number) => {
        const sprite = new Sprite(texture); sprite.anchor.set(0.5); sprite.width = sprite.height = extent; return sprite;
    };
    const extent = size * (baked ? 2.90 : 2.10);
    const folded = art(Texture.from(foldedKey), size);
    const bird = art(frames[0], extent);
    const cargo = carryKey ? art(Texture.from(carryKey), size * 0.52) : undefined;
    root.addChild(bird, folded);
    if (cargo) root.addChild(cargo);
    bird.visible = false;
    return {
        root,
        bakedFire: baked,
        b17Impact: b17,
        flap(_phase: number, deployment: number, attack = 0, _look = 0, _fixedGaze = 0, _bank = 0, facing = 1, spanLimit = 1, frame = 0) {
            void _phase; void _look; void _fixedGaze; void _bank;
            const reveal = smooth(clamp(Math.max(deployment / 0.74, attack)));
            const phase = Math.max(0, Math.min(HUNTER_FRAMES - 1, frame));
            bird.texture = frames[Math.round(phase * (frames.length - 1) / (HUNTER_FRAMES - 1))];
            // Respect the legacy board's edge clearance and visual span. At a
            // constrained edge, the larger full-bird atlas compresses more.
            const limit = baked && spanLimit < 0.99 ? spanLimit * 0.82 : spanLimit;
            const scale = (0.72 + reveal * 0.28) * Math.max(baked ? 0.48 : 0.62, Math.min(1, limit));
            bird.width = bird.height = extent * scale;
            bird.scale.x = Math.abs(bird.scale.x) * (facing < 0 ? -1 : 1);
            bird.alpha = reveal;
            bird.visible = reveal > 0;
            folded.alpha = 1 - reveal;
            folded.visible = reveal < 1;
            if (cargo) { cargo.y = size * (0.075 + 0.46 * reveal); cargo.width = cargo.height = size * (0.52 - 0.08 * reveal); }
        },
    };
}
