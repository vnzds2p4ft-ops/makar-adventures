import type { LevelSpec } from './Campaign';
import { levelBalanceV1 } from './LevelBalanceV1';

/** Authored progression labels; these do not change the legacy mechanical
 * hard-board flag or Economy 1.0 settlement tier. */
export type DifficultyTierV1 = 'normal' | 'hard' | 'expert';
type CurveRow = readonly [DifficultyTierV1, number, number];
/** One explicit row per campaign ID: tier, Level Balance V1 moves, final moves. */
export const difficultyCurveV1: readonly CurveRow[] = [
    ['normal', 14, 14], // 1
    ['normal', 14, 14], // 2
    ['normal', 14, 14], // 3
    ['normal', 14, 14], // 4
    ['normal', 14, 14], // 5
    ['normal', 11, 11], // 6
    ['normal', 12, 12], // 7
    ['hard', 12, 10], // 8
    ['normal', 13, 13], // 9
    ['normal', 11, 11], // 10
    ['normal', 12, 12], // 11
    ['normal', 17, 17], // 12
    ['hard', 14, 11], // 13
    ['normal', 11, 11], // 14
    ['hard', 12, 10], // 15
    ['normal', 12, 12], // 16
    ['normal', 17, 18], // 17
    ['normal', 14, 14], // 18
    ['hard', 15, 14], // 19
    ['normal', 33, 33], // 20
    ['normal', 16, 16], // 21
    ['hard', 19, 16], // 22
    ['normal', 13, 13], // 23
    ['normal', 14, 14], // 24
    ['hard', 15, 13], // 25
    ['normal', 13, 13], // 26
    ['normal', 14, 14], // 27
    ['normal', 20, 21], // 28
    ['normal', 13, 13], // 29
    ['expert', 19, 17], // 30
    ['normal', 18, 18], // 31
    ['normal', 13, 13], // 32
    ['hard', 18, 15], // 33
    ['normal', 15, 15], // 34
    ['normal', 12, 12], // 35
    ['hard', 12, 10], // 36
    ['normal', 15, 15], // 37
    ['normal', 13, 13], // 38
    ['hard', 13, 12], // 39
    ['normal', 32, 32], // 40
    ['normal', 14, 14], // 41
    ['expert', 10, 9], // 42
    ['normal', 10, 10], // 43
    ['normal', 14, 14], // 44
    ['normal', 12, 12], // 45
    ['hard', 38, 34], // 46
    ['normal', 19, 19], // 47
    ['normal', 10, 10], // 48
    ['hard', 11, 9], // 49
    ['normal', 15, 15], // 50
    ['hard', 12, 10], // 51
    ['normal', 13, 13], // 52
    ['normal', 14, 14], // 53
    ['normal', 22, 22], // 54
    ['hard', 12, 10], // 55
    ['normal', 13, 13], // 56
    ['normal', 15, 15], // 57
    ['expert', 12, 9], // 58
    ['normal', 18, 18], // 59
    ['normal', 15, 15], // 60
    ['normal', 15, 15], // 61
    ['normal', 13, 13], // 62
    ['normal', 14, 14], // 63
    ['hard', 12, 10], // 64
    ['normal', 12, 12], // 65
    ['normal', 15, 15], // 66
    ['hard', 11, 9], // 67
    ['normal', 13, 13], // 68
    ['normal', 13, 13], // 69
    ['normal', 15, 15], // 70
    ['hard', 13, 13], // 71
    ['normal', 18, 18], // 72
    ['normal', 44, 44], // 73
    ['normal', 13, 13], // 74
    ['expert', 12, 9], // 75
    ['normal', 15, 15], // 76
    ['normal', 44, 46], // 77
    ['hard', 10, 9], // 78
    ['normal', 15, 15], // 79
    ['normal', 40, 40], // 80
    ['normal', 19, 19], // 81
    ['hard', 12, 10], // 82
    ['normal', 20, 20], // 83
    ['normal', 10, 10], // 84
    ['expert', 47, 37], // 85
    ['normal', 14, 14], // 86
    ['normal', 10, 10], // 87
    ['hard', 10, 9], // 88
    ['normal', 14, 14], // 89
    ['hard', 14, 12], // 90
    ['normal', 11, 11], // 91
    ['normal', 14, 14], // 92
    ['hard', 10, 10], // 93
    ['normal', 11, 13], // 94
    ['normal', 13, 13], // 95
    ['normal', 19, 19], // 96
    ['hard', 10, 10], // 97
    ['normal', 16, 16], // 98
    ['normal', 14, 14], // 99
    ['hard', 10, 9], // 100
    ['normal', 13, 13], // 101
    ['normal', 22, 22], // 102
    ['expert', 13, 9], // 103
    ['normal', 12, 12], // 104
    ['normal', 18, 18], // 105
    ['hard', 13, 11], // 106
    ['normal', 16, 16], // 107
    ['hard', 12, 12], // 108
    ['normal', 18, 18], // 109
    ['normal', 18, 19], // 110
    ['hard', 34, 29], // 111
    ['normal', 15, 15], // 112
    ['normal', 16, 18], // 113
    ['hard', 11, 9], // 114
    ['normal', 16, 16], // 115
    ['normal', 13, 13], // 116
    ['hard', 13, 11], // 117
    ['normal', 15, 15], // 118
    ['expert', 16, 11], // 119
    ['normal', 14, 14], // 120
    ['normal', 13, 13], // 121
    ['normal', 15, 15], // 122
    ['hard', 13, 11], // 123
    ['normal', 17, 17], // 124
    ['normal', 16, 16], // 125
    ['hard', 12, 10], // 126
    ['normal', 19, 19], // 127
    ['normal', 15, 15], // 128
    ['hard', 12, 10], // 129
    ['normal', 12, 12], // 130
    ['normal', 15, 15], // 131
    ['normal', 17, 17], // 132
    ['expert', 12, 9], // 133
    ['normal', 45, 45], // 134
    ['normal', 16, 16], // 135
    ['hard', 11, 9], // 136
    ['normal', 17, 17], // 137
    ['normal', 15, 15], // 138
    ['hard', 15, 12], // 139
    ['normal', 14, 14], // 140
    ['normal', 18, 18], // 141
    ['hard', 12, 10], // 142
    ['normal', 16, 16], // 143
    ['normal', 15, 15], // 144
    ['hard', 13, 11], // 145
    ['normal', 19, 19], // 146
    ['hard', 13, 11], // 147
    ['normal', 15, 15], // 148
    ['normal', 12, 12], // 149
    ['expert', 15, 12], // 150
    ['normal', 15, 15], // 151
    ['normal', 12, 12], // 152
    ['hard', 13, 11], // 153
    ['normal', 18, 18], // 154
    ['normal', 12, 12], // 155
    ['hard', 20, 17], // 156
    ['normal', 19, 19], // 157
    ['normal', 12, 12], // 158
    ['hard', 14, 11], // 159
    ['normal', 11, 13], // 160
    ['normal', 16, 16], // 161
    ['normal', 14, 14], // 162
    ['expert', 22, 16], // 163
    ['normal', 15, 15], // 164
    ['normal', 12, 12], // 165
    ['hard', 13, 12], // 166
    ['normal', 18, 18], // 167
    ['normal', 14, 14], // 168
    ['normal', 17, 17], // 169
    ['hard', 13, 12], // 170
    ['normal', 14, 14], // 171
    ['hard', 15, 12], // 172
    ['normal', 12, 12], // 173
    ['normal', 12, 12], // 174
    ['normal', 10, 10], // 175
    ['hard', 12, 10], // 176
    ['normal', 30, 32], // 177
    ['expert', 14, 10], // 178
    ['normal', 12, 12], // 179
    ['normal', 14, 14], // 180
    ['hard', 21, 18], // 181
    ['normal', 17, 17], // 182
    ['normal', 13, 13], // 183
    ['normal', 13, 13], // 184
    ['hard', 14, 11], // 185
    ['normal', 17, 17], // 186
    ['normal', 19, 19], // 187
    ['hard', 24, 20], // 188
    ['normal', 11, 11], // 189
    ['normal', 15, 15], // 190
    ['normal', 16, 16], // 191
    ['hard', 13, 11], // 192
    ['normal', 12, 12], // 193
    ['normal', 25, 25], // 194
    ['hard', 12, 11], // 195
    ['normal', 15, 15], // 196
    ['normal', 14, 14], // 197
    ['normal', 15, 15], // 198
    ['normal', 14, 14], // 199
    ['expert', 30, 21], // 200
];
export function difficultyTierV1(id: number): DifficultyTierV1 | undefined {
    if (!Number.isInteger(id) || id < 1 || id > difficultyCurveV1.length) return undefined;
    return difficultyCurveV1[id - 1][0];
}
export function difficultyColorV1(id: number): 'green' | 'yellow' | 'orange' | undefined {
    const tier = difficultyTierV1(id);
    return tier === 'normal' ? 'green' : tier === 'hard' ? 'yellow' : tier === 'expert' ? 'orange' : undefined;
}
/** Guard against custom boards, stale definitions and unrelated preview modes.
 * Caller explicitly bypasses isolated QA preview boards. No save-dependent RNG. */
export function applyDifficultyCurveV1(spec: LevelSpec, mode?: string): LevelSpec {
    if (!Number.isInteger(spec.id) || spec.id < 1 || spec.id > difficultyCurveV1.length) return spec;
    const row = difficultyCurveV1[spec.id - 1];
    const prior = levelBalanceV1[spec.id - 1];
    if (
        prior[0] !== (mode ?? null) ||
        spec.moves !== row[1] ||
        spec.moves !== prior[2] ||
        spec.goals.length !== prior[3].length ||
        spec.goals.some((goal, i) => goal.name !== prior[3][i][0] || goal.count !== prior[3][i][2])
    ) return spec;
    return row[2] === spec.moves ? spec : { ...spec, moves: row[2] };
}
