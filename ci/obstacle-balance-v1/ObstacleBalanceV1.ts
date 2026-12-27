import type { LevelSpec } from './Campaign';
import type { campaignObstacleEncounter } from './ObstacleCampaign';

type Encounter = NonNullable<ReturnType<typeof campaignObstacleEncounter>>;
type Row = readonly [number, string, number, number, string, string];
/** Offline-screened deltas only. No runtime adaptivity or save-dependent difficulty. */
export const obstacleBalanceV1: readonly Row[] = [
    [33,"mixed",15,12,"[{\"name\":\"obstacle-v2-crate\",\"count\":3},{\"name\":\"obstacle-v2-magicWater\",\"count\":15},{\"name\":\"obstacle-v2-moss\",\"count\":3},{\"name\":\"obstacle-v2-ancientAltar\",\"count\":1}]","[{\"kind\":\"crate\",\"row\":3,\"column\":1,\"value\":1},{\"kind\":\"crate\",\"row\":5,\"column\":1,\"value\":2},{\"kind\":\"crate\",\"row\":5,\"column\":5,\"value\":3},{\"kind\":\"magicWater\",\"row\":4,\"column\":2,\"value\":1},{\"kind\":\"magicWater\",\"row\":4,\"column\":3,\"value\":1},{\"kind\":\"moss\",\"row\":6,\"column\":2,\"value\":1},{\"kind\":\"moss\",\"row\":6,\"column\":3,\"value\":2},{\"kind\":\"moss\",\"row\":6,\"column\":4,\"value\":2},{\"kind\":\"ancientAltar\",\"row\":2,\"column\":3,\"value\":0}]"],
    [40,"crystal",32,42,"[{\"name\":\"obstacle-v2-magicCrystal\",\"count\":2},{\"name\":\"piece-dragon\",\"count\":15}]","[{\"kind\":\"magicCrystal\",\"row\":2,\"column\":3,\"value\":0,\"color\":\"leaf\"},{\"kind\":\"magicCrystal\",\"row\":6,\"column\":3,\"value\":0,\"color\":\"gold\"}]"],
    [71,"sand",13,10,"[{\"name\":\"obstacle-v2-sand\",\"count\":3},{\"name\":\"piece-newt\",\"count\":24}]","[{\"kind\":\"sand\",\"row\":7,\"column\":2,\"value\":1},{\"kind\":\"sand\",\"row\":7,\"column\":3,\"value\":2},{\"kind\":\"sand\",\"row\":7,\"column\":4,\"value\":2}]"],
    [83,"heart",20,25,"[{\"name\":\"obstacle-v2-atlantisHeart\",\"count\":2},{\"name\":\"piece-snake\",\"count\":19}]","[{\"kind\":\"atlantisHeart\",\"row\":2,\"column\":2,\"value\":0},{\"kind\":\"atlantisHeart\",\"row\":6,\"column\":4,\"value\":0}]"],
    [157,"prism",19,29,"[{\"name\":\"obstacle-v2-prismCrystal\",\"count\":2},{\"name\":\"piece-dragon\",\"count\":26}]","[{\"kind\":\"prismCrystal\",\"row\":3,\"column\":2,\"value\":3,\"color\":\"coral\"},{\"kind\":\"prismCrystal\",\"row\":6,\"column\":4,\"value\":2,\"color\":\"leaf\"}]"],
    [188,"heart",20,17,"[{\"name\":\"obstacle-v2-atlantisHeart\",\"count\":2},{\"name\":\"piece-newt\",\"count\":29},{\"name\":\"piece-snake\",\"count\":20}]","[{\"kind\":\"atlantisHeart\",\"row\":2,\"column\":4,\"value\":0},{\"kind\":\"atlantisHeart\",\"row\":6,\"column\":2,\"value\":0}]"],
 ];

/** Apply only after the existing level and difficulty tables, on the matching campaign definition.
 * A stale board, playtest, altered goal or mode must retain its existing move budget. */
export function applyObstacleBalanceV1(spec: LevelSpec, encounter?: Encounter): LevelSpec {
    if (!encounter) return spec;
    const row = obstacleBalanceV1.find((r) => r[0] === spec.id);
    if (!row || row[1] !== encounter.mode || row[2] !== spec.moves ||
        row[4] !== JSON.stringify(spec.goals) || row[5] !== JSON.stringify(encounter.items)) return spec;
    return { ...spec, moves: row[3] };
}
