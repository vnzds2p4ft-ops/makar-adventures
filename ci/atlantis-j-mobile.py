"""Generate mobile review derivatives; never edit the original archive."""
import json
import math
import sys
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1])
layout = root / 'layout.json'
m = json.loads(layout.read_text(encoding='utf-8'))
assets = root / 'assets'
entries = m['environment'] + m['foreground'] + m['top'] + m['main'] + [e for nav in m['navigation'] for e in nav]
# 1.6x reference resolution retains roughly 3x device density on a phone.
ratio = {}
for e in entries:
    x0,y0,x1,y1 = e['source_crop']
    assert x1>x0 and y1>y0, e['asset']
    r = min(1, 1.6 * max(e['width']/(x1-x0),e['height']/(y1-y0)))
    ratio[e['asset']] = max(ratio.get(e['asset'],0),r)
for name in m['play']:
    ratio[name] = ratio[m['play'][0]]
p = m['puzzle']
for name in [*p['mask_paths'],p['texture'],p['outlines']]:
    with Image.open(assets/name) as im:
        ratio[name] = min(1,max(p['box'][2]/im.width,p['box'][3]/im.height))
pf=m['progressFill']; x0,y0,x1,y1=pf['crop']; _,_,w,h=pf['box']
ratio[pf['asset']]=min(1,1.6*max(w/(x1-x0),h/(y1-y0)))
with Image.open(assets/m['sky']) as im:
    ratio[m['sky']]=min(1,max(1134/im.width,2458/im.height))
assert set(m['assets'])==set(ratio), f'unmapped assets {set(m["assets"])-set(ratio)} / {set(ratio)-set(m["assets"])}'
scales={}; before=after=0
for name in m['assets']:
    f=assets/name
    with Image.open(f) as src:
        ow,oh=src.size
        nw,nh=max(1,math.ceil(ow*ratio[name])),max(1,math.ceil(oh*ratio[name]))
        assert nw<=ow and nh<=oh
        before+=ow*oh*4;after+=nw*nh*4
        scales[name]=(nw/ow,nh/oh)
        if (nw,nh)!=(ow,oh):
            im=src.convert('RGBA').resize((nw,nh),Image.Resampling.LANCZOS)
            im.save(f,format='PNG',optimize=False,compress_level=6)
def scaled_box(box,name):
    sx,sy=scales[name]
    return [round(v*(sx if i%2==0 else sy),6) for i,v in enumerate(box)]
for e in entries:
    e['source_crop']=scaled_box(e['source_crop'],e['asset'])
assert all(scales[n]==scales[m['play'][0]] for n in m['play'])
pf['crop']=scaled_box(pf['crop'],pf['asset'])
layout.write_text(json.dumps(m,ensure_ascii=False,indent=2),encoding='utf-8')
report={'original_decoded_rgba_bytes':before,'review_decoded_rgba_bytes':after,'asset_count':len(m['assets']),'note':'RGBA estimate, not a device memory benchmark; originals retained in source archives.'}
(root/'mobile-optimization.json').write_text(json.dumps(report,indent=2))
assert after < 100*1024*1024, report
print('Atlantis mobile review:',json.dumps(report))
