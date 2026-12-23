from PIL import Image
from pathlib import Path
import sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
families=[[kind+'-'+str(i) for i in range(4)] for kind in ['fruitVine','sarcophagus','iceGuardian']]+[['ancientGolem-'+str(i) for i in range(5)],['iceGuardian-cooldown-'+str(i) for i in range(1,4)],['guardianWarning-1','guardianFreeze-1']]
names=sum(families,[])
atlas=Image.new('RGBA',(6*196,4*196))
# Common crop for active/cooldown guardian ensures no jump across phase changes.
guardian=[Image.open(p/(n+'.png')).convert('RGBA').getbbox() for n in names if n.startswith('iceGuardian-')]
gb=(min(b[0] for b in guardian),min(b[1] for b in guardian),max(b[2] for b in guardian),max(b[3] for b in guardian))
for group in families:
 imgs=[Image.open(p/(n+'.png')).convert('RGBA') for n in group]
 bounds=[im.getbbox() for im in imgs]
 assert all(b and b[0]>0 and b[1]>0 and b[2]<192 and b[3]<192 for b in bounds),(group,bounds)
 bounds=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 if group[0].startswith('iceGuardian-'):bounds=gb
 for name,im in zip(group,imgs):
  i=names.index(name)
  im=im.crop(bounds)
  if name.startswith('fruitVine-') or name.startswith('guardianWarning') or name.startswith('guardianFreeze'):
   im=im.resize((184,184),Image.Resampling.LANCZOS)
  else:
   scale=178/max(im.size);im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS)
  atlas.alpha_composite(im,(196*(i%6)+2+(192-im.width)//2,196*(i//6)+2+(192-im.height)//2))
atlas.save(dest/'atlas.webp',quality=91,method=6)
bg=Image.new('RGBA',atlas.size,'#334f49');bg.alpha_composite(atlas);bg.thumbnail((1100,850));bg.convert('RGB').save(p/'contact.jpg',quality=93)
print(len(names),'registered variants:',atlas.size)
