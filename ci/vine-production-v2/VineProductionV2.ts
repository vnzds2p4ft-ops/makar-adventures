import { Assets, Rectangle, Sprite, Texture, type Container } from 'pixi.js';
import { VINE_RELEASE_FRAME_COUNT, VINE_RELEASE_LIMIT, vineReleaseFrame } from './VineReleaseMotion';

const stages = new Map<number, Texture>();
const sheets = new Map<number, Texture[]>();
const pending = new Map<number, Promise<void>>();
const path = 'adventure-crafted/vine-production-v2/';
export function vineOverlayTexture(hp: number) {
    return stages.get(hp);
}
async function loadStage(hp: number) {
    if (stages.has(hp) && sheets.has(hp)) return;
    const prior = pending.get(hp);
    if (prior) return prior;
    const request = (async () => {
        const results = await Promise.allSettled([
            stages.has(hp) ? Promise.resolve(stages.get(hp)!) : Assets.load<Texture>({
                alias: 'vine-wrap-21-stage-' + hp,
                src: new URL(path + 'vine-' + hp + '.webp?v=vine-wrap-21', document.baseURI).href,
            }),
            sheets.has(hp) ? Promise.resolve(undefined) : Assets.load<Texture>({
                alias: 'vine-wrap-21-release-' + hp,
                src: new URL(path + 'vine-release-' + hp + '.webp?v=vine-wrap-21', document.baseURI).href,
            }),
        ]);
        if (results[0].status === 'fulfilled') stages.set(hp, results[0].value);
        else console.warn('[Vine Wrap 2.1] stage art fallback', results[0].reason);
        if (results[1].status === 'fulfilled' && results[1].value) {
            const atlas = results[1].value;
            if (atlas.width === 768 && atlas.height === 768) {
                sheets.set(hp, Array.from({ length: VINE_RELEASE_FRAME_COUNT }, (_, i) =>
                    new Texture({ source: atlas.source, frame: new Rectangle((i % 4) * 192, Math.floor(i / 4) * 192, 192, 192) }),
                ));
            }
        } else if (results[1].status === 'rejected') console.warn('[Vine Wrap 2.1] release art fallback', results[1].reason);
    })().finally(() => pending.delete(hp));
    pending.set(hp, request);
    return request;
}
export async function loadVineProductionArt() {
    // No network or texture allocation on levels without ordinary vine obstacles.
    await Promise.all([1, 2, 3].map(loadStage));
}
type Release = {
    sprite: Sprite;
    next?: Container;
    frames: Texture[];
    elapsed: number;
    frame: number;
    stillHere: () => boolean;
};
export class VineReleaseV2 {
    private readonly active = new Map<string, Release>();
    constructor(private readonly parent: Container) {}
    public get activeCount() { return this.active.size; }
    public finish(key: string) {
        const e = this.active.get(key);
        if (!e) return;
        if (e.next && !e.next.destroyed) e.next.alpha = 1;
        if (!e.sprite.destroyed) e.sprite.destroy();
        this.active.delete(key);
    }
    public start(key: string, hpBefore: number, x: number, y: number, tile: number, next: Container | undefined, stillHere: () => boolean) {
        this.finish(key);
        const frames = sheets.get(hpBefore);
        if (!frames || this.active.size >= VINE_RELEASE_LIMIT || !stillHere()) return false;
        const sprite = new Sprite(frames[0]);
        sprite.anchor.set(.5);
        sprite.position.set(x, y);
        sprite.scale.set(tile * 1.02 / 192);
        sprite.eventMode = 'none';
        if (next) next.alpha = 0;
        this.parent.addChild(sprite);
        this.active.set(key, { sprite, next, frames, elapsed: 0, frame: 0, stillHere });
        return true;
    }
    public tick(dt: number) {
        // Logical hit happens immediately. If gravity replaced the carrier, retire the
        // old visual rather than leaving a ghost vine over a newly spawned chip.
        for (const [key, e] of this.active) {
            if (!e.stillHere() || (e.next && e.next.destroyed)) { this.finish(key); continue; }
            e.elapsed += Math.max(0, Math.min(50, Number.isFinite(dt) ? dt : 0));
            const pose = vineReleaseFrame(e.elapsed);
            if (pose.done) { this.finish(key); continue; }
            if (pose.frame !== e.frame) { e.sprite.texture = e.frames[pose.frame]; e.frame = pose.frame; }
        }
    }
    public clear() {
        for (const key of this.active.keys()) this.finish(key);
    }
}
