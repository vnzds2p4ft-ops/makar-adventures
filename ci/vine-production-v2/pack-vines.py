from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib,sys
r=Path(sys.argv[1]).resolve();out=Path(__file__).parent
meta={}
def load(p):return Image.open(p).convert('RGBA').resize((192,192),Image.Resampling.LANCZOS)
def write(im,name):
 p=out/name;im.save(p,'WEBP',quality=94,method=6,exact=True)
 meta[name]={'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'width':im.width,'height':im.height}
stages={hp:load(r/'render'/f'vine-{hp}.png') for hp in (1,2,3)}
stages[0]=Image.new('RGBA',(192,192))
for hp in (1,2,3):
 a=np.array(stages[hp].getchannel('A'))/255;assert a.min()==0 and a.max()>.99 and .05<(a>.5).mean()<.42
 write(stages[hp],f'vine-{hp}.webp')
for hp in (1,2,3):
 atlas=Image.new('RGBA',(768,768))
 for i in range(13):
  a=stages[hp] if i==0 else stages[hp-1] if i==12 else load(r/'render'/f'unwrap-{hp}-{i:02}.png')
  atlas.alpha_composite(a,(i%4*192,i//4*192))
 write(atlas,f'vine-release-{hp}.webp')
(out/'manifest.json').write_text(json.dumps({'version':'Vine Wrap 2.1 production','frame':192,'columns':4,'frames':13,'assets':meta},indent=2)+'\n')
print('All static and unwrap assets:',sum(x['bytes'] for x in meta.values()),'bytes')
