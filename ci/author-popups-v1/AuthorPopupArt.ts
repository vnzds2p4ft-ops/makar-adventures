import { Assets, Sprite, Texture } from 'pixi.js';

const prefix = 'premium-popups/author-v1/ui/';
const names = ['dialog-frame','header-leaf','button-green','button-wood','button-gold','button-disabled','round-close','reward-pill','extra-moves','exit-map','slider-knob','slider-track','slider-fill','switch-knob','switch-on-track','switch-off-track','reward-star'] as const;
const paths: Record<string,string> = Object.fromEntries(names.map(name => [name, prefix+name+'.webp']));
const home = 'atlantis-j-review/assets/Author_UI_2_1/';
const shop = 'premium-shop/author-v1/ui/';
Object.assign(paths, {
    coin: home+'J1_A10_coin_M.webp', heart: home+'J1_A11_heart_empty.webp',
    'progress_chest_purple': shop+'standard-chest.webp',
    'progress_chest_blue': shop+'super-chest.webp',
    'progress_chest_gold': shop+'epic-chest.webp',
});
const textures = new Map<string,Texture>();
let pending: Promise<void>|undefined;

/** Loaded once alongside the existing common bundle, before constructors run. */
export function loadAuthorPopupArt(): Promise<void> {
    if (pending) return pending;
    pending = (async () => {
        if (typeof document === 'undefined') return;
        const entries = Object.entries(paths);
        for (let i=0;i<entries.length;i+=5) {
            await Promise.all(entries.slice(i,i+5).map(async ([key,src]) => {
                try {
                    const tex = await Assets.load<Texture>(new URL(src,document.baseURI).href);
                    tex.source.scaleMode='linear';
                    if (tex.width>1&&tex.height>1) textures.set(key,tex);
                } catch(error) {
                    console.warn('[Author Popups] Artwork fallback:',key,error);
                }
            }));
        }
    })();
    return pending;
}
export const hasAuthorPopupArt = (name: string) => textures.has(name);
export function authorPopupTexture(name:string,fallback:string):Texture {
    return textures.get(name) ?? Texture.from(fallback);
}
export function authorPopupSprite(name:string,width:number,height:number,fallback?:string):Sprite {
    const t = textures.get(name) ?? (fallback ? Texture.from(fallback) : Texture.EMPTY);
    const sprite = new Sprite(t);
    sprite.anchor.set(.5);
    sprite.width=width; sprite.height=height;
    sprite.visible=!!textures.get(name)||!!fallback;
    sprite.eventMode='none';
    return sprite;
}
