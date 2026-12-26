"""Offline calibration from a frozen probe, never invoked by game runtime."""
import glob,json,math,statistics,pathlib,sys
files=sys.argv[1:]
train=sorted([d for p in files for d in json.load(open(p))['data']],key=lambda x:x['id'])
assert [d['id'] for d in train]==list(range(1,201))
out=[]
def q(vals,p):return sorted(vals)[math.ceil(len(vals)*p)-1]
for d in train:
    id=d['id'];old=d['moves'];intro=d['intro'];mixed=d['mixed'];v2=d['mode'] is not None;hard=d['hard']
    wins=[r['used'] for r in d['rows'] if r['status']=='win']
    # Unresolved runs are censored at the cap, never claimed as impossible or real losses.
    per={p:[r['used'] if r['status']=='win' else 65 for r in d['rows'] if r['policy']==p] for p in ('skilled','casual')}
    median=statistics.median(wins)
    # Allow introductions to teach. A repeat can be tighter; difficult and mixed boards
    # keep a bigger reserve where variance demands it.
    percentile=.875 if intro or not hard else .75
    target=max(q(per['skilled'],percentile),q(per['casual'],percentile))
    reserve=3 if intro else 2 if not hard or mixed else 1
    floors=14 if id<=5 else 14 if intro else 15 if mixed else 12 if v2 else 11 if not hard else 10
    if id%30==0 or id==200: floors=max(floors,14)
    min_change=5 if intro else 7 if v2 else 4
    max_moves=48 if v2 else 40
    moves=max(floors,old-min_change,min(max_moves,target+reserve))
    # Do not change goals in the first five, on first encounter tutorials, or on a
    # board with a long tail. Mild increases for unusually short repeating encounters.
    new_goals=[dict(g) for g in d['goals']]
    if id>5 and not intro and median<=5 and max(per['skilled']+per['casual'])<=12 and not mixed:
        chip=next((g for g in new_goals if g['name'].startswith('piece-')),None)
        if chip and chip['count']<32:chip['count']+=min(6,32-chip['count'])
    if new_goals!=d['goals']:moves=min(max_moves,moves+1)
    # Light relief on extremely demanding color-specific obstacles rather than a
    # forced purchase. Keep the original objective and reserve additional moves.
    if v2 and d['mode'] in ('crystal','parrot','mixed2','mixed5'):
        moves=max(moves,min(max_moves,q(per['skilled']+per['casual'],.875)+3))
    if id==200: moves=max(moves,22)
    out.append({'id':id,'mode':d['mode'],'hard':hard,'intro':intro,'mixed':mixed,'beforeMoves':old,
      'moves':moves,'beforeGoals':d['goals'],'goals':new_goals,'baseHash':d['baseHash'],
      'training':{'median':median,'skilledQ':q(per['skilled'],percentile),'casualQ':q(per['casual'],percentile),
      'unresolved':sum(r['status']!='win' for r in d['rows'])}})
(pathlib.Path(__file__).resolve().parent/'calibration-draft.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('changes',sum(r['moves']!=r['beforeMoves'] for r in out),'goals',sum(r['goals']!=r['beforeGoals'] for r in out))
print('moves',min(r['moves'] for r in out),max(r['moves'] for r in out))
for r in out:
 if abs(r['beforeMoves']-r['moves'])>=10 or r['training']['unresolved']:print(r['id'],r['mode'],r['beforeMoves'],'->',r['moves'])
