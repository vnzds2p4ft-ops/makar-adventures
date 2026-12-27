/** Level Design 1.0: static post-balance calibration for ordinary vines.
 * Independently screened, no player-dependent difficulty, no special-preview changes.
 * Positions, masks, goals, durability mechanics and tier labels are preserved. */
import type { LevelSpec } from './Campaign';
import type { campaignObstacleEncounter } from './ObstacleCampaign';

type Encounter = NonNullable<ReturnType<typeof campaignObstacleEncounter>>;
type Row = readonly [id: number, before: number, after: number, hard: boolean, goals: string, obstacles: string, mask: string, initialHp: readonly number[] | null];

export const levelDesignV1: readonly Row[] = [
    [8, 10, 12, false, "[{\"name\":\"piece-snake\",\"count\":17},{\"name\":\"obstacle-vine\",\"count\":5}]", "[{\"row\":5,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":7,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":0,\"column\":2,\"kind\":\"vine\",\"hp\":3},{\"row\":1,\"column\":4,\"kind\":\"vine\",\"hp\":3},{\"row\":3,\"column\":1,\"kind\":\"vine\",\"hp\":3}]", "[\"0011100\",\"0111110\",\"1111111\",\"1111111\",\"1111111\",\"1111111\",\"1111111\",\"0111110\",\"0011100\"]", [1,2,1,2,3]],
    [9, 13, 15, false, "[{\"name\":\"piece-dragon\",\"count\":18},{\"name\":\"obstacle-vine\",\"count\":5}]", "[{\"row\":7,\"column\":5,\"kind\":\"vine\",\"hp\":3},{\"row\":0,\"column\":2,\"kind\":\"vine\",\"hp\":3},{\"row\":1,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":3,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":5,\"column\":0,\"kind\":\"vine\",\"hp\":3}]", "null", null],
    [16, 12, 20, true, "[{\"name\":\"piece-snake\",\"count\":20},{\"name\":\"obstacle-vine\",\"count\":9}]", "[{\"row\":2,\"column\":5,\"kind\":\"vine\",\"hp\":3},{\"row\":4,\"column\":2,\"kind\":\"vine\",\"hp\":3},{\"row\":5,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":7,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":0,\"column\":0,\"kind\":\"vine\",\"hp\":3},{\"row\":1,\"column\":4,\"kind\":\"vine\",\"hp\":3},{\"row\":3,\"column\":1,\"kind\":\"vine\",\"hp\":3},{\"row\":4,\"column\":5,\"kind\":\"vine\",\"hp\":3},{\"row\":6,\"column\":2,\"kind\":\"vine\",\"hp\":3}]", "null", null],
    [17, 18, 26, true, "[{\"name\":\"piece-dragon\",\"count\":20},{\"name\":\"obstacle-vine\",\"count\":9}]", "[{\"row\":4,\"column\":5,\"kind\":\"vine\",\"hp\":3},{\"row\":6,\"column\":1,\"kind\":\"vine\",\"hp\":3},{\"row\":7,\"column\":5,\"kind\":\"vine\",\"hp\":3},{\"row\":0,\"column\":2,\"kind\":\"vine\",\"hp\":3},{\"row\":1,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":2,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":5,\"column\":0,\"kind\":\"vine\",\"hp\":3},{\"row\":6,\"column\":4,\"kind\":\"vine\",\"hp\":3},{\"row\":8,\"column\":1,\"kind\":\"vine\",\"hp\":3}]", "[\"1111111\",\"1111111\",\"1111111\",\"1100011\",\"1100011\",\"1100011\",\"1111111\",\"1111111\",\"1111111\"]", [2,3,2,2,1,3,1,2,2]],
    [25, 13, 24, true, "[{\"name\":\"piece-dragon\",\"count\":23},{\"name\":\"obstacle-vine\",\"count\":13}]", "[{\"row\":1,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":3,\"column\":0,\"kind\":\"vine\",\"hp\":3},{\"row\":2,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":6,\"column\":1,\"kind\":\"vine\",\"hp\":3},{\"row\":7,\"column\":5,\"kind\":\"vine\",\"hp\":3},{\"row\":0,\"column\":2,\"kind\":\"vine\",\"hp\":3},{\"row\":0,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":3,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":5,\"column\":0,\"kind\":\"vine\",\"hp\":3},{\"row\":6,\"column\":4,\"kind\":\"vine\",\"hp\":3},{\"row\":8,\"column\":1,\"kind\":\"vine\",\"hp\":3},{\"row\":0,\"column\":5,\"kind\":\"vine\",\"hp\":3},{\"row\":2,\"column\":2,\"kind\":\"vine\",\"hp\":3}]", "null", null],
    [51, 10, 18, false, "[{\"name\":\"piece-newt\",\"count\":22},{\"name\":\"obstacle-vine\",\"count\":6}]", "[{\"row\":0,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":4,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":6,\"column\":4,\"kind\":\"vine\",\"hp\":3},{\"row\":8,\"column\":3,\"kind\":\"vine\",\"hp\":3},{\"row\":8,\"column\":1,\"kind\":\"vine\",\"hp\":3},{\"row\":4,\"column\":5,\"kind\":\"vine\",\"hp\":3}]", "null", null],
    [91, 11, 14, true, "[{\"name\":\"piece-newt\",\"count\":20},{\"name\":\"obstacle-vine\",\"count\":4}]", "[{\"row\":2,\"column\":2,\"kind\":\"vine\",\"hp\":3},{\"row\":1,\"column\":0,\"kind\":\"vine\",\"hp\":3},{\"row\":2,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":3,\"column\":6,\"kind\":\"vine\",\"hp\":3},{\"row\":5,\"column\":1,\"kind\":\"ice\",\"hp\":2},{\"row\":3,\"column\":0,\"kind\":\"ice\",\"hp\":2},{\"row\":6,\"column\":3,\"kind\":\"ice\",\"hp\":2}]", "null", null],
    [103, 9, 10, false, "[{\"name\":\"piece-frog\",\"count\":26},{\"name\":\"obstacle-crate\",\"count\":6}]", "[{\"row\":2,\"column\":2,\"kind\":\"crate\",\"hp\":1},{\"row\":2,\"column\":4,\"kind\":\"crate\",\"hp\":1},{\"row\":3,\"column\":2,\"kind\":\"crate\",\"hp\":1},{\"row\":3,\"column\":4,\"kind\":\"crate\",\"hp\":1},{\"row\":5,\"column\":2,\"kind\":\"crate\",\"hp\":1},{\"row\":5,\"column\":4,\"kind\":\"crate\",\"hp\":1},{\"row\":6,\"column\":2,\"kind\":\"vine\",\"hp\":1},{\"row\":6,\"column\":4,\"kind\":\"vine\",\"hp\":1},{\"row\":7,\"column\":1,\"kind\":\"vine\",\"hp\":1}]", "null", null],
];

/** Guard every relevant field, so custom boards, stale definitions and QA
 * templates cannot pick up campaign-only budget or initial-stage changes. */
export function applyLevelDesignV1(spec: LevelSpec, encounter?: Encounter): LevelSpec {
    if (encounter) return spec;
    const row = levelDesignV1.find((r) => r[0] === spec.id);
    if (!row || row[1] !== spec.moves || row[3] !== spec.hard ||
        row[4] !== JSON.stringify(spec.goals) || row[5] !== JSON.stringify(spec.obstacles) ||
        row[6] !== JSON.stringify(spec.mask ?? null)) return spec;
    const hp = row[7];
    return {
        ...spec,
        moves: row[2],
        obstacles: hp ? spec.obstacles.map((o, i) => ({ ...o, hp: hp[i] })) : spec.obstacles,
    };
}
