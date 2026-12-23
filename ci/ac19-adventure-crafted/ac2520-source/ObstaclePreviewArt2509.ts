import { Assets, Rectangle, Texture } from 'pixi.js';
import {
    fieldColors,
    fieldDirections,
    type FieldColor,
    type FieldDirection,
    type FieldObstacleKind,
    type HazardPhase,
} from '../match3/ObstacleField2508';
import { hazardPreviewModes, type ObstaclePreviewMode } from '../match3/ObstaclePreview2509';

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
export const v2ArtStages2511 = [
    ...['rayIdol', 'dinoEgg', 'coconut'].flatMap((kind) => [0, 1, 2, 3].map((stage) => kind + '-' + stage)),
    ...fieldDirections.flatMap((direction) => [0, 1, 2, 3].map((stage) => 'turtle-' + direction + '-' + stage)),
];
export const v2ArtStages2512 = [
    'magicTrap-0',
    'magicTrap-1',
    'magicTrap-2',
    'freeze-1',
    'frostWarning-1',
    'vortexWarning-1',
    'frostTotem-1',
    'frostTotem-2',
    'frostTotem-cooldown-1',
    'frostTotem-cooldown-2',
    'sandVortex-1',
    'sandVortex-2',
    'sandVortex-cooldown-1',
    'sandVortex-cooldown-2',
    'pearlShell-0',
    'pearlShell-1',
    'pearlShell-2',
];
export const v2ArtStages2513 = [
    ...['parrot', 'seeds', 'ancientStatue', 'atlantisHeart'].flatMap((kind) => [0, 1, 2, 3].map((stage) => kind + '-' + stage)),
    'heartRune-0', 'heartRune-1',
];
export const v2ArtStages2514 = [
    ...[0, 1, 2, 3, 4].map((stage) => 'rotatingDisc-' + stage),
    ...[0, 1, 2].map((stage) => 'glowingMushrooms-' + stage),
    ...['dinoCage', 'windTotem'].flatMap((kind) => [0, 1, 2, 3].map((stage) => kind + '-' + stage)),
    ...[0, 1, 2, 3].flatMap((after) => [1, 2, 3, 4, 5].map((frame) => 'rotatingDisc-turn-' + after + '-' + frame)),
];
export const v2ArtStages2515 = [
    ...['seekerBird', 'stormCrystal', 'shockTotem'].flatMap((kind) => [0, 1, 2, 3].map((stage) => kind + '-' + stage)),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((mask) => 'treasury-' + mask),
    ...[0, 1, 2].map((index) => 'treasuryKey-' + index),
    'seekerFlight-1', 'stormTarget-1', 'shockTarget-1',
];
export const v2ArtStages2516 = [
    ...['fruitVine', 'sarcophagus', 'iceGuardian'].flatMap((kind) => [0, 1, 2, 3].map((stage) => kind + '-' + stage)),
    ...[0, 1, 2, 3, 4].map((stage) => 'ancientGolem-' + stage),
    ...[1, 2, 3].map((stage) => 'iceGuardian-cooldown-' + stage),
    'guardianWarning-1', 'guardianFreeze-1',
];
export const v2ArtStages2517 = [
    ...[0, 1, 2, 3].flatMap((glyph) => [0, 1, 2].map((stage) => 'pairedRune-' + glyph + '-' + stage)),
    ...['reinforcedChain', 'lightningOrb'].flatMap((kind) => [0, 1, 2, 3].map((stage) => kind + '-' + stage)),
    ...fieldDirections.flatMap((direction) => [0, 1, 2, 3].map((stage) => 'sandWorm-' + direction + '-' + stage)),
    'wormTrail-1', 'lightningTarget-1',
];
export const v2ArtStages2518 = [
    ...[0, 1, 2, 3].map((stage) => 'magma-' + stage),
    'regeneratingCrystal-0-0', 'regeneratingCrystal-1-0', 'regeneratingCrystal-1-1', 'regeneratingCrystal-2-0', 'regeneratingCrystal-2-1', 'regeneratingCrystal-3-0',
    ...[0, 1, 2].map((stage) => 'sandAmphora-' + stage),
    'sandAmphoraFill-0', 'sandAmphoraFill-1',
    ...fieldColors.flatMap((color) => [0, 1, 2, 3].map((stage) => 'magicBarrier-' + color + '-' + stage)),
];
export const v2ArtStages2519 = [
    ...fieldDirections.flatMap(direction => [0,1,2].map(stage => 'movingPlatform-' + direction + '-' + stage)),
    ...[0,1,2,3].map(stage => 'waterAltar-' + stage),
    ...fieldColors.flatMap(color => [0,1,2,3].map(stage => 'prismCrystal-' + color + '-' + stage)),
    ...fieldDirections.flatMap(direction => [0,1,2,3].map(stage => 'movingGuardian-' + direction + '-' + stage)),
    'prismTarget-1',
];
export const v2ArtStages2520 = [
    ...fieldColors.flatMap(color => [0,1,2,3].map(stage => 'chameleon-' + color + '-' + stage)),
    'magicVortex-0','magicVortex-1','magicVortex-2','magicVortex-3',
    'magicVortex-cooldown-1','magicVortex-cooldown-2','magicVortex-cooldown-3',
    'vortexPullTarget-1',
];
const textures = new Map<string, Texture>();
let loading2520: Promise<void> | undefined;
let loading2519: Promise<void> | undefined;
let loading2518: Promise<void> | undefined;
let loading2517: Promise<void> | undefined;
let loading2516: Promise<void> | undefined;
let loading2515: Promise<void> | undefined;
let loading2514: Promise<void> | undefined;
let loading2513: Promise<void> | undefined;
let loading2512: Promise<void> | undefined;
let loading2511: Promise<void> | undefined;
let loading2510: Promise<void> | undefined;
let loading: Promise<void> | undefined;
export function loadV2ObstacleArt(mode?: ObstaclePreviewMode): Promise<void> {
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
    if (mode && ['chameleon','magicvortex','mixed12'].includes(mode)) {
        if (!loading2520) {
            loading2520 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({ alias: 'ac2520-obstacles-atlas', src: new URL('adventure-crafted/obstacles2520/atlas.webp', document.baseURI).href });
                    for (const [i,name] of v2ArtStages2520.entries())
                        textures.set(name,new Texture({source:atlas.source,frame:new Rectangle((i%8)*196+2,Math.floor(i/8)*196+2,192,192)}));
                } catch(err) {
                    console.warn('[AC.25.20] Obstacle art fallback',err);
                    loading2520=undefined;
                }
            })();
        }
        return Promise.all([loading,loading2520]).then(()=>undefined);
    }
    if (mode && ['platform','wateraltar','prism','patrol','mixed11'].includes(mode)) {
        if (!loading2519) {
            loading2519 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({ alias: 'ac2519-obstacles-atlas', src: new URL('adventure-crafted/obstacles2519/atlas.webp', document.baseURI).href });
                    for (const [i,name] of v2ArtStages2519.entries())
                        textures.set(name,new Texture({source:atlas.source,frame:new Rectangle((i%8)*196+2, Math.floor(i/8)*196+2,192,192)}));
                } catch(err) {
                    console.warn('[AC.25.19] Obstacle art fallback',err);
                    loading2519=undefined;
                }
            })();
        }
        return Promise.all([loading,loading2519]).then(()=>undefined);
    }
    if (mode && ['magma', 'regeneration', 'sandamphora', 'barrier', 'mixed10'].includes(mode)) {
        if (!loading2518) {
            loading2518 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({ alias: 'ac2518-obstacles-atlas', src: new URL('adventure-crafted/obstacles2518/atlas.webp', document.baseURI).href });
                    for (const [i, name] of v2ArtStages2518.entries())
                        textures.set(name, new Texture({ source: atlas.source, frame: new Rectangle((i % 8) * 196 + 2, Math.floor(i / 8) * 196 + 2, 192, 192) }));
                } catch (err) {
                    console.warn('[AC.25.18] Obstacle art fallback', err);
                    loading2518 = undefined;
                }
            })();
        }
        return Promise.all([loading, loading2518]).then(() => undefined);
    }
    if (mode && ['runes', 'chains', 'worm', 'lightning', 'mixed9'].includes(mode)) {
        if (!loading2517) {
            loading2517 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({ alias: 'ac2517-obstacles-atlas', src: new URL('adventure-crafted/obstacles2517/atlas.webp', document.baseURI).href });
                    for (const [i, name] of v2ArtStages2517.entries())
                        textures.set(name, new Texture({ source: atlas.source, frame: new Rectangle((i % 8) * 196 + 2, Math.floor(i / 8) * 196 + 2, 192, 192) }));
                } catch (err) {
                    console.warn('[AC.25.17] Obstacle art fallback', err);
                    loading2517 = undefined;
                }
            })();
        }
        return Promise.all([loading, loading2517]).then(() => undefined);
    }
    if (mode && ['vine', 'sarcophagus', 'golem', 'guardian', 'mixed8'].includes(mode)) {
        if (!loading2516) {
            loading2516 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({ alias: 'ac2516-obstacles-atlas', src: new URL('adventure-crafted/obstacles2516/atlas.webp', document.baseURI).href });
                    for (const [i, name] of v2ArtStages2516.entries())
                        textures.set(name, new Texture({ source: atlas.source, frame: new Rectangle((i % 6) * 196 + 2, Math.floor(i / 6) * 196 + 2, 192, 192) }));
                } catch (err) {
                    console.warn('[AC.25.16] Obstacle art fallback', err);
                    loading2516 = undefined;
                }
            })();
        }
        return Promise.all([loading, loading2516]).then(() => undefined);
    }
    if (mode && ['seeker', 'storm', 'shock', 'treasury', 'mixed7'].includes(mode)) {
        if (!loading2515) {
            loading2515 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({ alias: 'ac2515-obstacles-atlas', src: new URL('adventure-crafted/obstacles2515/atlas.webp', document.baseURI).href });
                    for (const [i, name] of v2ArtStages2515.entries())
                        textures.set(name, new Texture({ source: atlas.source, frame: new Rectangle((i % 6) * 196 + 2, Math.floor(i / 6) * 196 + 2, 192, 192) }));
                } catch (err) {
                    console.warn('[AC.25.15] Obstacle art fallback', err);
                    loading2515 = undefined;
                }
            })();
        }
        const extra: Promise<void>[] = mode === 'seeker' ? [loadV2ObstacleArt('pearl'), loadV2ObstacleArt('seeds')] : [];
        return Promise.all([loading, loading2515, ...extra]).then(() => undefined);
    }
    if (mode && ['disc', 'mushrooms', 'cage', 'wind', 'mixed6'].includes(mode)) {
        if (!loading2514) {
            loading2514 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({ alias: 'ac2514-obstacles-atlas', src: new URL('adventure-crafted/obstacles2514/atlas.webp', document.baseURI).href });
                    for (const [i, name] of v2ArtStages2514.entries())
                        textures.set(name, new Texture({ source: atlas.source, frame: new Rectangle((i % 6) * 196 + 2, Math.floor(i / 6) * 196 + 2, 192, 192) }));
                } catch (err) {
                    console.warn('[AC.25.14] Obstacle art fallback', err);
                    loading2514 = undefined;
                }
            })();
        }
        return Promise.all([loading, loading2514]).then(() => undefined);
    }
    if (mode && ['parrot', 'seeds', 'statue', 'heart', 'mixed5'].includes(mode)) {
        if (!loading2513) {
            loading2513 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({
                        alias: 'ac2513-obstacles-atlas',
                        src: new URL('adventure-crafted/obstacles2513/atlas.webp', document.baseURI).href,
                    });
                    for (const [i, name] of v2ArtStages2513.entries())
                        textures.set(name, new Texture({ source: atlas.source, frame: new Rectangle((i % 6) * 196 + 2, Math.floor(i / 6) * 196 + 2, 192, 192) }));
                } catch (err) {
                    console.warn('[AC.25.13] Obstacle art fallback', err);
                    loading2513 = undefined;
                }
            })();
        }
        return Promise.all([loading, loading2513]).then(() => undefined);
    }
    if (mode && hazardPreviewModes.includes(mode)) {
        if (!loading2512) {
            loading2512 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({
                        alias: 'ac2512-obstacles-atlas',
                        src: new URL('adventure-crafted/obstacles2512/atlas.webp', document.baseURI).href,
                    });
                    for (const [i, name] of v2ArtStages2512.entries())
                        textures.set(
                            name,
                            new Texture({
                                source: atlas.source,
                                frame: new Rectangle((i % 6) * 196 + 2, Math.floor(i / 6) * 196 + 2, 192, 192),
                            }),
                        );
                } catch (err) {
                    console.warn('[AC.25.12] Obstacle art fallback', err);
                    loading2512 = undefined;
                }
            })();
        }
        return Promise.all([loading, loading2512]).then(() => undefined);
    }
    if (mode && ['idol', 'egg', 'turtle', 'coconut', 'mixed3'].includes(mode)) {
        if (!loading2511) {
            loading2511 = (async () => {
                try {
                    const atlas = await Assets.load<Texture>({
                        alias: 'ac2511-obstacles-atlas',
                        src: new URL('adventure-crafted/obstacles2511/atlas.webp', document.baseURI).href,
                    });
                    for (const [i, name] of v2ArtStages2511.entries())
                        textures.set(
                            name,
                            new Texture({
                                source: atlas.source,
                                frame: new Rectangle((i % 8) * 196 + 2, Math.floor(i / 8) * 196 + 2, 192, 192),
                            }),
                        );
                } catch (err) {
                    console.warn('[AC.25.11] Obstacle art fallback', err);
                    loading2511 = undefined;
                }
            })();
        }
        return Promise.all([loading, loading2511]).then(() => undefined);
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
export function v2Texture(
    kind: FieldObstacleKind,
    stage: number,
    color?: FieldColor,
    direction?: FieldDirection,
    phase?: HazardPhase,
) {
    const variant = kind === 'turtle' || kind === 'sandWorm' || kind === 'movingPlatform' || kind === 'movingGuardian' ? (direction ?? 'right') : phase === 'cooldown' ? 'cooldown' : kind === 'gemChest' || kind === 'magicCrystal' || kind === 'magicBarrier' || kind === 'prismCrystal' || kind === 'chameleon' ? color : undefined;
    return textures.get(kind + '-' + (variant ? variant + '-' : '') + stage);
}
export function v2HazardTexture(name: 'freeze' | 'frostWarning' | 'vortexWarning' | 'vortexPullTarget') {
    return textures.get(name + '-1');
}
/** Real fixed-camera angular renders, not an affine rotation of the projected disc. */
export function v2DiscTurnTexture(after: number, fraction: number) {
    const frame = Math.max(0, Math.min(6, Math.floor(fraction * 6)));
    return frame === 0 ? v2Texture('rotatingDisc', after + 1) : frame === 6 ? v2Texture('rotatingDisc', after) : textures.get('rotatingDisc-turn-' + after + '-' + frame);
}
export function v2RegeneratingTexture(stage: number, wait: number) { return textures.get('regeneratingCrystal-' + stage + '-' + wait); }
export function v2GuardianTexture(name: 'warning' | 'freeze') { return textures.get((name === 'warning' ? 'guardianWarning' : 'guardianFreeze') + '-1'); }
export function v2TreasuryTexture(mask: number) { return textures.get('treasury-' + mask); }
export function v2TreasuryKeyTexture(index: number) { return textures.get('treasuryKey-' + index); }
export function v2SeekerFlightTexture() { return textures.get('seekerFlight-1'); }
export function v2PairTexture(glyph: number, stage: number) { return textures.get('pairedRune-' + glyph + '-' + stage); }
export function v2WormTrailTexture() { return textures.get('wormTrail-1'); }
export function v2StrikeTexture(kind: 'stormCrystal' | 'shockTotem' | 'lightningOrb' | 'prismCrystal') { return textures.get((kind === 'stormCrystal' ? 'stormTarget' : kind === 'lightningOrb' ? 'lightningTarget' : kind === 'prismCrystal' ? 'prismTarget' : 'shockTarget') + '-1'); }
export function v2RuneTexture(charged: boolean) {
    return textures.get('heartRune-' + Number(charged));
}
export function v2RelicTexture() {
    return textures.get('relic-1');
}
export function v2GoalTexture(kind: FieldObstacleKind) {
    if (kind === 'ancientAltar') return v2RelicTexture() ?? Texture.EMPTY;
    if (kind === 'gemChest') return v2Texture(kind, 0, 'coral') ?? Texture.EMPTY;
    if (kind === 'magicCrystal') return v2Texture(kind, 3, 'leaf') ?? Texture.EMPTY;
    if (kind === 'rayIdol') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'dinoEgg' || kind === 'coconut' || kind === 'turtle') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'fruitVine' || kind === 'sarcophagus' || kind === 'iceGuardian') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'regeneratingCrystal') return v2RegeneratingTexture(3, 0) ?? Texture.EMPTY;
    if (kind === 'sandAmphora' || kind === 'sandAmphoraFill') return v2Texture('sandAmphora', 2) ?? Texture.EMPTY;
    if (kind === 'magicBarrier') return v2Texture(kind, 3, 'coral') ?? Texture.EMPTY;
    if (kind === 'chameleon') return v2Texture(kind,3,'leaf') ?? Texture.EMPTY;
    if (kind === 'magicVortex') return v2Texture(kind,3) ?? Texture.EMPTY;
    if (kind === 'movingPlatform') return v2Texture(kind,2,undefined,'right') ?? Texture.EMPTY;
    if (kind === 'waterAltar') return v2Texture(kind,3) ?? Texture.EMPTY;
    if (kind === 'prismCrystal') return v2Texture(kind,3,'coral') ?? Texture.EMPTY;
    if (kind === 'movingGuardian') return v2Texture(kind,3,undefined,'down') ?? Texture.EMPTY;
    if (kind === 'magma') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'pairedRune') return v2PairTexture(0, 2) ?? Texture.EMPTY;
    if (kind === 'reinforcedChain' || kind === 'sandWorm' || kind === 'lightningOrb') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'ancientGolem') return v2Texture(kind, 4) ?? Texture.EMPTY;
    if (kind === 'treasury') return v2TreasuryTexture(7) ?? Texture.EMPTY;
    if (kind === 'treasuryKey') return v2TreasuryKeyTexture(0) ?? Texture.EMPTY;
    if (kind === 'stormCrystal' || kind === 'shockTotem' || kind === 'seekerBird') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'rotatingDisc') return v2Texture(kind, 4) ?? Texture.EMPTY;
    if (kind === 'glowingMushrooms') return v2Texture(kind, 2) ?? Texture.EMPTY;
    if (kind === 'dinoCage') return v2Texture(kind, 0) ?? Texture.EMPTY;
    if (kind === 'windTotem') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'parrot') return v2Texture(kind, 0) ?? Texture.EMPTY;
    if (kind === 'seeds' || kind === 'ancientStatue' || kind === 'atlantisHeart') return v2Texture(kind, 3) ?? Texture.EMPTY;
    if (kind === 'pearlShell') return v2Texture(kind, 0) ?? Texture.EMPTY;
    if (kind === 'magicTrap') return v2Texture(kind, 2) ?? Texture.EMPTY;
    if (kind === 'sealedAmphora') return v2Texture(kind, 3) ?? Texture.EMPTY;
    return v2Texture(kind, kind === 'crate' ? 3 : kind === 'magicWater' ? 1 : 2) ?? Texture.EMPTY;
}
