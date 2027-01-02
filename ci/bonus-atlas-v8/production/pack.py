from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np, hashlib, json, sys
root=Path(__file__).resolve().parents[2];v=root/'v8';runtime=v/'runtime';out=root/'game-v8/ci/bonus-atlas-v8/assets';out.mkdir(parents=True,exist_ok=True)
M=['bomb','spear-horizontal','spear-vertical','tnt','sphere','scarab-coral','scarab-aqua']
def meta(p):return {'file':p.name,'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
def pack(name,images,w,h,extra):
 cols=12;rows=(len(images)+cols-1)//cols;im=Image.new('RGBA',((w+4)*cols,(h+4)*rows));bounds=[]
 for i,a in enumerate(images):
  a=a.convert('RGBA').resize((w,h),Image.Resampling.LANCZOS)
  box=a.getchannel('A').point(lambda x:255 if x>5 else 0).getbbox()
  assert box and box[0]>=1 and box[1]>=1 and box[2]<w and box[3]<h,(name,i,box)
  bounds.append(list(box));im.paste(a,((i%cols)*(w+4)+2,(i//cols)*(h+4)+2))
 p=out/name
 if not ('--reuse-orbit' in sys.argv and name.startswith('atlas8-orbit-') and p.exists() and p.stat().st_size>0):
  im.save(p,format='WEBP',quality=91,method=4,exact=True)
 return {**meta(p),'width':im.width,'height':im.height,'frames':len(images),'frameWidth':w,'frameHeight':h,'bounds':bounds,**extra}
manifest={'release':'bonus-atlas-v8','orbit':{},'flight':{},'sphereLayers':{},'source':'Atlas V8 approved .blend models; original game IDs and clocks unchanged'}
for m in M:
 d=runtime/m/'orbit';old=v/'work/motion'/m
 samples=[]
 for i in range(48):
  p=d/f'{i:03}.png' if i%2 else old/f'{i//2:03}.png'
  a=Image.open(p).convert('RGBA')
  if i==0:
   # The settled front uses the previously approved oversampled render.
   # Keep exactly the motion canvas scale. The scarab's still camera is 1.45
   # rather than 1.49, hence the slight centered fit.
   a=Image.open(v/'delivery/package/renders'/f'{m}-front.png').convert('RGBA')
   if m.startswith('scarab'):
    size=round(a.width*1.45/1.49);b=a.resize((size,size),Image.Resampling.LANCZOS);a=Image.new('RGBA',a.size);a.paste(b,((a.width-size)//2,(a.height-size)//2))
  samples.append(a)
 # Keep the 96 existing runtime slots, 48 actual evaluated 3D views.
 # Each pair samples the nearest native pose, with no synthetic image blending.
 frames=[samples[((i+1)//2)%48] for i in range(96)]
 sz=128 if m=='bomb' else 112
 manifest['orbit'][m]=pack(f'atlas8-orbit-{m}.webp',frames,sz,sz,{'nativeFrames':48,'nativeAngles':[i*7.5 for i in range(48)],'sampling':'nearest native 7.5 degree pose','rotation':'longitudinal' if m.startswith('spear') else 'authored 3D orbit'})
# Reconstruct the two visible halves using the genuine assembled core render.
# Individual isolated hemisphere renders expose their interior caps; never
# show those caps on the field. Alpha partition preserves the round silhouette.
d=runtime/'sphere/layers';core=Image.open(d/'core.png').convert('RGBA');full=Image.open(d/'full.png').convert('RGBA')
a=np.asarray(core).astype(float);u=np.asarray(Image.open(d/'upper.png').convert('RGBA')).astype(float)
upper=np.minimum(a[:,:,3],u[:,:,3])/255
corealpha=a[:,:,3]/255
lower=np.divide(corealpha-upper,1-upper,out=np.zeros_like(upper),where=upper<.999999).clip(0,1)
parts={}
for name,mask in [('upper',upper),('lower',lower)]:
 b=a.copy();b[:,:,3]=mask*255;parts[name]=Image.fromarray(np.rint(b).astype('uint8'),'RGBA')
parts['core']=core
for name in ['ring','ring-back']:
 r=Image.open(d/(name+'.png')).convert('RGBA')
 if name=='ring':
  # Use the actual integrated material and shadow where the front ring is
  # visible; retain the physical mesh alpha.
  raw=np.asarray(r).copy();raw[:,:,:3]=np.asarray(full)[:,:,:3];r=Image.fromarray(raw,'RGBA')
 parts[name]=r
for name,a in parts.items():
 p=out/f'atlas8-sphere-{name}.png';a.save(p,optimize=True);manifest['sphereLayers'][name]={**meta(p),'width':256,'height':256}
comp=Image.new('RGBA',(256,256))
for name in ['ring-back','upper','lower','ring']:comp=Image.alpha_composite(comp,parts[name])
# Measure actual composited opaque-background color difference.
def rgb(a):
 b=Image.new('RGBA',a.size,(190,180,220,255));b.alpha_composite(a);return np.asarray(b.convert('RGB'),dtype=float)
mae=np.abs(rgb(full)-rgb(comp)).mean(axis=(0,1)).tolist();manifest['sphereCompositeMAE']=mae
print('Sphere integrated layers mean RGB diff:',mae)
assert max(mae)<3.0,mae
comp.save(runtime/'sphere-composite.png')
if '--no-flight' not in sys.argv:
 for m in ('scarab-coral','scarab-aqua'):
  c=m.split('-')[1];frames=[Image.open(runtime/m/'flight'/f'{i:03}.png').convert('RGBA') for i in range(125)]
  manifest['flight'][c]=pack(f'atlas8-flight-{c}.webp',frames,144,112,{'nativeFrames':125,'phases':{'deploy':[0,22],'search':[23,102],'fly':[103,113],'strike':[114,124]}})
 (out/'atlas8.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('Packed',len(manifest['orbit']),len(manifest['flight']),len(manifest['sphereLayers']))
