"""Deterministic offline placement/initial calibration from Level Balance 1.0 trial data.
Run with a path to the directory holding the original train/hold/follow-up JSON.
Not invoked by production or dependent on an individual player's history.
"""
import sys,json,glob,math,statistics,functools
from pathlib import Path
here=Path(__file__).resolve().parent
base=Path(sys.argv[1])
trialdir=Path(sys.argv[2])
plan=json.loads((base/'calibration.json').read_text())
evidence=json.loads((base/'evidence.json').read_text())['levels']
import hashlib
def sha(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
samples={r['id']:[] for r in plan}
for f in sorted(trialdir.glob('**/*.json')):
    data=json.loads(f.read_text())
    for row in data.get('data',[]):
        i=row['id']; p=plan[i-1]; e=evidence[i-1]
        if row['goals']!=p['goals']:continue
        if row['mode'] and sha(row['items'])!=e['v2ItemsHash']:continue
        samples[i].extend((r['policy'],r['used'] if r['status']=='win' else 66) for r in row['rows'])
assert all(len(x)>=16 for x in samples.values())
def ratio(i,b,policy=None):
    rows=[x[1] for x in samples[i] if not policy or x[0]==policy]
    return sum(x<=b for x in rows)/len(rows)
def choose(i,tier):
    p=plan[i-1]; b=p['moves']; v2=bool(p['mode'])
    if tier=='normal':
        if i<=5 or p['intro']:return b
        return next((x for x in range(b,min(b+2,48)+1) if ratio(i,x)>=.90),min(b+2,48))
    target=.84 if tier=='hard' else .73
    floor=max(10 if v2 else 9, math.ceil(b*(.77 if tier=='hard' else .68)))
    if p['mixed']:floor=max(12,floor)
    if i in (30,60,90,120,150,200):floor=max(12,floor)
    floor=min(floor,b)
    options=[x for x in range(floor,b+1) if ratio(i,x,'skilled') >= (.72 if tier=='hard' else .62) and ratio(i,x,'casual') >= (.65 if tier=='hard' else .52)]
    if not options:return b
    return min(options,key=lambda x:(abs(ratio(i,x)-target),-x))
# Chapter order, target windows, and challenge types. New-mechanic introductory
# levels never become challenge levels, even if the probe found them demanding.
chapters=[
 (1,30,[8,12,15,19,23,26,30],['hard']*6+['expert']),
 (31,60,[33,36,39,43,46,49,52,56,59],['hard','hard','hard','expert','hard','hard','hard','hard','expert']),
 (61,90,[64,67,71,75,78,82,85,88,90],['hard','hard','hard','expert','hard','hard','expert','hard','hard']),
 (91,120,[93,96,99,103,106,109,112,115,118,120],['hard','hard','hard','expert','hard','hard','hard','hard','hard','expert']),
 (121,150,[123,126,129,132,135,138,141,144,147,150],['hard','hard','hard','expert','hard','hard','hard','hard','hard','expert']),
 (151,200,[153,156,159,163,166,169,172,176,179,182,185,188,191,195,200],['hard','hard','hard','expert','hard','hard','hard','hard','expert','hard','hard','hard','hard','hard','expert'])
]
out=[];last_challenge=-10
for start,end,targets,tiers in chapters:
    @functools.lru_cache(None)
    def dp(k,last):
        if k==len(targets):return 0,[]
        t=tiers[k];tar=targets[k];best=(1e8,[])
        for i in range(max(start,last+2,6),end+1):
            p=plan[i-1]
            if p['intro']:continue
            if (len(targets)-k-1)*2>end-i:continue
            # Avoid a challenge immediately before a chapter start if the next
            # chapter needs breathing room. Last level 200 is an explicit finale.
            if end==200 and k==len(targets)-1 and i!=200:continue
            if end==30 and k==len(targets)-1 and i!=30:continue
            b=choose(i,t);rt=ratio(i,b);target=.84 if t=='hard' else .73
            complexity=statistics.median(x[1] for x in samples[i])
            # Favor the planned pacing first, then reliable measurable challenge,
            # existing interesting layouts and less restrictive move reductions.
            cost=abs(i-tar)*.95+abs(rt-target)*13+(2 if b==p['moves'] and rt>.93 else 0)
            if t=='expert':cost-=min(1.0,complexity*.05)+(.4 if p['mixed'] else 0)
            rem,path=dp(k+1,i)
            if cost+rem<best[0]:best=(cost+rem,[i]+path)
        return best
    v,ids=dp(0,last_challenge)
    assert len(ids)==len(targets),(start,v,ids)
    last_challenge=ids[-1]
    d=dict(zip(ids,tiers))
    for i in range(start,end+1):
        p=plan[i-1];tier=d.get(i,'normal');b=choose(i,tier)
        out.append({'id':i,'tier':tier,'previousMoves':p['moves'],'moves':b,'mode':p['mode'],'intro':p['intro'],'mixed':p['mixed'],'mechanicalHard':p['hard'],'goals':p['goals'],'sampleN':len(samples[i]),'estimatedPass':round(ratio(i,b),4)})
assert len(out)==200
(here/'curve-draft.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
from collections import Counter
print(Counter(r['tier'] for r in out))
for s,e,_,_ in chapters:
 print(s,e,[(r['id'],r['tier'][0],r['previousMoves'],r['moves'],r['estimatedPass']) for r in out[s-1:e] if r['tier']!='normal'])
for t in ('normal','hard','expert'):
 rows=[r for r in out if r['tier']==t];print(t,'moves changed',sum(r['moves']!=r['previousMoves'] for r in rows),'mean pass',round(statistics.mean(r['estimatedPass'] for r in rows),3),'min',min(r['estimatedPass'] for r in rows))
