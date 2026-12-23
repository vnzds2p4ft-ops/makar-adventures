from PIL import Image
from pathlib import Path
import sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
families=[[kind+'-'+str(i) for i in range(4)] for kind in ['seekerBird','stormCrystal','shockTotem']]+[['treasury-'+str(i) for i in range(8)],['treasuryKey-'+str(i) for i in range(3)],['seekerFlight-1'],['stormTarget-1','shockTarget-1']]
names=sum(families,[])
atlas=Image.new('RGBA',(6*196,5*196))
for group in families:
 imgs=[Image.open(p/(n+'.png')).convert('RGBA') for n in group]
 bounds=[im.getbbox() for im in imgs]
 assert all(b and b[0]>0 and b[1]>0 and b[2]<192 and b[3]<192 for b in bounds),(group,bounds)
 bounds=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 for name,im in zip(group,imgs):
  i=names.index(name)
  if name.startswith('treasuryKey'):
   # keep a key at the edge of its cell, rather than over the chip
   im=im.resize((184,184),Image.Resampling.LANCZOS)
  else:
   im=im.crop(bounds);scale=178/max(im.size);im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS)
  atlas.alpha_composite(im,(196*(i%6)+2+(192-im.width)//2,196*(i//6)+2+(192-im.height)//2))
atlas.save(dest/'atlas.webp',quality=91,method=6)
bg=Image.new('RGBA',atlas.size,'#334f49');bg.alpha_composite(atlas);bg.thumbnail((1100,850));bg.convert('RGB').save(p/'contact.jpg',quality=92)
print(len(names),'registered variants:',atlas.size)
