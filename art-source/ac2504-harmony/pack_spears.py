from PIL import Image
from pathlib import Path
import sys,hashlib
r=Path(sys.argv[1]);out=Path(sys.argv[2])
for name in ['spear-horizontal','spear-vertical']:
 im=Image.new('RGBA',(1392,928))
 for i in range(96):
  a=Image.open(r/name/f'{i:03}.png').convert('RGBA').resize((112,112),Image.Resampling.LANCZOS)
  b=a.getbbox();assert b and b[0]>0 and b[1]>0 and b[2]<112 and b[3]<112,(name,i,b)
  im.paste(a,((i%12)*116+2,(i//12)*116+2))
 fn=out/f'rigid-{name}-2501b.webp';im.save(fn,'WEBP',quality=88,method=6,alpha_quality=100)
 print(fn,fn.stat().st_size,hashlib.sha256(fn.read_bytes()).hexdigest())
