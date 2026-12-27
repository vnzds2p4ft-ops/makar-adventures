import { Assets, Rectangle, Sprite, Texture, type Container } from 'pixi.js';
import { OBSTACLE_2D_LAYOUT, OBSTACLE_2D_SIZE } from './Obstacle2DLayout';

export type Obstacle2DKind = 'stone' | 'ice' | 'crate' | 'flower' | 'vegetation';
export const OBSTACLE_2D_DURATION = 500;
export const OBSTACLE_2D_LIMIT = 36;
const FRAME_COUNT = 30;
const sheets = new Map<string, Texture[]>();
const pending = new Map<string, Promise<void>>();
// Fit the full-health visible silhouette, not the transparent logical frame.
// Same anchor and scale for every HP and every pose, so a damaged plant never grows.
export function obstacle2DPlacement(kind: string, tile: number) {
    const family = kind === 'iceV2' ? 'ice' : kind;
    const fullKey = Object.keys(OBSTACLE_2D_LAYOUT)
        .filter(key => key.startsWith(family + '-'))
        .sort((a,b) => Number(b.split('-').at(-1)) - Number(a.split('-').at(-1)))[0];
    const full = fullKey ? OBSTACLE_2D_LAYOUT[fullKey].layout[0] : undefined;
    if (!full) return { scale: tile / OBSTACLE_2D_SIZE, anchorX: .5, anchorY: .5 };
    const [, , w, h, x, y] = full;
    const visibleTarget = family === 'ice' ? 1 : .98;
    return {
        scale: tile * visibleTarget / Math.max(w, h),
        anchorX: (x + w / 2) / OBSTACLE_2D_SIZE,
        anchorY: (y + h / 2) / OBSTACLE_2D_SIZE,
    };
}

function stageKey(kind: string, hp: number): string | undefined {
    const normalized = kind === 'iceV2' ? 'ice' : kind;
    if (!Number.isInteger(hp) || hp < 1) return undefined;
    const key = normalized + '-' + hp;
    return Object.prototype.hasOwnProperty.call(OBSTACLE_2D_LAYOUT, key) ? key : undefined;
}
export function obstacle2DTexture(kind: string, hp: number) {
    const key = stageKey(kind, hp);
    return key ? sheets.get(key)?.[0] : undefined;
}
export function obstacle2DReady(kind: string, before: number, after: number) {
    return after === before - 1 && !!obstacle2DTexture(kind, before) &&
        (after === 0 || !!obstacle2DTexture(kind, after));
}
async function loadStage(key: string): Promise<void> {
    if (sheets.has(key)) return;
    const prior = pending.get(key);
    if (prior) return prior;
    const entry = OBSTACLE_2D_LAYOUT[key];
    const request = (async () => {
        try {
            const atlas = await Assets.load<Texture>({
                alias: 'obstacle-2d-v1-' + key + '-' + entry.width + 'x' + entry.height,
                src: new URL('adventure-crafted/obstacle-2d-v1/' + entry.file + '?v=1', document.baseURI).href,
            });
            if (atlas.width !== entry.width || atlas.height !== entry.height || entry.layout.length !== FRAME_COUNT)
                throw Error('Invalid obstacle 2D atlas geometry');
            const frames = entry.layout.map(([x,y,w,h,ox,oy]) => new Texture({
                source: atlas.source,
                frame: new Rectangle(x,y,w,h),
                orig: new Rectangle(0,0,OBSTACLE_2D_SIZE,OBSTACLE_2D_SIZE),
                trim: new Rectangle(ox,oy,w,h),
            }));
            sheets.set(key, frames);
        } catch (err) {
            // Existing art and effects are kept as a cosmetic fallback.
            console.warn('[Obstacle 2D] atlas unavailable:', key, err);
        }
    })().finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
}
/** No atlas network request is made in the damage callback. Only applicable families are preloaded. */
export async function loadObstacle2DArt(kinds: readonly string[]) {
    const wanted = new Set(kinds.map((k) => k === 'iceV2' ? 'ice' : k));
    await Promise.all(Object.keys(OBSTACLE_2D_LAYOUT)
        .filter((key) => wanted.has(key.split('-')[0])).map(loadStage));
}
type Playback = {
    sprite: Sprite;
    next?: Container;
    frames: Texture[];
    elapsed: number;
    frame: number;
    stillHere?: () => boolean;
};
/** Visual-only playback. State, occupancy, goals, and hit acceptance remain in the existing adapters. */
export class Obstacle2DPlayback {
    private readonly active = new Map<string, Playback>();
    constructor(private readonly parent: Container) {}
    public get activeCount() { return this.active.size; }
    public finish(key: string) {
        const active = this.active.get(key);
        if (!active) return;
        if (active.next && !active.next.destroyed) active.next.alpha = 1;
        if (!active.sprite.destroyed) active.sprite.destroy();
        this.active.delete(key);
    }
    public start(key: string, kind: string, before: number, after: number, x: number, y: number,
        tile: number, next?: Container, stillHere?: () => boolean) {
        this.finish(key);
        const sheet = stageKey(kind, before);
        const frames = sheet ? sheets.get(sheet) : undefined;
        if (!frames || !obstacle2DReady(kind, before, after) || this.active.size >= OBSTACLE_2D_LIMIT ||
            (stillHere && !stillHere()) || (next && next.destroyed)) return false;
        const sprite = new Sprite(frames[0]);
        const placement = obstacle2DPlacement(kind, tile);
        sprite.anchor.set(placement.anchorX, placement.anchorY);
        sprite.position.set(x, y);
        sprite.scale.set(placement.scale);
        sprite.eventMode = 'none';
        this.parent.addChild(sprite);
        if (next) next.alpha = 0;
        this.active.set(key, { sprite, next, frames, elapsed: 0, frame: 0, stillHere });
        return true;
    }
    public tick(dt: number) {
        const delta = Math.max(0, Math.min(50, Number.isFinite(dt) ? dt : 0));
        for (const [key, entry] of this.active) {
            if ((entry.next && entry.next.destroyed) || (entry.stillHere && !entry.stillHere())) {
                this.finish(key);
                continue;
            }
            entry.elapsed += delta;
            if (entry.elapsed >= OBSTACLE_2D_DURATION) {
                this.finish(key);
                continue;
            }
            const frame = Math.min(FRAME_COUNT-1, Math.floor(entry.elapsed * FRAME_COUNT / OBSTACLE_2D_DURATION));
            if (frame !== entry.frame) {
                entry.sprite.texture = entry.frames[frame];
                entry.frame = frame;
            }
        }
    }
    public clear() { for (const key of this.active.keys()) this.finish(key); }
}
