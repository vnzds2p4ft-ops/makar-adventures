"""Pack the six Blender masters into a fixed 3×2, 128px/cell transparent WebP."""
from PIL import Image
from pathlib import Path
import sys
root=Path(sys.argv[1]);out=Image.new('RGBA',(384,256),(0,0,0,0))
for i,n in enumerate(['brace','rail','plankA','plankB','splinter','chip']):
    im=Image.open(root/(n+'.png')).convert('RGBA')
    bbox=im.getchannel('A').point(lambda a:255 if a>128 else 0).getbbox()
    assert bbox and bbox[0]>0 and bbox[1]>0 and bbox[2]<192 and bbox[3]<192,bbox
    im=im.crop(bbox);im.thumbnail((120,120),Image.Resampling.LANCZOS)
    x=(i%3)*128+(128-im.width)//2;y=(i//3)*128+(128-im.height)//2
    out.alpha_composite(im,(x,y))
out.save(Path(__file__).parent/'crate-fragments.webp',quality=92,method=6,exact=True)
