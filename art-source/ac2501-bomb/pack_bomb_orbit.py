"""Pack actual Blender renders in cyclic order, with transparent 2px gutters."""
from PIL import Image
from pathlib import Path
import sys
source, output = map(Path,sys.argv[1:])
atlas=Image.new('RGBA',(12*132,8*132),(0,0,0,0))
for step in range(96):
    view=Image.open(source/f'{step:03}.png').convert('RGBA').resize((128,128),Image.Resampling.LANCZOS)
    atlas.paste(view,((step%12)*132+2,(step//12)*132+2))
atlas.save(output,quality=92,method=6,exact=True)
