from PIL import Image
from pathlib import Path
import sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
families=[['pairedRune-'+str(g)+'-'+str(i) for i in range(3)] for g in range(4)]+[[kind+'-'+str(i) for i in range(4)] for kind in ['reinforcedChain','lightningOrb']]+[['sandWorm-'+d+'-'+str(i) for i in range(4)] for d in ['right','up','left','down']]+[['wormTrail-1','lightningTarget-1']]
names=sum(families,[])
atlas=Image.new('RGBA',(8*196,5*196))
wb=[Image.open(p/(n+'.png')).convert('RGBA').getbbox() for n in names if n.startswith('sandWorm-')]
wb=(min(b[0] for b in wb),min(b[1] for b in wb),max(b[2] for b in wb),max(b[3] for b in wb))
cb=[Image.open(p/(n+'.png')).convert('RGBA').getbbox() for n in names if n.startswith('reinforcedChain-')]
cb=(min(b[0] for b in cb),min(b[1] for b in cb),max(b[2] for b in cb),max(b[3] for b in cb))
for group in families:
 imgs=[Image.open(p/(n+'.png')).convert('RGBA') for n in group]
 bounds=[im.getbbox() for im in imgs]
 assert all(b and b[0]>0 and b[1]>0 and b[2]<192 and b[3]<192 for b in bounds),(group,bounds)
 bounds=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 if group[0].startswith('sandWorm-'):bounds=wb
 if group[0].startswith('reinforcedChain-'):bounds=cb
 for name,im in zip(group,imgs):
  i=names.index(name)
  im=im.crop(bounds)
  if name.startswith('pairedRune-') or name.startswith('reinforcedChain-') or name in ['wormTrail-1','lightningTarget-1']:im=im.resize((184,184),Image.Resampling.LANCZOS)
  else:
   scale=178/max(im.size);im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS)
  atlas.alpha_composite(im,(196*(i%8)+2+(192-im.width)//2,196*(i//8)+2+(192-im.height)//2))
atlas.save(dest/'atlas.webp',quality=91,method=6)
bg=Image.new('RGBA',atlas.size,'#334f49');bg.alpha_composite(atlas);bg.thumbnail((1300,850));bg.convert('RGB').save(p/'contact.jpg',quality=93)
print(len(names),'registered variants:',atlas.size)
