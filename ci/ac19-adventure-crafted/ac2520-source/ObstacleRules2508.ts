/** One source of truth for cell occupancy, hit acceptance and visible stages. */
export type ObstacleLayerKind = 'ground' | 'cover' | 'solid' | 'device' | 'free';
export type HitMode = 'near' | 'direct' | 'bonus' | 'adjacent' | 'match-adjacent' | 'none';
export type ObstacleRule = Readonly<{
    layer: ObstacleLayerKind;
    blocks: boolean;
    showsPiece: boolean;
    matchesThrough: boolean;
    hit: HitMode;
    stages?: number;
}>;
const rule = (
    layer: ObstacleLayerKind,
    hit: HitMode,
    stages?: number,
    matchesThrough = false,
    showsPiece = layer === 'cover',
): ObstacleRule => ({ layer, hit, stages, matchesThrough, showsPiece, blocks: layer === 'solid' || layer === 'cover' });
const fallback = rule('free', 'none');
const rules: Readonly<Record<string, ObstacleRule>> = {
    ice: rule('cover', 'near', 2, true),
    vine: rule('cover', 'near', 3, true),
    crate: rule('solid', 'near', 3),
    flower: rule('cover', 'near', 3),
    vegetation: rule('cover', 'near', 3),
    stone: rule('solid', 'bonus'),
    shell: rule('solid', 'bonus'),
    lock: rule('cover', 'none'),
    colorLock: rule('cover', 'none'),
    generator: rule('solid', 'none'),
    honey: rule('cover', 'near'),
    chain: rule('cover', 'near'),
    hidden: rule('free', 'direct'),
    storyItem: rule('free', 'direct'),
    layered: rule('free', 'direct'),
    key: rule('free', 'direct'),
    ball: rule('free', 'direct'),
    gear: rule('device', 'direct'),
    platform: rule('device', 'bonus'),
    idol: rule('device', 'bonus'),
    chest: rule('free', 'adjacent'),
    portal: rule('device', 'none'),
    fountain: rule('device', 'none'),
    // V2: independently authored positive ground layers and visible charge.
    magicWater: rule('ground', 'none'),
    moss: rule('ground', 'direct', 2, false, true),
    ancientAltar: rule('solid', 'near', 3),
    // New ice only chips when the actual covered cell participates.
    iceV2: rule('cover', 'direct', 2, true),
    gemChest: rule('solid', 'near', 3),
    sealedAmphora: rule('solid', 'near', 3),
    magicCrystal: rule('solid', 'near', 3),
    sand: rule('ground', 'direct', 2, false, true),
    rayIdol: rule('solid', 'adjacent', 3),
    dinoEgg: rule('solid', 'near', 3),
    turtle: rule('solid', 'near', 3),
    coconut: rule('solid', 'near', 3),
    magicTrap: rule('ground', 'adjacent', 1, false, true),
    frostTotem: rule('solid', 'near', 2),
    sandVortex: rule('solid', 'near', 2),
    pearlShell: rule('solid', 'near', 2),
    parrot: rule('solid', 'adjacent', 3),
    seeds: rule('ground', 'near', 3, false, true),
    ancientStatue: rule('solid', 'adjacent', 3),
    atlantisHeart: rule('solid', 'adjacent', 3),
    rotatingDisc: rule('solid', 'adjacent', 4),
    glowingMushrooms: rule('ground', 'direct', 2, false, true),
    dinoCage: rule('solid', 'adjacent', 3),
    windTotem: rule('solid', 'adjacent', 3),
    seekerBird: rule('solid', 'match-adjacent', 3),
    stormCrystal: rule('solid', 'bonus', 3),
    shockTotem: rule('solid', 'match-adjacent', 3),
    treasury: rule('solid', 'none', 3),
    treasuryKey: rule('ground', 'direct', 1, false, true),
    fruitVine: rule('ground', 'near', 3, false, true),
    sarcophagus: rule('solid', 'bonus', 3),
    ancientGolem: rule('solid', 'adjacent', 4),
    iceGuardian: rule('solid', 'adjacent', 3),
    pairedRune: rule('ground', 'direct', 2, false, true),
    reinforcedChain: rule('cover', 'adjacent', 3),
    sandWorm: rule('solid', 'adjacent', 3),
    lightningOrb: rule('solid', 'match-adjacent', 3),
    magma: rule('ground', 'direct', 3, false, true),
    regeneratingCrystal: rule('solid', 'adjacent', 3),
    sandAmphora: rule('solid', 'adjacent', 2),
    sandAmphoraFill: rule('ground', 'direct', 1, false, true),
    magicBarrier: rule('solid', 'adjacent', 3),
    movingPlatform: rule('ground', 'direct', 2, false, true),
    waterAltar: rule('solid', 'match-adjacent', 3),
    prismCrystal: rule('solid', 'match-adjacent', 3),
    movingGuardian: rule('solid', 'adjacent', 3),
    chameleon: rule('solid', 'adjacent', 3),
    magicVortex: rule('solid', 'adjacent', 3),
};
export function obstacleRule(kind: string): ObstacleRule {
    return Object.prototype.hasOwnProperty.call(rules, kind) ? rules[kind] : fallback;
}
export function acceptsObstacleImpact(kind: string, distance: number, special: boolean): boolean {
    if (!Number.isInteger(distance) || distance < 0 || (special && distance !== 0)) return false;
    switch (obstacleRule(kind).hit) {
        case 'near':
            return distance <= 1;
        case 'direct':
            return distance === 0;
        case 'bonus':
            return special && distance === 0;
        case 'match-adjacent':
            return !special && distance === 1;
        case 'adjacent':
            return special ? distance === 0 : distance === 1;
        default:
            return false;
    }
}
