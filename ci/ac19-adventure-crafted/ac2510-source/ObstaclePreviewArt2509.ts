import { Assets, Rectangle, Texture } from 'pixi.js';
import { fieldColors, type FieldColor, type FieldObstacleKind } from '../match3/ObstacleField2508';
import type { ObstaclePreviewMode } from '../match3/ObstaclePreview2509';

export const v2ArtStages = [
    'crate-1',
    'crate-2',
    'crate-3',
    'magicWater-1',
    'moss-1',
    'moss-2',
    'iceV2-1',
    'iceV2-2',
    'ancientAltar-0',
    'ancientAltar-1',
    'ancientAltar-2',
    'ancientAltar-3',
    'relic-1',
] as const;
export const v2ArtStages2510 = [
    ...fieldColors.flatMap((color) => [3, 2, 1, 0].map((stage) => 'gemChest-' + color + '-' + stage)),
    ...fieldColors.flatMap((color) => [0, 1, 2, 3].map((stage) => 'magicCrystal-' + color + '-' + stage)),
    'sealedAmphora-1',
    'sealedAmphora-2',
    'sealedAmphora-3',
    'sand-1',
    'sand-2',
];
const textures = new Map<string, Texture>();
let loading2510: Promise<void> | undefined;
let loading: Promise<void> | undefined;
export function loadV2ObstacleArt(mode?: ObstaclePreviewMode) {
    if (!loading) {
        loading = Promise.all(
            v2ArtStages.map(async (name) => {
                try {
                    const texture = await Assets.load<Texture>({
                        alias: 'ac2509-obstacle-' + name,
                        src: new URL('adventure-crafted/obstacles2509/' + name + '.webp', document.baseURI).href,
                    });
                    textures.set(name, texture);
                } catch (err) {
                    console.warn('[AC.25.09] Obstacle art fallback', name, err);
                }
            }),
        ).then(() => {});
    }
    if (!mode || !['chest', 'amphora', 'crystal', 'sand', 'mixed2'].includes(mode)) return loading;
    if (!loading2510) {
        loading2510 = (async () => {
            try {
                const atlas = await Assets.load<Texture>({
                    alias: 'ac2510-obstacles-atlas',
                    src: new URL('adventure-crafted/obstacles2510/atlas.webp', document.baseURI).href,
                });
                for (const [i, name] of v2ArtStages2510.entries()) {
                    textures.set(
                        name,
                        new Texture({
                            source: atlas.source,
                            frame: new Rectangle((i % 8) * 196 + 2, Math.floor(i / 8) * 196 + 2, 192, 192),
                        }),
                    );
                }
            } catch (err) {
                console.warn('[AC.25.10] Obstacle art fallback', err);
                loading2510 = undefined;
            }
        })();
    }
    return Promise.all([loading, loading2510]).then(() => undefined);
}
export function v2Texture(kind: FieldObstacleKind, stage: number, color?: FieldColor) {
    return textures.get(kind + '-' + (color ? color + '-' : '') + stage);
}
export function v2RelicTexture() {
    return textures.get('relic-1');
}
export function v2GoalTexture(kind: FieldObstacleKind) {
    if (kind === 'ancientAltar') return v2RelicTexture() ?? Texture.EMPTY;
    if (kind === 'gemChest') return v2Texture(kind, 0, 'coral') ?? Texture.EMPTY;
    if (kind === 'magicCrystal') return v2Texture(kind, 3, 'leaf') ?? Texture.EMPTY;
    if (kind === 'sealedAmphora') return v2Texture(kind, 3) ?? Texture.EMPTY;
    return v2Texture(kind, kind === 'crate' ? 3 : kind === 'magicWater' ? 1 : 2) ?? Texture.EMPTY;
}
