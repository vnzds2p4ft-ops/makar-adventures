"""Pack original model orbit and its aligned independent hemisphere/ring layers."""
from PIL import Image, ImageDraw
from pathlib import Path
import hashlib, json, sys
p=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
def rgba(name):return Image.open(p/(name+'.png')).convert('RGBA')
def box(im):return im.getchannel('A').point(lambda a:255 if a>128 else 0).getbbox()
core=rgba('core');front=rgba('ring-front');back=rgba('ring-back')
corewidth=box(core)[2]-box(core)[0];ringwidth=box(front)[2]-box(front)[0]
assert corewidth==156 and ringwidth==202,(corewidth,ringwidth)
# Two coincident, identically scaled polar layers. A two-pixel opaque overlap
# avoids a filtering seam, while identical texels preserve the original image.
upper=Image.new('RGBA',core.size);upper.paste(core.crop((0,0,256,130)),(0,0))
lower=Image.new('RGBA',core.size);lower.paste(core.crop((0,126,256,256)),(0,126))
files={}
for name,im in [('core',core),('upper',upper),('lower',lower),('ring',front),('ring-back',back)]:
 path=dest/f'sphere-2506-{name}.png'
 im.save(path,optimize=True)
 files[path.name]=hashlib.sha256(path.read_bytes()).hexdigest()
atlas=Image.new('RGBA',(1392,928))
for i in range(96):
 im=rgba(f'{i:03}').resize((112,112),Image.Resampling.LANCZOS)
 b=im.getbbox();assert b[0]>0 and b[1]>0 and b[2]<112 and b[3]<112
 atlas.paste(im,((i%12)*116+2,(i//12)*116+2))
path=dest/'rigid-sphere-2501b.webp';atlas.save(path,'WEBP',quality=88,method=6,alpha_quality=100)
files[path.name]=hashlib.sha256(path.read_bytes()).hexdigest()
# Quantify frontal alignment; all sprites share the same 256-square canvas as
# the idle orbit's 112-square frame, and the ring is never resized during charge.
peak=ringwidth/corewidth
model=Image.alpha_composite(Image.alpha_composite(back,core),front)
idle=rgba('idle')
from PIL import ImageChops,ImageStat
diff=ImageStat.Stat(ImageChops.difference(idle,model)).mean
metrics={'version':1,'canvas':256,'coreWidth':corewidth,'ringWidth':ringwidth,'maxScale':peak,'idleCompositeMeanAbsoluteDifference':diff,'assets':files}
(dest/'sphere-geometry-2506.json').write_text(json.dumps(metrics,indent=2)+'\n')
print(json.dumps(metrics,indent=2))
