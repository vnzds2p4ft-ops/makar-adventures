"""Pack Blender masters to 192px overlays and 2×2 96px shard atlas."""
from PIL import Image
from pathlib import Path
import sys,hashlib,json
src=Path(sys.argv[1]);dst=Path(__file__).parent;manifest={}
def write(im,name):
    p=dst/name;im.save(p,format='WEBP',quality=92,method=6,exact=True)
    data=p.read_bytes();manifest[name]={'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'width':im.width,'height':im.height}
for hp in (1,2):
    im=Image.open(src/f'iceV2-{hp}.png').convert('RGBA')
    assert im.size==(512,512);im=im.resize((192,192),Image.Resampling.LANCZOS)
    a=im.getchannel('A');center=a.crop((66,66,126,126))
    # The central live chip remains visible. No opaque centre or baked chip.
    assert sum(center.getdata())/(60*60*255)<.22
    assert a.getextrema()[0]==0 and a.getextrema()[1]>160
    write(im,f'iceV2-{hp}.webp')
atlas=Image.new('RGBA',(192,192))
for i in range(4):
    im=Image.open(src/f'shard-{i}.png').convert('RGBA').resize((96,96),Image.Resampling.LANCZOS)
    atlas.alpha_composite(im,(i%2*96,i//2*96))
write(atlas,'ice-shards.webp')
(dst/'manifest.json').write_text(json.dumps({'version':'Ice Production 2.0','assets':manifest},indent=2)+'\n')
print(manifest)
