"""Pack the exact independent Difficulty Curve screening trials for deterministic resampling."""
import json, sys, hashlib
from pathlib import Path
directory=Path(sys.argv[1]); curve=Path(sys.argv[2]); out=Path(sys.argv[3])
plan=json.loads((curve/'curve.json').read_text()); ev=json.loads((curve/'evidence.json').read_text())['levels']
def digest(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
allrows={}
for f in sorted(directory.glob('**/*.json')):
    raw=json.loads(f.read_text())
    for level in raw['data']:
        key=(level['id'],raw['offset'])
        assert key not in allrows
        allrows[key]=(raw,level)
result=[]
for p,e in zip(plan,ev):
    selected=e['followup'] or e['initial']; i=p['id']
    trial,raw=allrows[i,selected['seedOffset']]
    assert raw['baseHash']==e['baselineHash'] and raw['goals']==p['goals'] and raw['mode']==p['mode']
    assert raw['moves']==selected['sourceBudget']
    if p['mode']: assert digest(raw['items'])==e['v2ItemsHash']
    b=p['moves']; rows={}
    for policy,stats in selected['stats'].items():
        # null is censored at the previous screening cap, never a known win.
        samples=[r['used'] if r['status']=='win' else None for r in raw['rows'] if r['policy']==policy]
        assert len(samples)==stats['trials']
        assert sum(v is not None and v<=b for v in samples)==stats['withinBudget']
        assert sum(v is not None for v in samples)==stats['completedByCap']
        rows[policy]=samples
    result.append({'id':i,'moves':b,'tier':p['tier'],'seedOffset':selected['seedOffset'],'samples':rows})
assert len(result)==200
obj={'version':1,'scope':'Resampling actual Difficulty Curve 1.0 holdout/followup probe outcomes, not live player telemetry. Null = capped/unresolved.', 'cap':65,'curveSha256':hashlib.sha256((curve/'curve.json').read_bytes()).hexdigest(),'levels':result}
out.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(result),sum(len(s) for r in result for s in r['samples'].values()),'samples')
