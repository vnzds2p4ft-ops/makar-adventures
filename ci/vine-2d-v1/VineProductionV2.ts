import { Assets, Rectangle, Sprite, Texture, type Container } from 'pixi.js';
import { VINE_RELEASE_FRAME_COUNT, VINE_RELEASE_LIMIT, vineReleaseFrame } from './VineReleaseMotion';
import { VINE_FRAME_SIZE, VINE_2D_LAYOUT } from './Vine2DLayout';

const path = 'adventure-crafted/vine-2d-v1/';
const sheets = new Map<string, Texture[]>();
const pending = new Map<string, Promise<void>>();
const shapeMap: Readonly<Record<string, string>> = {
    'piece-dragon': 'strawberry', 'piece-newt': 'leaf', 'piece-frog': 'diamond', 'piece-snake': 'banana',
    'tile-strawberry': 'strawberry', 'tile-leaf': 'leaf', 'tile-diamond': 'diamond', 'tile-banana': 'banana',
    strawberry: 'strawberry', leaf: 'leaf', diamond: 'diamond', banana: 'banana',
};
export function vineShape(name?: string) {
    return name ? (shapeMap[name] ?? 'strawberry') : 'strawberry';
}
const keyFor = (hp: number, name?: string) => vineShape(name) + '-' + Math.max(1, Math.min(3, hp));
export function vineOverlayTexture(hp: number, name?: string) {
    // The first actual frame is the resting cover. No separate duplicate texture.
    if (hp < 1) return undefined;
    return sheets.get(keyFor(hp, name))?.[0];
}
async function loadStage(key: string) {
    if (sheets.has(key)) return;
    const prior = pending.get(key);
    if (prior) return prior;
    const entry = VINE_2D_LAYOUT[key];
    if (!entry) return;
    const request = (async () => {
        try {
            const atlas = await Assets.load<Texture>({
                alias: 'vine-wrap-2d-' + key + '-' + entry.width + 'x' + entry.height,
                src: new URL(path + entry.file + '?v=vine-wrap-2d-2', document.baseURI).href,
            });
            if (atlas.width !== entry.width || atlas.height !== entry.height || entry.layout.length !== VINE_RELEASE_FRAME_COUNT) throw Error('vine atlas dimensions');
            sheets.set(key, entry.layout.map(([x,y,w,h,ox,oy]) => new Texture({
                source: atlas.source,
                frame: new Rectangle(x,y,w,h),
                orig: new Rectangle(0,0,VINE_FRAME_SIZE,VINE_FRAME_SIZE),
                trim: new Rectangle(ox,oy,w,h),
            })));
        } catch (e) { console.warn('[Vine 2D] atlas fallback', key, e); }
    })().finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
}
export async function loadVineProductionArt() {
    // Levels without vines never request these atlases. 12 lossless, trimmed textures.
    await Promise.all(Object.keys(VINE_2D_LAYOUT).map(loadStage));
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
    public start(key: string, hpBefore: number, x: number, y: number, tile: number, next: Container | undefined, stillHere: () => boolean, carrierName?: string) {
        this.finish(key);
        const frames = sheets.get(keyFor(hpBefore, carrierName));
        if (!frames || this.active.size >= VINE_RELEASE_LIMIT || !stillHere()) return false;
        const sprite = new Sprite(frames[0]);
        sprite.anchor.set(.5);
        sprite.position.set(x, y);
        sprite.scale.set(tile * 1.02 / VINE_FRAME_SIZE);
        sprite.eventMode = 'none';
        if (next) next.alpha = 0;
        this.parent.addChild(sprite);
        this.active.set(key, { sprite, next, frames, elapsed: 0, frame: 0, stillHere });
        return true;
    }
    public tick(dt: number) {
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
