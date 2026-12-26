"""Generate the fixed runtime data plus an independent screening ledger.
The final curve.json is reviewable, app-independent input; no live tuning.
"""
import json,sys,glob,statistics,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
base=Path(sys.argv[1]);trialdir=Path(sys.argv[2])
p=json.loads((here/'curve.json').read_text())
v1=json.loads((base/'calibration.json').read_text())
e1=json.loads((base/'evidence.json').read_text())['levels']
def sample(globexpr):
    data={}
    for f in sorted(trialdir.glob(globexpr)):
        x=json.loads(f.read_text())
        for row in x['data']:
            assert row['id'] not in data
            data[row['id']]=(x,row)
    return data
hold=sample('hold-*.json');follow=sample('followup/*.json');assert len(hold)==200
def sha(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def summarize(raw,budget):
    out={}
    for policy in ('skilled','casual'):
        rows=[r for r in raw if r['policy']==policy]
        w=[r['used'] for r in rows if r['status']=='win']
        out[policy]={'trials':len(rows),'withinBudget':sum(x<=budget for x in w),'completedByCap':len(w),'unresolved':len(rows)-len(w),'minOpenings':min(r['openings'] for r in rows),'medianUsed':statistics.median(w) if w else None}
    return out
rows=[]
for a,b,e in zip(p,v1,e1):
    i=a['id'];assert i==b['id']==e['id']
    assert a['goals']==b['goals'] and a['previousMoves']==b['moves'] and a['mode']==b['mode']
    def verified(which):
        z,r=which;assert r['goals']==a['goals'] and r['mode']==a['mode'] and r['baseHash']==e['baseHash']
        if a['mode']:assert sha(r['items'])==e['v2ItemsHash']
        return {'seedOffset':z['offset'],'sourceBudget':r['moves'],'stats':summarize(r['rows'],a['moves'])}
    initial=verified(hold[i]);retry=verified(follow[i]) if i in follow else None
    rows.append({'id':i,'tier':a['tier'],'moves':a['moves'],'baselineHash':e['baseHash'],'v2ItemsHash':e['v2ItemsHash'],'initial':initial,'followup':retry})
out={'version':'Difficulty Curve 1.0','scope':'approximate offline model, not a real player pass rate','cap':65,'levels':rows}
(here/'evidence.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
header="""import type { LevelSpec } from './Campaign';
import { levelBalanceV1 } from './LevelBalanceV1';

/** Authored progression labels; these do not change the legacy mechanical
 * hard-board flag or Economy 1.0 settlement tier. */
export type DifficultyTierV1 = 'normal' | 'hard' | 'expert';
type CurveRow = readonly [DifficultyTierV1, number, number];
/** One explicit row per campaign ID: tier, Level Balance V1 moves, final moves. */
export const difficultyCurveV1: readonly CurveRow[] = [
"""
body=''.join(f"    ['{r['tier']}', {r['previousMoves']}, {r['moves']}], // {r['id']}\n" for r in p)
footer="""];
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
"""
(here/'DifficultyCurveV1.ts').write_text(header+body+footer)
for t in ('normal','hard','expert'):
    entries=[r for r in rows if r['tier']==t]
    chosen=[q for r in entries for q in (r['followup'] or r['initial'])['stats'].values()]
    n=sum(x['trials'] for x in chosen);win=sum(x['withinBudget'] for x in chosen)
    per=[(sum(q['withinBudget'] for q in (r['followup'] or r['initial'])['stats'].values())/sum(q['trials'] for q in (r['followup'] or r['initial'])['stats'].values()),r['id']) for r in entries]
    print(t,len(entries),win,n,round(win/n,4),min(per),'cap',sum(q['unresolved'] for q in chosen))
print('budgets changed:',sum(x['moves']!=x['previousMoves'] for x in p),'up:',sum(x['moves']>x['previousMoves'] for x in p),'down:',sum(x['moves']<x['previousMoves'] for x in p))
