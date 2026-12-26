"""Original procedural decorative frame assets. No source picture is modified."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageColor

ROOT=Path(__file__).parent
SIZE=768
OUT=256
X,Y=np.meshgrid(np.arange(SIZE)/(SIZE-1),np.arange(SIZE)/(SIZE-1))
def color(c): return np.array(ImageColor.getrgb(c),dtype=float)
def mask(inset,radius):
    m=Image.new('L',(SIZE,SIZE))
    d=ImageDraw.Draw(m)
    d.rounded_rectangle((round(inset*SIZE),round(inset*SIZE),round((1-inset)*SIZE)-1,round((1-inset)*SIZE)-1),
                        radius=round(radius*SIZE),fill=255)
    return m
def ramp(top,mid,bottom):
    t=np.clip(.74*Y+.26*X,0,1)[...,None]
    return np.where(t<.5,color(top)+(color(mid)-color(top))*(t*2),color(mid)+(color(bottom)-color(mid))*((t-.5)*2))
def layer(img,inset,radius,a,b,c):
    rgb=np.clip(ramp(a,b,c),0,255).astype('uint8')
    im=Image.fromarray(rgb,'RGB').convert('RGBA');im.putalpha(mask(inset,radius));img.alpha_composite(im)
def pxy(points):return [(round(x*SIZE),round(y*SIZE)) for x,y in points]
def diamond(d,x,y,r,base,shine,shade,stretch=1):
    d.polygon(pxy([(x,y-r*stretch),(x+r,y),(x,y+r*stretch),(x-r,y)]),fill=shade)
    d.polygon(pxy([(x,y-r*stretch),(x+r,y),(x,y+r*stretch),(x-r*.68,y)]),fill=base)
    d.polygon(pxy([(x,y-r*stretch),(x,y),(x-r*.68,y)]),fill=shine)
def frame(row):
    dark,main,light,trim,gem=[row[x] for x in ('dark','main','light','trim','gem')]
    out=Image.new('RGBA',(SIZE,SIZE))
    # Multiple bevels. Every shape is inset and the centre remains transparent.
    layer(out,.006,.181,dark,dark,'#1e3140')
    layer(out,.014,.175,light,main,dark)
    layer(out,.030,.164,trim,main,dark)
    layer(out,.046,.150,main,dark,light)
    layer(out,.061,.137,dark,main,dark)
    layer(out,.070,.128,trim,light,trim)
    # Inner transparent aperture with identical rounding across the catalogue.
    alpha=np.array(out.getchannel('A'));alpha[np.array(mask(.078,.122))>0]=0
    out.putalpha(Image.fromarray(alpha))
    d=ImageDraw.Draw(out)
    # Tiny jewel insets at diagonal corners, inside the curved ring.
    for cx,cy in ((.072,.072),(.928,.072),(.072,.928),(.928,.928)):
        r=.025
        diamond(d,cx,cy,r,gem,light,dark,1)
    # A matched small crown plate on the top and base rim: material-specific
    # silhouette, never extending into the portrait's central aperture.
    for cy in (.036,.964):
        if row['motif']=='pearl':
            for cx,r in ((.47,.012),(.5,.018),(.53,.012)):
                d.ellipse((round((cx-r)*SIZE),round((cy-r)*SIZE),round((cx+r)*SIZE),round((cy+r)*SIZE)),fill=gem,outline=dark,width=2)
                d.ellipse((round((cx-r*.6)*SIZE),round((cy-r*.6)*SIZE),round((cx+r*.15)*SIZE),round((cy+r*.05)*SIZE)),fill=light)
        elif row['motif']=='leaf':
            for sign in (-1,1):
                d.polygon(pxy([(.5,cy),(.5+sign*.029,cy-.017),(.5+sign*.055,cy),(.5+sign*.029,cy+.014)]),fill=gem,outline=dark)
                d.line(pxy([(.5+sign*.009,cy),(.5+sign*.047,cy)]),fill=light,width=3)
        elif row['motif']=='sun':
            d.ellipse((round(.482*SIZE),round((cy-.018)*SIZE),round(.518*SIZE),round((cy+.018)*SIZE)),fill=gem,outline=dark,width=2)
            d.line(pxy([(.461,cy),(.475,cy)]),fill=light,width=4);d.line(pxy([(.525,cy),(.539,cy)]),fill=light,width=4)
        elif row['motif']=='amber':
            for cx in (.47,.50,.53):diamond(d,cx,cy,.014,gem,light,dark,.75)
        elif row['motif']=='lapis':
            for cx in (.47,.53):diamond(d,cx,cy,.013,trim,light,dark,.9)
            diamond(d,.5,cy,.021,gem,light,dark,.83)
        else:
            diamond(d,.5,cy,.022,gem,light,dark,.85)
            for sign in (-1,1):diamond(d,.5+sign*.035,cy,.011,gem,light,dark,1)
    return out.resize((OUT,OUT),Image.Resampling.LANCZOS)
rows=json.loads((ROOT/'catalog.json').read_text())
for row in rows:
    frame(row).save(ROOT/'frames'/f"{row['id']}.png",optimize=True)
# Contact sheet for local visual QA only, on the game's sapphire tone.
sheet=Image.new('RGB',(900,600),'#31566f');d=ImageDraw.Draw(sheet)
for i,row in enumerate(rows):
    x=(i%3)*300+30;y=(i//3)*300+12
    img=Image.new('RGBA',(240,240),'#6092a3')
    # Neutral dummy aperture, not a character or borrowed asset.
    ImageDraw.Draw(img).ellipse((61,51,179,169),fill='#95b8c4')
    img.alpha_composite(frame(row).resize((240,240),Image.Resampling.LANCZOS))
    sheet.paste(img.convert('RGB'),(x,y))
    d.text((x,y+248),row['id']+'  '+str(row['price']),fill='#fff3d4')
sheet.save(ROOT.parent.parent/'frame-preview.png')
