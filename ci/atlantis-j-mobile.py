"""Generate mobile review derivatives; never edit the original archive."""
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

root = Path(sys.argv[1])
layout = root / 'layout.json'
m = json.loads(layout.read_text(encoding='utf-8'))
assets = root / 'assets'
entries = m['environment'] + m['foreground'] + m['top'] + m['main'] + [e for nav in m['navigation'] for e in nav]
# J.9.7: target 2.1x reference detail without upscaling source PNGs.
ratio = {}
for e in entries:
    x0,y0,x1,y1 = e['source_crop']
    assert x1>x0 and y1>y0, e['asset']
    r = min(1, 2.1 * max(e['width']/(x1-x0),e['height']/(y1-y0)))
    ratio[e['asset']] = max(ratio.get(e['asset'],0),r)
for name in m['play']:
    ratio[name] = ratio[m['play'][0]]
p = m['puzzle']
for name in [*p['mask_paths'],p['texture'],p['outlines']]:
    with Image.open(assets/name) as im:
        ratio[name] = min(1,max(p['box'][2]/im.width,p['box'][3]/im.height)*(1 if name in p['mask_paths'] else 1.6))
pf=m['progressFill']; x0,y0,x1,y1=pf['crop']; _,_,w,h=pf['box']
ratio[pf['asset']]=min(1,2.1*max(w/(x1-x0),h/(y1-y0)))
with Image.open(assets/m['sky']) as im:
    ratio[m['sky']]=min(1,max(1489/im.width,3226/im.height))
assert set(m['assets'])==set(ratio), f'unmapped assets {set(m["assets"])-set(ratio)} / {set(ratio)-set(m["assets"])}'
scene={e['asset'] for e in m['environment']+m['foreground']}|{m['sky']}
water=m['environment'][0]['asset']
palace=m['environment'][1]['asset']
# J.11.4: deepen the actual turquoise water, preserving embedded stones and plants.
def smoothstep(t):
    t=max(0.0,min(1.0,t))
    return t*t*(3-2*t)

def grade_water(rgb):
    # Luma-only local detail from the existing caustics, not a new wave pattern.
    luma=rgb.convert('L')
    blurred=luma.filter(ImageFilter.GaussianBlur(1.6))
    width,height=rgb.size
    result=[]
    for i,((r,g,b),light,soft) in enumerate(zip(rgb.getdata(),luma.getdata(),blurred.getdata())):
        # A soft cyan mask excludes warm rocks, yellow/green foliage and neutral foam.
        mask=smoothstep((min(g,b)-r-18)/45)
        if mask<=0:
            result.append((r,g,b))
            continue
        depth=smoothstep(((i//width+.5)/height-.32)/.43)
        shadow=1-smoothstep((light-93)/78)
        detail=max(-4.0,min(4.0,(light-soft)*.18))
        gain=1+mask*(-.018-(.095+.025*depth)*shadow+detail/max(45,light))
        # Slightly greener reflected teal in the foreground, not a global hue shift.
        cool_blue=1-mask*(.008+.02*depth)
        result.append(tuple(max(0,min(255,round(v))) for v in (r*gain,g*gain,b*gain*cool_blue)))
    out=Image.new('RGB',rgb.size)
    out.putdata(result)
    return out

# J.10.9: tonal separation by depth; never sharpen or recolor the whole screen.
scales={}; before=after=0
for name in m['assets']:
    f=assets/name
    with Image.open(f) as src:
        ow,oh=src.size
        nw,nh=max(1,math.ceil(ow*ratio[name])),max(1,math.ceil(oh*ratio[name]))
        assert nw<=ow and nh<=oh
        before+=ow*oh*4;after+=nw*nh*4
        scales[name]=(nw/ow,nh/oh)
        if (nw,nh)!=(ow,oh) or name in scene:
            im=src.convert('RGBA')
            if (nw,nh)!=(ow,oh): im=im.resize((nw,nh),Image.Resampling.LANCZOS)
            if name in scene:
                # Mild tonal separation only; keep original alpha, palette and matte finish.
                alpha=im.getchannel('A')
                rgb=im.convert('RGB')
                factor=1.075 if name==water else 1.025 if name in (palace,m['sky']) else 1.045
                rgb=ImageEnhance.Contrast(rgb).enhance(factor)
                if name==water:
                    rgb=ImageEnhance.Brightness(rgb).enhance(.985)
                    rgb=ImageEnhance.Color(rgb).enhance(1.025)
                    rgb=grade_water(rgb)
                im=rgb.convert('RGBA'); im.putalpha(alpha)
            im.save(f,format='PNG',optimize=False,compress_level=6)
def scaled_box(box,name):
    sx,sy=scales[name]
    return [round(v*(sx if i%2==0 else sy),6) for i,v in enumerate(box)]
for e in entries:
    e['source_crop']=scaled_box(e['source_crop'],e['asset'])
assert all(scales[n]==scales[m['play'][0]] for n in m['play'])
pf['crop']=scaled_box(pf['crop'],pf['asset'])
layout.write_text(json.dumps(m,ensure_ascii=False,indent=2),encoding='utf-8')
report={'original_decoded_rgba_bytes':before,'review_decoded_rgba_bytes':after,'asset_count':len(m['assets']),'quality':'Premium HD 2.1x / J.11.4 selective water depth', 'note':'Decoded PNG estimate only; excludes canvases, GPU copies and device overhead; originals retained.'}
(root/'mobile-optimization.json').write_text(json.dumps(report,indent=2))
assert after < 120*1024*1024, report
print('Atlantis mobile review:',json.dumps(report))
