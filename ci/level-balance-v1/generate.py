"""Freeze explicit V1 data and combine split-seed evidence."""
import json,glob,statistics,hashlib,pathlib
root=pathlib.Path(__file__).resolve().parent
plan=json.load(open(root/'calibration.json'))
def records(pattern):
 return {d['id']:d for f in glob.glob(pattern) for d in json.load(open(f))['data']}
train=records('trials/train-*.json');hold=records('trials/hold-*.json');final=records('trials/final/*.json');parrot=records('trials/parrot-final/*.json')
assert len(train)==len(hold)==200 and len(final)==7 and len(parrot)==2
def stats(rows,budget):
 return {p:{'trials':len(v),'withinBudget':sum(x['status']=='win' and x['used']<=budget for x in v),'completedByCap':sum(x['status']=='win' for x in v),'unresolved':sum(x['status']!='win' for x in v),'minOpenings':min(x['openings'] for x in v),'medianUsed':statistics.median(x['used'] for x in v)} for p in ('skilled','casual') for v in [[x for x in rows if x['policy']==p]]}
rows=[];evidence=[]
for p in plan:
 id=p['id'];t=train[id];h=hold[id];f=final.get(id)
 before=p['beforeGoals'];after=p['goals']
 assert [g['name'] for g in before]==[g['name'] for g in after]
 assert h['goals']==after
 rows.append([p['mode'],p['beforeMoves'],p['moves'],[[a['name'],a['count'],b['count']] for a,b in zip(before,after)]])
 v2hash=hashlib.sha256(json.dumps(parrot.get(id,t)['items'],ensure_ascii=False,separators=(',',':')).encode()).hexdigest() if p['mode'] else None
 e={'id':id,'baseHash':p['baseHash'],'v2ItemsHash':v2hash,'mode':p['mode'],'intro':p['intro'],'mixed':p['mixed'],'hard':p['hard'],'training':stats(t['rows'],p['beforeMoves']),'holdout':stats(h['rows'],h['moves']),'holdoutBudget':h['moves']}
 if f:e['followup']=stats(f['rows'],p['moves'])
 if id in parrot:e['finalParrot']=stats(parrot[id]['rows'],p['moves'])
 evidence.append(e)
# Human-readable explicit indexed values, compile-time tuple typing.
data="""import type { LevelSpec } from './Campaign';

/** Fixed level-specific V1 balance. Index 0 is level 1, not an adaptive formula.
 * Columns: encounter mode (null = legacy), exact previous moves, V1 moves,
 * and goal name / exact previous count / V1 count. */
type GoalRow = readonly [string, number, number];
type BalanceRow = readonly [string | null, number, number, readonly GoalRow[]];
export const levelBalanceV1: readonly BalanceRow[] = [
"""
for i,r in enumerate(rows,1):data+=f'    {json.dumps(r,separators=(",",": "))}, // {i}\n'
data+="""];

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
"""
(root/'LevelBalanceV1.ts').write_text(data)
(root/'evidence.json').write_text(json.dumps({'version':'Level Balance 1.0','trainingSeeds':240100,'holdoutSeeds':810770,'followupSeeds':99032100,'parrotTrainingSeeds':120042,'parrotHoldoutSeeds':821190200,'cap':65,'limits':'Sequential approximate model, no paid boosters; not a device replay or forecast of player win rates. Holdout rows for adjusted budgets were used for refinement; separate follow-up seeds cover those seven.','levels':evidence},separators=(',',':'))+'\n')
def aggregate(use_followup):
 wins=total=unresolved=0
 for r in evidence:
  s=(r.get('finalParrot') or r.get('followup') or r['holdout']) if use_followup else r['holdout']
  wins+=sum(x['withinBudget'] for x in s.values());total+=sum(x['trials'] for x in s.values());unresolved+=sum(x['unresolved'] for x in s.values())
 return (wins,total,unresolved)
print('Final independently screened groups:',aggregate(True))
print('Total follow-ups',sum(sum(s['trials'] for s in r.get('followup',{}).values()) for r in evidence))
print('Fixed data rows',len(rows),'source',len(data))
