"""Mobile-friendly atlases with a transparent gutter around every real render."""
from PIL import Image
from pathlib import Path
import sys,hashlib
r=Path(sys.argv[1]);out=Path(sys.argv[2])
for color in ['coral','aqua']:
 for name,num,sz,cols,fn in [(color,80,176,10,f'phoenix-hunter-{color}-2503.webp'),('phoenix-'+color,96,112,12,f'rigid-phoenix-{color}-2501b.webp')]:
  stride=sz+4;im=Image.new('RGBA',(cols*stride,(num//cols)*stride))
  for i in range(num):
   a=Image.open(r/name/f'{i:03}.png').convert('RGBA').resize((sz,sz),Image.Resampling.LANCZOS)
   box=a.getbbox()
   assert box and box[0]>0 and box[1]>0 and box[2]<sz and box[3]<sz,(name,i,box)
   im.paste(a,((i%cols)*stride+2,(i//cols)*stride+2))
  path=out/fn;im.save(path,'WEBP',quality=88,method=6,alpha_quality=100)
  print(path.name,im.size,path.stat().st_size,hashlib.sha256(path.read_bytes()).hexdigest(),flush=True)
