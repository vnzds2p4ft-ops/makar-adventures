from PIL import Image
from pathlib import Path
from collections import defaultdict
import sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
families=defaultdict(list)
for f in p.glob('*.png'):families[f.stem.rsplit('-',1)[0]].append(f)
for kind,files in families.items():
 imgs=[Image.open(f).convert('RGBA') for f in files]
 bounds=[im.getbbox() for im in imgs]
 assert all(b[0]>0 and b[1]>0 and b[2]<192 and b[3]<192 for b in bounds), (kind,bounds)
 box=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 for f,im in zip(files,imgs):
  im=im.crop(box)
  if kind in ['magicWater','moss','iceV2']:
   im=im.resize((185,185),Image.Resampling.LANCZOS)
  else:
   scale=179/max(im.size);im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
  if kind=='magicWater':
   a=im.getchannel('A');v=a.load()
   for y in range(8,im.height-8):
    for x in range(8,im.width-8):v[x,y]=round(v[x,y]*.81)
   im.putalpha(a)
  canvas=Image.new('RGBA',(192,192));canvas.alpha_composite(im,((192-im.width)//2,(192-im.height)//2))
  canvas.save(dest/(f.stem+'.webp'),quality=91,method=6)
print('Generated',len(list(dest.glob('*.webp'))),'registered sprite variants.')
