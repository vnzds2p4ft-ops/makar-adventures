/** Approved original 2D obstacle sprites. Art-only visibility changes never alter occupancy. */
import { Assets, Sprite, type Container, type Texture } from 'pixi.js';
import { pieceArtScale } from './BoardVisualStyle';

const chipNames = ['dragon', 'frog', 'newt', 'snake'] as const;
const groups = {
    crate: [1, 2, 3].map(hp => 'crate-' + hp),
    lock: ['lock', 'lock-red', 'lock-blue', 'lock-green'],
    chain: chipNames.map(name => 'chain-' + name),
    vine: [1, 2, 3].flatMap(hp => chipNames.map(name => 'vine-' + hp + '-' + name)),
};
export type HarmonyKind = keyof typeof groups;
const textures = new Map<string, Texture>();
const inFlight = new Map<string, Promise<void>>();
const dir = 'adventure-crafted/obstacle-harmony-v4/';
export async function loadObstacleHarmonyArt(kinds: readonly HarmonyKind[]) {
    const names = new Set(kinds.flatMap(kind => groups[kind]));
    await Promise.all([...names].map(name => {
        if (textures.has(name)) return Promise.resolve();
        const prior = inFlight.get(name);
        if (prior) return prior;
        const loading = (async () => {
            try {
                const texture = await Assets.load<Texture>({
                    alias: 'obstacle-harmony-v4-' + name,
                    src: new URL(dir + name + '.webp?v=4', document.baseURI).href,
                });
                textures.set(name, texture);
            } catch (err) {
                console.warn('[Obstacle Harmony 4.0] fall back to previous art', name, err);
            }
        })().finally(() => inFlight.delete(name));
        inFlight.set(name, loading);
        return loading;
    }));
}
export function harmonyCrate(hp: number) {
    return textures.get('crate-' + Math.max(1, Math.min(3, hp)));
}
export function harmonyLock(color?: string) {
    return textures.get(color ? 'lock-' + color : 'lock');
}
export function harmonyWrap(kind: 'vine' | 'chain', hp: number, pieceName?: string) {
    const shape = chipNames.find(name => pieceName === 'piece-' + name);
    if (!shape) return undefined;
    return textures.get(kind === 'chain' ? 'chain-' + shape : 'vine-' + Math.max(1, Math.min(3, hp)) + '-' + shape);
}
export function harmonySprite(texture: Texture, tile: number, pieceName?: string) {
    const icon = new Sprite(texture);
    icon.anchor.set(.5);
    // Chip overlays use the front texture's exact untrimmed 224px registration.
    const size = tile * (pieceName ? pieceArtScale(pieceName) : 1);
    icon.scale.set(size / Math.max(1, texture.width, texture.height));
    icon.eventMode = 'none';
    return icon;
}
export function harmonyGoal(kind: string, color?: string) {
    switch(kind){
        case 'crate': return harmonyCrate(3);
        case 'lock': case 'colorLock': return harmonyLock(color);
        case 'chain': case 'vine': return harmonyWrap(kind, 3, 'piece-dragon');
        default: return undefined;
    }
}
/** Fitted vines and chains retract from the original carrier; never show the old generic overlay.
 * On carrier replacement, cancellation, or reduced motion the next resting stage resolves immediately. */
type Release = { sprite: Sprite; next?: Container; x: number; y: number; size: number;
    scale: number; elapsed: number; stillHere: () => boolean };
export class HarmonyWrapRelease {
    private readonly active = new Map<string, Release>();
    constructor(private readonly parent: Container) {}
    public get activeCount(){return this.active.size;}
    public finish(key: string) {
        const entry = this.active.get(key);
        if (!entry) return;
        if (entry.next && !entry.next.destroyed) entry.next.alpha = 1;
        if (!entry.sprite.destroyed) entry.sprite.destroy();
        this.active.delete(key);
    }
    public start(key: string, texture: Texture, name: string, x: number, y: number, tile: number,
        next: Container | undefined, stillHere: () => boolean) {
        this.finish(key);
        if (this.active.size >= 24 || !stillHere()) return;
        const sprite = harmonySprite(texture, tile, name);
        sprite.position.set(x,y);
        if(next) next.alpha = 0;
        this.parent.addChild(sprite);
        this.active.set(key,{sprite,next,x,y,size:tile,scale:sprite.scale.x,elapsed:0,stillHere});
    }
    public tick(dt: number) {
        for (const [key, e] of this.active) {
            if (!e.stillHere() || e.next?.destroyed) { this.finish(key); continue; }
            e.elapsed += Math.min(50, Math.max(0, Number.isFinite(dt) ? dt : 0));
            const p = Math.min(1,e.elapsed/220);
            if (p === 1) { this.finish(key); continue; }
            const smooth = p*p*(3-2*p);
            e.sprite.alpha = 1-smooth;
            e.sprite.scale.set(e.scale*(1-.05*smooth),e.scale*(1-.24*smooth));
            e.sprite.position.set(e.x,e.y+e.size*.07*smooth);
            if(e.next) e.next.alpha=smooth;
        }
    }
    public clear(){for(const key of this.active.keys())this.finish(key);}
}
