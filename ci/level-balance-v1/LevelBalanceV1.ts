import type { LevelSpec } from './Campaign';

/** Fixed level-specific V1 balance. Index 0 is level 1, not an adaptive formula.
 * Columns: encounter mode (null = legacy), exact previous moves, V1 moves,
 * and goal name / exact previous count / V1 count. */
type GoalRow = readonly [string, number, number];
type BalanceRow = readonly [string | null, number, number, readonly GoalRow[]];
export const levelBalanceV1: readonly BalanceRow[] = [
    [null,14,14,[["piece-dragon",18,18],["piece-frog",18,18]]], // 1
    [null,14,14,[["piece-frog",15,15],["piece-newt",18,18]]], // 2
    [null,14,14,[["piece-newt",16,16],["piece-snake",19,19]]], // 3
    [null,14,14,[["piece-snake",16,16],["piece-dragon",20,20]]], // 4
    [null,14,14,[["piece-dragon",16,16],["piece-frog",21,21]]], // 5
    [null,15,11,[["piece-frog",22,22],["obstacle-ice",4,4]]], // 6
    [null,11,12,[["piece-newt",17,23],["obstacle-ice",4,4]]], // 7
    [null,14,12,[["piece-snake",17,17],["obstacle-vine",5,5]]], // 8
    [null,13,13,[["piece-dragon",18,18],["obstacle-vine",5,5]]], // 9
    [null,12,11,[["piece-frog",18,18],["obstacle-crate",6,6]]], // 10
    [null,15,12,[["piece-newt",18,18],["obstacle-crate",6,6]]], // 11
    [null,21,17,[["piece-snake",19,19],["obstacle-stone",7,7]]], // 12
    [null,17,14,[["piece-dragon",19,19],["obstacle-stone",7,7]]], // 13
    [null,14,11,[["piece-frog",19,19],["obstacle-ice",8,8]]], // 14
    [null,14,12,[["piece-newt",20,20],["obstacle-ice",8,8]]], // 15
    [null,10,12,[["piece-snake",20,20],["obstacle-vine",9,9]]], // 16
    [null,19,17,[["piece-dragon",20,20],["obstacle-vine",9,9]]], // 17
    ["crate",18,14,[["obstacle-v2-crate",3,3],["piece-snake",13,13]]], // 18
    [null,15,15,[["piece-newt",21,21],["obstacle-crate",10,10]]], // 19
    [null,37,33,[["piece-snake",21,21],["obstacle-stone",11,11]]], // 20
    ["water",21,16,[["obstacle-v2-magicWater",15,15],["piece-snake",13,13]]], // 21
    [null,23,19,[["piece-frog",22,22],["obstacle-ice",12,12]]], // 22
    ["crate",17,13,[["obstacle-v2-crate",3,3],["piece-frog",14,20]]], // 23
    ["moss",18,14,[["obstacle-v2-moss",3,3],["piece-newt",14,14]]], // 24
    [null,15,15,[["piece-dragon",23,23],["obstacle-vine",13,13]]], // 25
    ["crate",17,13,[["obstacle-v2-crate",3,3],["piece-dragon",14,20]]], // 26
    ["ice",18,14,[["obstacle-v2-iceV2",3,3],["piece-frog",14,14]]], // 27
    [null,21,20,[["piece-snake",24,24],["obstacle-chain",14,14]]], // 28
    ["moss",17,13,[["obstacle-v2-moss",3,3],["piece-snake",14,20]]], // 29
    [null,21,19,[["piece-frog",25,25],["obstacle-chain",14,14]]], // 30
    ["altar",23,18,[["obstacle-v2-ancientAltar",3,3],["piece-newt",14,14]]], // 31
    ["ice",19,13,[["obstacle-v2-iceV2",3,3],["piece-snake",14,20]]], // 32
    ["mixed",25,18,[["obstacle-v2-crate",3,3],["obstacle-v2-magicWater",15,15],["obstacle-v2-moss",3,3],["obstacle-v2-ancientAltar",3,3]]], // 33
    ["chest",20,15,[["obstacle-v2-gemChest",2,2],["piece-frog",15,15]]], // 34
    ["ice",19,12,[["obstacle-v2-iceV2",3,3],["piece-newt",15,15]]], // 35
    [null,11,12,[["piece-frog",25,25],["obstacle-chain",6,6]]], // 36
    ["amphora",20,15,[["obstacle-v2-sealedAmphora",3,3],["piece-dragon",15,15]]], // 37
    ["crate",19,13,[["obstacle-v2-crate",3,3],["piece-frog",15,21]]], // 38
    [null,13,13,[["piece-dragon",26,26],["obstacle-ice",6,6]]], // 39
    ["crystal",21,32,[["obstacle-v2-magicCrystal",2,2],["piece-dragon",15,15]]], // 40
    ["altar",21,14,[["obstacle-v2-ancientAltar",3,3],["piece-frog",15,15]]], // 41
    [null,10,10,[["piece-snake",26,26],["obstacle-stone",3,3]]], // 42
    [null,10,10,[["piece-dragon",21,21],["obstacle-chain",6,6]]], // 43
    ["sand",18,14,[["obstacle-v2-sand",3,3],["piece-dragon",16,16]]], // 44
    [null,10,12,[["piece-newt",27,27],["obstacle-flower",3,3]]], // 45
    ["mixed2",23,38,[["obstacle-v2-gemChest",1,1],["obstacle-v2-magicCrystal",1,1],["obstacle-v2-sealedAmphora",2,2],["obstacle-v2-sand",3,3]]], // 46
    ["idol",21,19,[["obstacle-v2-rayIdol",4,4],["piece-snake",16,16]]], // 47
    [null,10,10,[["piece-frog",29,29],["obstacle-colorLock",5,5]]], // 48
    [null,13,11,[["piece-dragon",20,20],["obstacle-ice",4,4]]], // 49
    ["egg",20,15,[["obstacle-v2-dinoEgg",3,3],["piece-snake",16,16]]], // 50
    [null,15,12,[["piece-newt",22,22],["obstacle-vine",6,6]]], // 51
    [null,13,13,[["piece-snake",23,23],["obstacle-flower",4,4]]], // 52
    ["turtle",18,14,[["obstacle-v2-turtle",2,2],["piece-newt",16,16]]], // 53
    [null,26,22,[["piece-frog",25,25],["obstacle-vegetation",6,6]]], // 54
    [null,13,12,[["piece-newt",26,26],["obstacle-chain",4,4]]], // 55
    ["moss",19,13,[["obstacle-v2-moss",3,3],["piece-frog",17,23]]], // 56
    ["coconut",20,15,[["obstacle-v2-coconut",3,3],["piece-newt",17,17]]], // 57
    [null,10,12,[["piece-frog",29,29],["obstacle-stone",3,3]]], // 58
    ["mixed3",25,18,[["obstacle-v2-rayIdol",2,2],["obstacle-v2-dinoEgg",1,1],["obstacle-v2-turtle",1,1],["obstacle-v2-coconut",1,1]]], // 59
    ["trap",20,15,[["obstacle-v2-magicTrap",2,2],["piece-newt",17,17]]], // 60
    [null,15,15,[["piece-dragon",33,33],["obstacle-chain",4,4]]], // 61
    ["turtle",19,13,[["obstacle-v2-turtle",2,2],["piece-dragon",17,23]]], // 62
    ["frost",18,14,[["obstacle-v2-frostTotem",2,2],["piece-frog",17,17]]], // 63
    [null,15,12,[["piece-snake",27,27],["obstacle-honey",2,2]]], // 64
    ["crate",19,12,[["obstacle-v2-crate",3,3],["piece-snake",17,17]]], // 65
    ["vortex",20,15,[["obstacle-v2-sandVortex",2,2],["piece-dragon",18,18]]], // 66
    [null,13,11,[["piece-newt",31,31],["obstacle-colorLock",4,4]]], // 67
    ["ice",17,13,[["obstacle-v2-iceV2",3,3],["piece-newt",18,24]]], // 68
    [null,15,13,[["piece-dragon",26,26],["obstacle-ice",6,6]]], // 69
    ["pearl",20,15,[["obstacle-v2-pearlShell",3,3],["piece-frog",18,18]]], // 70
    ["sand",19,13,[["obstacle-v2-sand",3,3],["piece-newt",18,24]]], // 71
    ["mixed4",25,18,[["obstacle-v2-magicTrap",1,1],["obstacle-v2-frostTotem",1,1],["obstacle-v2-sandVortex",1,1],["obstacle-v2-pearlShell",1,1]]], // 72
    ["parrot",18,44,[["obstacle-v2-parrot",2,2],["piece-dragon",18,18]]], // 73
    ["pearl",19,13,[["obstacle-v2-pearlShell",3,3],["piece-frog",18,24]]], // 74
    [null,14,12,[["piece-newt",25,25],["obstacle-chain",6,6]]], // 75
    ["seeds",20,15,[["obstacle-v2-seeds",3,3],["piece-snake",18,18]]], // 76
    ["crystal",23,44,[["obstacle-v2-magicCrystal",2,2],["piece-dragon",19,19]]], // 77
    [null,10,10,[["piece-frog",21,21],["obstacle-stone",3,3]]], // 78
    ["statue",20,15,[["obstacle-v2-ancientStatue",3,3],["piece-newt",19,19]]], // 79
    ["parrot",19,40,[["obstacle-v2-parrot",2,2],["piece-dragon",19,19]]], // 80
    [null,23,19,[["piece-dragon",24,24],["obstacle-chain",6,6]]], // 81
    [null,16,12,[["piece-frog",25,25],["obstacle-stone",3,3]]], // 82
    ["heart",21,20,[["obstacle-v2-atlantisHeart",2,2],["piece-snake",19,19]]], // 83
    [null,10,10,[["piece-snake",26,26],["obstacle-honey",2,2]]], // 84
    ["mixed5",23,47,[["obstacle-v2-parrot",1,1],["obstacle-v2-seeds",1,1],["obstacle-v2-ancientStatue",1,1],["obstacle-v2-atlantisHeart",1,1]]], // 85
    ["disc",18,14,[["obstacle-v2-rotatingDisc",2,2],["piece-newt",19,19]]], // 86
    [null,10,10,[["piece-newt",23,23],["obstacle-colorLock",4,4]]], // 87
    [null,10,10,[["piece-snake",24,24],["obstacle-chain",4,4]]], // 88
    ["mushrooms",18,14,[["obstacle-v2-glowingMushrooms",3,3],["piece-frog",20,20]]], // 89
    [null,12,14,[["piece-frog",26,26],["obstacle-crate",6,6]]], // 90
    [null,11,11,[["piece-newt",20,20],["obstacle-vine",4,4]]], // 91
    ["cage",18,14,[["obstacle-v2-dinoCage",2,2],["piece-frog",20,20]]], // 92
    [null,11,10,[["piece-dragon",22,22],["obstacle-crate",6,6]]], // 93
    [null,12,11,[["piece-frog",23,23],["obstacle-vegetation",4,4]]], // 94
    ["sand",17,13,[["obstacle-v2-sand",3,3],["piece-dragon",20,26]]], // 95
    ["wind",21,19,[["obstacle-v2-windTotem",4,4],["piece-frog",20,20]]], // 96
    [null,10,10,[["piece-dragon",26,26],["obstacle-chain",4,4]]], // 97
    ["mixed6",23,16,[["obstacle-v2-rotatingDisc",1,1],["obstacle-v2-glowingMushrooms",1,1],["obstacle-v2-dinoCage",1,1],["obstacle-v2-windTotem",2,2]]], // 98
    ["seeker",18,14,[["obstacle-v2-pearlShell",2,2],["obstacle-v2-seeds",1,1],["piece-dragon",21,21]]], // 99
    [null,10,10,[["piece-snake",22,22],["obstacle-chain",4,4]]], // 100
    ["seeds",19,13,[["obstacle-v2-seeds",3,3],["piece-snake",21,27]]], // 101
    ["storm",23,22,[["obstacle-v2-stormCrystal",4,4],["piece-dragon",21,21]]], // 102
    [null,13,13,[["piece-frog",26,26],["obstacle-crate",6,6]]], // 103
    ["turtle",19,12,[["obstacle-v2-turtle",2,2],["piece-newt",21,21]]], // 104
    ["shock",23,18,[["obstacle-v2-shockTotem",4,4],["piece-snake",21,21]]], // 105
    [null,13,13,[["piece-snake",27,27],["obstacle-chain",5,5]]], // 106
    ["altar",23,16,[["obstacle-v2-ancientAltar",3,3],["piece-frog",21,21]]], // 107
    [null,13,12,[["piece-snake",23,23],["obstacle-flower",7,7]]], // 108
    ["treasury",23,18,[["obstacle-v2-treasury",2,2],["piece-snake",21,21]]], // 109
    ["storm",21,18,[["obstacle-v2-stormCrystal",4,4],["piece-frog",22,22]]], // 110
    ["mixed7",24,34,[["obstacle-v2-stormCrystal",2,2],["obstacle-v2-shockTotem",2,2],["obstacle-v2-treasury",1,1],["piece-newt",22,22]]], // 111
    ["vine",20,15,[["obstacle-v2-fruitVine",3,3],["piece-snake",22,22]]], // 112
    ["heart",23,16,[["obstacle-v2-atlantisHeart",2,2],["piece-dragon",22,22]]], // 113
    [null,11,11,[["piece-snake",21,21],["obstacle-chain",5,5]]], // 114
    ["sarcophagus",21,16,[["obstacle-v2-sarcophagus",2,2],["piece-newt",22,22]]], // 115
    ["frost",19,13,[["obstacle-v2-frostTotem",2,2],["piece-snake",22,28]]], // 116
    [null,15,13,[["piece-frog",24,24],["obstacle-chain",5,5]]], // 117
    ["golem",20,15,[["obstacle-v2-ancientGolem",2,2],["piece-frog",22,22]]], // 118
    ["idol",23,16,[["obstacle-v2-rayIdol",4,4],["piece-newt",22,22]]], // 119
    [null,11,14,[["piece-snake",27,27],["obstacle-stone",4,4]]], // 120
    [null,15,13,[["piece-snake",29,29],["piece-frog",34,34]]], // 121
    ["guardian",20,15,[["obstacle-v2-iceGuardian",2,2],["piece-newt",23,23]]], // 122
    [null,12,13,[["piece-frog",24,24],["obstacle-chain",4,4]]], // 123
    ["mixed8",24,17,[["obstacle-v2-fruitVine",1,1],["obstacle-v2-sarcophagus",1,1],["obstacle-v2-ancientGolem",1,1],["obstacle-v2-iceGuardian",1,1]]], // 124
    ["runes",21,16,[["obstacle-v2-pairedRune",2,2],["piece-frog",23,23]]], // 125
    [null,14,12,[["piece-newt",27,27],["obstacle-shell",3,3]]], // 126
    [null,21,19,[["piece-frog",28,28],["obstacle-chain",5,5]]], // 127
    ["chains",20,15,[["obstacle-v2-reinforcedChain",3,3],["piece-dragon",23,23]]], // 128
    [null,13,12,[["piece-snake",29,29],["obstacle-colorLock",4,4]]], // 129
    [null,11,12,[["piece-newt",23,23],["obstacle-stone",4,4]]], // 130
    ["worm",20,15,[["obstacle-v2-sandWorm",2,2],["piece-dragon",23,23]]], // 131
    [null,13,17,[["piece-snake",33,33],["obstacle-shell",3,3]]], // 132
    [null,13,12,[["piece-newt",26,26],["obstacle-chain",5,5]]], // 133
    ["crystal",23,45,[["obstacle-v2-magicCrystal",2,2],["piece-snake",24,24]]], // 134
    ["lightning",21,16,[["obstacle-v2-lightningOrb",4,4],["piece-dragon",24,24]]], // 135
    [null,11,11,[["piece-snake",21,21],["obstacle-crate",5,5]]], // 136
    ["mixed9",24,17,[["obstacle-v2-pairedRune",1,1],["obstacle-v2-reinforcedChain",1,1],["obstacle-v2-sandWorm",1,1],["obstacle-v2-lightningOrb",2,2]]], // 137
    ["magma",20,15,[["obstacle-v2-magma",3,3],["piece-snake",24,24]]], // 138
    [null,13,15,[["piece-dragon",31,31],["obstacle-colorLock",4,4]]], // 139
    ["runes",21,14,[["obstacle-v2-pairedRune",2,2],["piece-newt",24,24]]], // 140
    ["regeneration",23,18,[["obstacle-v2-regeneratingCrystal",2,2],["piece-snake",24,24]]], // 141
    [null,12,12,[["piece-dragon",27,27],["obstacle-chain",6,6]]], // 142
    ["treasury",23,16,[["obstacle-v2-treasury",2,2],["piece-frog",25,25]]], // 143
    ["sandamphora",20,15,[["obstacle-v2-sandAmphora",3,3],["piece-newt",25,25]]], // 144
    [null,10,13,[["piece-frog",22,22],["obstacle-stone",4,4]]], // 145
    ["wind",23,19,[["obstacle-v2-windTotem",4,4],["piece-dragon",25,25],["piece-frog",16,16]]], // 146
    [null,11,13,[["piece-snake",31,31],["obstacle-lock",5,5]]], // 147
    ["barrier",20,15,[["obstacle-v2-magicBarrier",4,4],["piece-newt",25,25]]], // 148
    ["statue",19,12,[["obstacle-v2-ancientStatue",3,3],["piece-snake",25,25],["piece-dragon",16,16]]], // 149
    ["mixed10",22,15,[["obstacle-v2-magma",1,1],["obstacle-v2-regeneratingCrystal",1,1],["obstacle-v2-sandAmphora",1,1],["obstacle-v2-magicBarrier",1,1]]], // 150
    ["platform",20,15,[["obstacle-v2-movingPlatform",2,2],["piece-newt",25,25]]], // 151
    ["frost",19,12,[["obstacle-v2-frostTotem",2,2],["piece-snake",25,25],["piece-dragon",16,16]]], // 152
    [null,16,13,[["piece-snake",26,26],["obstacle-ice",6,6]]], // 153
    ["wateraltar",23,18,[["obstacle-v2-waterAltar",2,2],["piece-frog",26,26]]], // 154
    ["egg",17,12,[["obstacle-v2-dinoEgg",3,3],["piece-newt",26,26],["piece-snake",17,17]]], // 155
    [null,24,20,[["piece-frog",29,29],["obstacle-ice",6,6]]], // 156
    ["prism",23,19,[["obstacle-v2-prismCrystal",2,2],["piece-dragon",26,26]]], // 157
    ["chest",19,12,[["obstacle-v2-gemChest",2,2],["piece-frog",26,26],["piece-newt",17,17]]], // 158
    [null,12,14,[["piece-snake",24,24],["obstacle-chain",6,6]]], // 159
    [null,12,11,[["piece-frog",25,25],["obstacle-stone",4,4]]], // 160
    ["patrol",20,16,[["obstacle-v2-movingGuardian",2,2],["piece-frog",26,26]]], // 161
    [null,15,14,[["piece-frog",27,27],["obstacle-ice",6,6]]], // 162
    ["mixed11",24,22,[["obstacle-v2-movingPlatform",1,1],["obstacle-v2-waterAltar",1,1],["obstacle-v2-prismCrystal",1,1],["obstacle-v2-movingGuardian",1,1]]], // 163
    ["chameleon",20,15,[["obstacle-v2-chameleon",2,2],["piece-dragon",26,26]]], // 164
    [null,12,12,[["piece-snake",30,30],["obstacle-crate",5,5]]], // 165
    [null,11,13,[["piece-frog",30,30],["obstacle-chain",4,4]]], // 166
    ["magicvortex",23,18,[["obstacle-v2-magicVortex",2,2],["piece-snake",27,27]]], // 167
    [null,13,14,[["piece-frog",25,25],["obstacle-chain",6,6]]], // 168
    ["mixed12",24,17,[["obstacle-v2-chameleon",1,1],["obstacle-v2-magicVortex",1,1],["piece-frog",27,27],["piece-newt",18,18]]], // 169
    ["coconut",17,13,[["obstacle-v2-coconut",3,3],["piece-snake",27,32],["piece-dragon",18,18]]], // 170
    [null,14,14,[["piece-dragon",28,28],["piece-frog",28,28]]], // 171
    [null,15,15,[["piece-snake",29,29],["obstacle-flower",7,7]]], // 172
    ["sand",19,12,[["obstacle-v2-sand",3,3],["piece-newt",27,27],["piece-snake",18,18]]], // 173
    [null,13,12,[["piece-frog",23,23],["obstacle-chain",7,7]]], // 174
    [null,10,10,[["piece-dragon",24,24],["obstacle-colorLock",5,5]]], // 175
    ["vine",19,12,[["obstacle-v2-fruitVine",3,3],["piece-frog",28,28],["piece-newt",19,19]]], // 176
    ["mixed7",24,30,[["obstacle-v2-stormCrystal",2,2],["obstacle-v2-shockTotem",2,2],["obstacle-v2-treasury",1,1],["piece-newt",28,28]]], // 177
    [null,14,14,[["piece-frog",27,27],["obstacle-ice",7,7]]], // 178
    ["ice",19,12,[["obstacle-v2-iceV2",3,3],["piece-dragon",28,28],["piece-frog",19,19]]], // 179
    [null,12,14,[["piece-snake",29,29],["obstacle-shell",5,5]]], // 180
    [null,25,21,[["piece-frog",30,30],["piece-snake",29,29]]], // 181
    ["mixed8",24,17,[["obstacle-v2-fruitVine",1,1],["obstacle-v2-sarcophagus",1,1],["obstacle-v2-ancientGolem",1,1],["obstacle-v2-iceGuardian",1,1]]], // 182
    [null,14,13,[["piece-snake",24,24],["obstacle-crate",6,6]]], // 183
    [null,14,13,[["piece-newt",25,25],["obstacle-shell",4,4]]], // 184
    ["magicvortex",21,14,[["obstacle-v2-magicVortex",2,2],["piece-snake",28,28],["piece-dragon",20,20]]], // 185
    ["mixed9",24,17,[["obstacle-v2-pairedRune",1,1],["obstacle-v2-reinforcedChain",1,1],["obstacle-v2-sandWorm",1,1],["obstacle-v2-lightningOrb",2,2]]], // 186
    [null,18,19,[["piece-snake",28,28],["obstacle-ice",8,8]]], // 187
    ["heart",23,24,[["obstacle-v2-atlantisHeart",2,2],["piece-newt",29,29],["piece-snake",20,20]]], // 188
    [null,13,11,[["piece-frog",30,30],["obstacle-colorLock",5,5]]], // 189
    ["mixed10",22,15,[["obstacle-v2-magma",1,1],["obstacle-v2-regeneratingCrystal",1,1],["obstacle-v2-sandAmphora",1,1],["obstacle-v2-magicBarrier",1,1]]], // 190
    ["wateraltar",23,16,[["obstacle-v2-waterAltar",2,2],["piece-newt",29,29],["piece-snake",20,20]]], // 191
    [null,14,13,[["piece-newt",25,25],["obstacle-ice",8,8]]], // 192
    [null,11,12,[["piece-newt",26,26],["obstacle-chain",7,7]]], // 193
    ["mixed11",24,25,[["obstacle-v2-movingPlatform",1,1],["obstacle-v2-waterAltar",1,1],["obstacle-v2-prismCrystal",1,1],["obstacle-v2-movingGuardian",1,1]]], // 194
    [null,13,12,[["piece-newt",28,28],["obstacle-shell",5,5]]], // 195
    [null,15,15,[["piece-newt",29,29],["obstacle-crate",6,6]]], // 196
    ["magma",19,14,[["obstacle-v2-magma",3,3],["piece-dragon",29,29],["piece-frog",21,21]]], // 197
    ["mixed12",22,15,[["obstacle-v2-chameleon",2,2],["obstacle-v2-magicVortex",2,2],["piece-frog",29,29],["piece-newt",21,21]]], // 198
    [null,12,14,[["piece-newt",24,24],["obstacle-chain",7,7]]], // 199
    ["mixed11",22,30,[["obstacle-v2-movingPlatform",1,1],["obstacle-v2-waterAltar",1,1],["obstacle-v2-prismCrystal",1,1],["obstacle-v2-movingGuardian",1,1]]], // 200
];

/** The screen supplies the resolved production definition, after the V2 encounter
 * has overridden the legacy field. Explicit preview and custom boards bypass this.
 * A mismatch is rejected by the build regression; retaining the incoming value
 * here avoids silently corrupting another level if the catalog changes later. */
export function applyLevelBalanceV1(spec: LevelSpec, mode?: string): LevelSpec {
    if (!Number.isInteger(spec.id) || spec.id < 1 || spec.id > levelBalanceV1.length) return spec;
    const [expectedMode, previousMoves, moves, goals] = levelBalanceV1[spec.id - 1];
    if (
        expectedMode !== (mode ?? null) ||
        spec.moves !== previousMoves ||
        spec.goals.length !== goals.length ||
        spec.goals.some((g, i) => g.name !== goals[i][0] || g.count !== goals[i][1])
    ) return spec;
    return { ...spec, moves, goals: spec.goals.map((g, i) => ({ ...g, count: goals[i][2] })) };
}
