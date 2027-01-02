"""Compare actual original and corrected motion with the user's real V8 sprites.
Illustrative asset compositing at runtime sample times; not a live capture."""
import sys,json,math,subprocess
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(sys.argv[1]);d=json.loads(Path(sys.argv[2]).read_text());out=sys.argv[3]
tile=d['tile'];cols=d['cols'];rows=d['rows'];W=720;H=940;cx=W//2;cy=474;X=cx-cols*tile//2;Y=cy-rows*tile//2
p=root/'public/adventure-crafted';b=p/'bonuses'
chip=Image.open(p/'field/chip-poses-2502.webp').convert('RGBA')
flight=Image.open(b/'atlas8-flight-aqua.webp').convert('RGBA')
effects=Image.open(b/'effects-v1-atlas.webp').convert('RGBA')
def crop(im,i,columns,sx,sy,w,h):
 x=i%columns*sx+2;y=i//columns*sy+2
 return im.crop((x,y,x+w,y+h))
chips=[crop(chip,i*35+17,14,116,116,112,112) for i in range(4)]
frames=[crop(flight,i,12,148,116,144,112) for i in range(125)]
ion=crop(effects,33,8,148,148,144,144)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def title(draw,y,text,size,b=True):draw.text((cx,y),text,font=ImageFont.truetype(bold if b else font,size),fill='#253c4b',anchor='mt')
def sprite(im,a,x,y,w,h,rot=0,alpha=1,tint=None):
 if alpha<=0:return
 z=a.resize((max(1,round(w)),max(1,round(h))),Image.Resampling.LANCZOS)
 if tint:
  z=Image.merge('RGBA',tuple(z.getchannel(k).point(lambda v,i=i:round(v*tint[i]/255)) for i,k in enumerate('RGB'))+(z.getchannel('A'),))
 if alpha<1:z.putalpha(z.getchannel('A').point(lambda v:round(v*alpha)))
 if rot:z=z.rotate(-rot*180/math.pi,Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(z,(round(x-z.width/2),round(y-z.height/2)))
def scene(s,frame):
 poses=frame['poses']
 im=Image.new('RGBA',(W,H),'#e7ebf0');draw=ImageDraw.Draw(im)
 title(draw,9,"Makar’s Adventures",22);title(draw,40,s['title'],24);title(draw,73,frame['phase'],17,False)
 draw.rounded_rectangle((X-9,Y-9,X+tile*cols+9,Y+tile*rows+9),14,fill='#4b366e')
 draw.rounded_rectangle((X-5,Y-5,X+tile*cols+5,Y+tile*rows+5),10,fill='#aa91c3')
 draw.rectangle((X,Y,X+tile*cols,Y+tile*rows),fill='#466a79')
 removed={(round(s['start']['x']),round(s['start']['y']))}
 removed|={(round(t['x']),round(t['y'])) for t,p in zip(s['targets'],poses) if p['landed']}
 for r in range(rows):
  for c in range(cols):
   x=X+c*tile;y=Y+r*tile
   draw.rounded_rectangle((x+1,y+1,x+tile-1,y+tile-1),6,fill='#769eac' if (r+c)%2==0 else '#638a9b',outline='#527a89',width=1)
   dx=x+tile/2-cx;dy=y+tile/2-cy
   if (round(dx),round(dy)) in removed:continue
   sprite(im,chips[(r*7+c*3+r*c)%4],x+tile/2,y+tile/2,tile*1.03525,tile*1.03525)
 # Project real motion and actual 3D atlas pose. Draw in stable flight order.
 for p in poses:
  if not p['active']:continue
  for q in p['trail']:
   if q['alpha']>0:sprite(im,ion,cx+q['x'],cy+q['y'],tile*q['size'],tile*q['size'],alpha=q['alpha'],tint=(69,189,182))
  sprite(im,frames[p['index']].transpose(Image.Transpose.FLIP_LEFT_RIGHT) if p.get('flipX') else frames[p['index']],cx+p['x'],cy+p['y'],tile*2.1*p['scale'],tile*2.1*p['scale']*112/144,p['heading'])
 title(draw,H-63,'Оригинальные 3D-текстуры и игровые траектории',19,False)
 title(draw,H-35,'Графический предпросмотр, не запись игры',17,False)
 return im
pr=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate','30','-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',out],stdin=subprocess.PIPE)
for s in d['scenes']:
 for poses in s['frames']:pr.stdin.write(scene(s,poses).convert('RGB').tobytes())
pr.stdin.close();assert pr.wait()==0
