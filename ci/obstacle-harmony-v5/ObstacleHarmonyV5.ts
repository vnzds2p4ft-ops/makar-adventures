/** Approved 2D Harmony 5.3. All health and hit rules remain in ObstacleState. */
import { Assets, Sprite, type Container, type Texture } from 'pixi.js';
export type OrganicKind = 'flower' | 'vegetation';
export type Harmony5Kind = OrganicKind | 'stone';
export function isHarmony5Kind(kind: string): kind is Harmony5Kind {
    return kind === 'flower' || kind === 'vegetation' || kind === 'stone';
}
export function isOrganicKind(kind: string): kind is OrganicKind {
    return kind === 'flower' || kind === 'vegetation';
}
const groups: Record<Harmony5Kind, string[]> = {
    stone: ['stone-1','stone-2','stone-3'],
    flower: ['flower-1','flower-2','flower-3','petal'],
    vegetation: ['vegetation-1','vegetation-2','vegetation-3','twig','leaf'],
};
const textures = new Map<string, Texture>();
const loading = new Map<string, Promise<void>>();
export async function loadHarmony5Art(kinds: readonly Harmony5Kind[]) {
    const names = [...new Set(kinds.flatMap(kind => groups[kind]))];
    await Promise.all(names.map(name => {
        if (textures.has(name)) return Promise.resolve();
        const prior = loading.get(name);
        if (prior) return prior;
        const work = (async () => {
            try {
                const tex = await Assets.load<Texture>({
                    alias: 'obstacle-harmony-v5-' + name,
                    src: new URL('adventure-crafted/obstacle-harmony-v5/' + name + '.webp?v=53', document.baseURI).href,
                });
                textures.set(name, tex);
            } catch (err) {
                console.warn('[Obstacle Harmony 5.3] retained prior art', name, err);
            }
        })().finally(() => loading.delete(name));
        loading.set(name, work);
        return work;
    }));
}
export function harmony5Texture(kind: string, hp: number) {
    return isHarmony5Kind(kind) && hp > 0 ? textures.get(kind + '-' + Math.max(1, Math.min(3, hp))) : undefined;
}
export function harmony5Sprite(texture: Texture, tile: number) {
    const sprite = new Sprite(texture);
    sprite.anchor.set(.5);
    sprite.scale.set(tile / Math.max(1, texture.width, texture.height));
    sprite.eventMode = 'none';
    return sprite;
}
type Fragment = { sprite: Sprite; x: number; y: number; tile: number; bottom: number;
    elapsed: number; life: number; dx: number; spin: number; originAngle: number };
export const organicLimit = 36;
/** All fragments move down from the hit. No radial upward burst or circular mask.
 * Small bounded visual-only effects are cleared on reset, destroy and reduced motion. */
export class OrganicFall53 {
    private readonly active: Fragment[] = [];
    constructor(private readonly parent: Container) {}
    public get activeCount() { return this.active.length; }
    public start(kind: OrganicKind, previousHp: number, x: number, y: number, tile: number, bottom: number) {
        if (!(tile > 0) || !Number.isFinite(bottom)) return;
        const count = kind === 'flower' ? (previousHp === 3 ? 1 : 2) : previousHp === 1 ? 3 : 4;
        for (let j = 0; j < count && this.active.length < organicLimit; j++) {
            const name = kind === 'flower' ? 'petal' : j === 0 ? 'twig' : 'leaf';
            const tex = textures.get(name);
            if (!tex) continue;
            const size = tile * (name === 'petal' ? .35 : name === 'twig' ? .32 : .20);
            const icon = harmony5Sprite(tex, size);
            const side = j % 2 ? 1 : -1;
            const ox = x + (j - (count - 1) / 2) * tile * .19;
            const oy = y + (previousHp === 3 ? -.22 : previousHp === 2 ? -.03 : .17) * tile + (j % 2) * tile * .07;
            const startAngle = side * (.15 + j * .18);
            icon.position.set(ox, oy);
            icon.rotation = startAngle;
            this.parent.addChild(icon);
            this.active.push({sprite:icon,x:ox,y:oy,tile,bottom,elapsed:0,life:Math.min(1250,Math.max(380,400+90*Math.max(0,(bottom-oy)/tile))),dx:side * tile*.23,spin:side * (1.3+j*.19),originAngle:startAngle});
        }
    }
    public tick(dt: number) {
        const elapsed = Math.max(0, Math.min(50, Number.isFinite(dt) ? dt : 0));
        for (let i = this.active.length - 1; i >= 0; i--) {
            const e = this.active[i];
            e.elapsed += elapsed;
            const f = Math.min(1, e.elapsed / e.life);
            e.sprite.position.set(e.x + e.dx * Math.sin(f * Math.PI * 1.25), e.y + Math.max(e.tile, e.bottom-e.y+e.tile) * (.08*f+.92*f*f));
            e.sprite.rotation = e.originAngle + e.spin * f;
            const beyond = Math.max(0, (e.sprite.y - e.bottom) / e.tile);
            e.sprite.alpha = Math.max(0, 1-beyond);
            if (f >= 1 || beyond >= 1 || e.sprite.destroyed) {
                if (!e.sprite.destroyed) e.sprite.destroy();
                this.active.splice(i,1);
            }
        }
    }
    public clear() {
        for (const e of this.active) if (!e.sprite.destroyed) e.sprite.destroy();
        this.active.length = 0;
    }
}
