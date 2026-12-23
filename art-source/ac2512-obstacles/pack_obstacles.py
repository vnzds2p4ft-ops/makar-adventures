from PIL import Image
from pathlib import Path
from collections import defaultdict
import sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
names=['magicTrap-0','magicTrap-1','magicTrap-2','freeze-1','frostWarning-1','vortexWarning-1','frostTotem-1','frostTotem-2','frostTotem-cooldown-1','frostTotem-cooldown-2','sandVortex-1','sandVortex-2','sandVortex-cooldown-1','sandVortex-cooldown-2','pearlShell-0','pearlShell-1','pearlShell-2']
families=defaultdict(list)
for n in names:families[n.split('-')[0]].append(n)
atlas=Image.new('RGBA',(6*196,3*196))
for kind,items in families.items():
 imgs=[Image.open(p/(n+'.png')).convert('RGBA') for n in items]
 bounds=[im.getbbox() for im in imgs]
 assert all(b[0]>0 and b[1]>0 and b[2]<imgs[0].width and b[3]<imgs[0].height for b in bounds),(kind,bounds)
 box=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 for name,im in zip(items,imgs):
  im=im.crop(box)
  if kind in ['magicTrap','freeze','frostWarning','vortexWarning']: im=im.resize((185,185),Image.Resampling.LANCZOS)
  else:
   scale=179/max(im.size);im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS)
  i=names.index(name);atlas.alpha_composite(im,(196*(i%6)+2+(192-im.width)//2,196*(i//6)+2+(192-im.height)//2))
atlas.save(dest/'atlas.webp',quality=91,method=6)
bg=Image.new('RGBA',atlas.size,'#334f49');bg.alpha_composite(atlas);bg.thumbnail((1100,700));bg.convert('RGB').save(p/'contact.jpg',quality=90)
print('17 registered variants:',atlas.size)
