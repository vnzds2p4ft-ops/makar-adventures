from PIL import Image
from pathlib import Path
import sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
names=['rotatingDisc-'+str(i) for i in range(5)]+['glowingMushrooms-'+str(i) for i in range(3)]+[kind+'-'+str(i) for kind in ['dinoCage','windTotem'] for i in range(4)]+['rotatingDisc-turn-'+str(after)+'-'+str(frame) for after in range(4) for frame in range(1,6)]
atlas=Image.new('RGBA',(6*196,6*196))
for kind in ('rotatingDisc','glowingMushrooms','dinoCage','windTotem'):
 items=[n for n in names if n.startswith(kind+'-')]
 imgs=[Image.open(p/(n+'.png')).convert('RGBA') for n in items]
 bounds=[im.getbbox() for im in imgs]
 assert all(b and b[0]>0 and b[1]>0 and b[2]<192 and b[3]<192 for b in bounds),(kind,bounds)
 box=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 for name,im in zip(items,imgs):
  im=im.crop(im.getbbox() if name=='dinoCage-0' else box)
  if kind=='glowingMushrooms':im=im.resize((184,184),Image.Resampling.LANCZOS)
  else:
   scale=178/max(im.size);im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS)
  i=names.index(name);atlas.alpha_composite(im,(196*(i%6)+2+(192-im.width)//2,196*(i//6)+2+(192-im.height)//2))
atlas.save(dest/'atlas.webp',quality=91,method=6)
bg=Image.new('RGBA',atlas.size,'#334f49');bg.alpha_composite(atlas);bg.thumbnail((1100,700));bg.convert('RGB').save(p/'contact.jpg',quality=92)
print('36 registered variants:',atlas.size)
