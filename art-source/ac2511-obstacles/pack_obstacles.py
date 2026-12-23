from PIL import Image
from pathlib import Path
from collections import defaultdict
import sys
p=Path(sys.argv[1]); dest=Path(sys.argv[2]); dest.mkdir(parents=True,exist_ok=True)
directions=['right','up','left','down']
names=[f'{kind}-{stage}' for kind in ['rayIdol','dinoEgg','coconut'] for stage in range(4)]+[f'turtle-{direction}-{stage}' for direction in directions for stage in range(4)]
families=defaultdict(list)
for name in names: families[name.split('-')[0]].append(name)
atlas=Image.new('RGBA',(8*196,4*196))
for kind,items in families.items():
 imgs=[Image.open(p/(n+'.png')).convert('RGBA') for n in items]
 bounds=[im.getbbox() for im in imgs]
 assert all(b[0]>0 and b[1]>0 and b[2]<imgs[0].width and b[3]<imgs[0].height for b in bounds),(kind,bounds)
 box=(min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds))
 for name,im in zip(items,imgs):
  im=im.crop(box)
  if True:
   scale=179/max(im.size); im=im.resize(tuple(round(v*scale) for v in im.size),Image.Resampling.LANCZOS)
  i=names.index(name); atlas.alpha_composite(im,(196*(i%8)+2+(192-im.width)//2,196*(i//8)+2+(192-im.height)//2))
atlas.save(dest/'atlas.webp',quality=91,method=6)
bg=Image.new('RGBA',atlas.size,'#334f49');bg.alpha_composite(atlas);bg.thumbnail((1100,700));bg.convert('RGB').save(p/'contact.jpg',quality=90)
print('28 registered variants:',atlas.size)
