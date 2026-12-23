"""Pack actual rigid chip views and real solid fragments, max 2 textures."""
from pathlib import Path
from PIL import Image
import sys,json,hashlib
source=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
names=['strawberry','diamond','leaf','banana']
atlas=Image.new('RGBA',(14*116,10*116));cuts=Image.new('RGBA',(16*68,10*68))
def frame(path,size):
 im=Image.open(path).convert('RGBA').resize((size,size),Image.Resampling.LANCZOS)
 b=im.getbbox();assert b and b[0]>0 and b[1]>0 and b[2]<size and b[3]<size,(path,b)
 return im
for i,n in enumerate(names):
 for j in range(35):
  k=i*35+j;path=source/n/f'pose-{j:02}.png'
  if j==17:path=source/n/'preview.png'
  atlas.paste(frame(path,112),((k%14)*116+2,(k//14)*116+2))
 for j in range(5):
  for a in range(8):
   k=(i*5+j)*8+a
   cuts.paste(frame(source/n/f'cut-{j}-{a}.png',64),((k%16)*68+2,(k//16)*68+2))
 frame(source/n/'preview.png',224).save(out/f'tile-{n}.webp','WEBP',quality=94,alpha_quality=100,method=6)
for n,im in [('chip-poses-2502.webp',atlas),('chip-fragments-2502.webp',cuts)]:
 p=out/n;im.save(p,'WEBP',quality=88,method=6,alpha_quality=100);print(n,p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
