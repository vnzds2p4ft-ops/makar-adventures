"""Convert transparent 512px Blender masters to production WebP + hash manifest."""
from pathlib import Path
import hashlib,json,sys
from PIL import Image
render=Path(sys.argv[1])
out=Path(__file__).parent
assets={}
for hp in (1,2,3):
    name=f'crate-{hp}.webp'
    im=Image.open(render/f'crate-{hp}.png').convert('RGBA')
    assert im.size==(512,512)
    im=im.resize((192,192),Image.Resampling.LANCZOS)
    alpha=im.getchannel('A')
    bbox=alpha.point(lambda a:255 if a>128 else 0).getbbox()
    assert bbox and bbox[0]>=2 and bbox[1]>=2 and bbox[2]<=190 and bbox[3]<=190, bbox
    assert bbox[2]-bbox[0]>=162 and bbox[3]-bbox[1]>=162,bbox
    im.save(out/name,format='WEBP',quality=92,method=6,exact=True)
    data=(out/name).read_bytes()
    assets[name]={'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'width':192,'height':192,'alphaBounds':list(bbox)}
    print(name,assets[name])
assert len({a['sha256'] for a in assets.values()})==3
(out/'manifest.json').write_text(json.dumps({'version':'Obstacle 3D Production 2.0 — Crate V1','source':'render-crate.py','masterSize':512,'stages':{'crate-1.webp':'fractured slat and rail','crate-2.webp':'damaged reinforcement','crate-3.webp':'intact crossed reinforcement'},'assets':assets},indent=2,ensure_ascii=False)+'\n')
