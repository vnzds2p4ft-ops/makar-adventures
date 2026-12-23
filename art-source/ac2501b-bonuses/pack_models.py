"""Pack independent 96-frame rigid-model orbits for Pixi; 112px content + 2px gutter."""
from PIL import Image
from pathlib import Path
import sys,json,hashlib
source=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
names=['spear-horizontal','spear-vertical','phoenix-coral','phoenix-aqua','sphere','tnt']
for n in names:
 im=Image.new('RGBA',(12*116,8*116))
 for i in range(96):
  tile=Image.open(source/n/f'{i:03}.png').convert('RGBA').resize((112,112),Image.Resampling.LANCZOS)
  assert tile.getbbox() and tile.getbbox()[0]>0 and tile.getbbox()[2]<112,(n,i,tile.getbbox())
  im.paste(tile,((i%12)*116+2,(i//12)*116+2))
 path=out/f'rigid-{n}-2501b.webp';im.save(path,'WEBP',quality=88,method=6,alpha_quality=100)
 check=Image.open(path);assert check.size==(1392,928) and check.mode=='RGBA'
 print(n,path.stat().st_size,hashlib.sha256(path.read_bytes()).hexdigest())
