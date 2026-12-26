from PIL import Image
from pathlib import Path
import json,hashlib,sys
root=Path(sys.argv[1])
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
manifest={'release':'phoenix-hunter-v24','source':'Phoenix_Hunter_V24_Models.zip','sourceSha256':sha(root/'source/Phoenix_Hunter_V24_Models.zip'),'frameSize':176,'stride':180,'columns':10,'rows':8,'frames':80,'models':{}}
for color in ['coral','aqua']:
 fs=list((root/'frames'/color).glob('*.png'));assert len(fs)==80,(color,len(fs))
 atlas=Image.new('RGBA',(1800,1440))
 bounds=[];digests=set()
 for i in range(80):
  a=Image.open(root/'frames'/color/f'{i:03}.png').convert('RGBA').resize((176,176),Image.Resampling.LANCZOS)
  b=a.getbbox();assert b and b[0]>0 and b[1]>0 and b[2]<176 and b[3]<176,(color,i,b)
  bounds.append(b);digests.add(hashlib.sha256(a.tobytes()).hexdigest())
  atlas.paste(a,(i%10*180+2,i//10*180+2))
 assert len(digests)>=75,(color,len(digests))
 name=f'phoenix-hunter-{color}-v24.webp';p=out/name
 for q in [88,85,82,79]:
  atlas.save(p,'WEBP',quality=q,method=6,alpha_quality=100)
  if p.stat().st_size<650000:break
 assert p.stat().st_size<650000,p.stat().st_size
 with Image.open(p) as saved:
  assert saved.mode=='RGBA' and saved.size==(1800,1440)
  for i in range(80):
   cell=saved.crop((i%10*180,i//10*180,i%10*180+180,i//10*180+180))
   b=cell.getbbox();assert b and b[0]>=3 and b[1]>=3 and b[2]<=177 and b[3]<=177,(color,i,b)
 manifest['models'][color]={'file':name,'width':1800,'height':1440,'quality':q,'bytes':p.stat().st_size,'sha256':sha(p),'blenderSha256':sha(root/'unpacked/models'/f'Phoenix_Hunter_{color}_V24.blend'),'bounds':bounds,'uniquePoses':len(digests)}
 print(color,p.stat().st_size,'quality',q,'unique',len(digests),'bounds',tuple(min(b[j] for b in bounds) if j<2 else max(b[j] for b in bounds) for j in range(4)))
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
