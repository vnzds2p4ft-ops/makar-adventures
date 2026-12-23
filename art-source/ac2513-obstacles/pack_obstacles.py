from PIL import Image
from pathlib import Path
import sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
names=[kind+'-'+str(i) for kind in ('parrot','seeds','ancientStatue','atlantisHeart') for i in range(4)]+['heartRune-0','heartRune-1']
atlas=Image.new('RGBA',(6*196,3*196))
for kind in ('parrot','seeds','ancientStatue','atlantisHeart','heartRune'):
 items=[name for name in names if name.startswith(kind+'-')]
 imgs=[Image.open(p/(n+'.png')).convert('RGBA') for n in items]
 bounds=[im.getbbox() for im in imgs]
 assert all(b and b[0]>0 and b[1]>0 and b[2]<192 and b[3]<192 for b in bounds),(kind,bounds)
 # Preserve registration for live stages. The released bird gets its own natural centered scale.
 box=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 for name,im in zip(items,imgs):
  if name in ('seeds-0','parrot-0'): im=im.crop(im.getbbox())
  else: im=im.crop(box)
  if kind=='heartRune' or kind=='seeds' and name!='seeds-0':im=im.resize((184,184),Image.Resampling.LANCZOS)
  else:
   scale=178/max(im.size);im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS)
  i=names.index(name);atlas.alpha_composite(im,(196*(i%6)+2+(192-im.width)//2,196*(i//6)+2+(192-im.height)//2))
atlas.save(dest/'atlas.webp',quality=91,method=6)
bg=Image.new('RGBA',atlas.size,'#334f49');bg.alpha_composite(atlas);bg.thumbnail((1100,700));bg.convert('RGB').save(p/'contact.jpg',quality=92)
print('18 registered variants:',atlas.size)
