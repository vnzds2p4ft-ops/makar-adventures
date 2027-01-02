"""Asset compositing QA preview, not a capture of the live Pixi board.
Run with the assembled game's public assets and preview.cjs pose JSON."""
import sys,json,math,subprocess
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops
root=Path(sys.argv[1]);poses=json.loads(Path(sys.argv[2]).read_text());out=sys.argv[3]
p=root/'public/adventure-crafted';b=p/'bonuses'
sheet=Image.open(Path(__file__).resolve().parents[1]/'assets/effects-v1-atlas.webp').convert('RGBA')
old=Image.open(b/'vfx-atlas.webp').convert('RGBA')
manifest=json.loads((b/'atlas8.json').read_text())
chip=Image.open(p/'field/chip-poses-2502.webp').convert('RGBA')
S=72;X=108;Y=146;W=H=720;C=(360,398)
def crop(im,i,cols,sw,sh,w,h):
 x=i%cols*sw+2;y=i//cols*sh+2
 return im.crop((x,y,x+w,y+h))
norm=[crop(chip,i*35+17,14,116,116,112,112) for i in range(4)]
vfx=[crop(sheet,i,8,148,148,144,144) for i in range(52)]
legacy={k:crop(old,i,4,196,196,192,192) for i,k in enumerate(['glow','ring','fire','flame','smoke','spark','plasma','air'])}
bonus={}
for k,m in manifest['orbit'].items():
 im=Image.open(b/m['file']).convert('RGBA');bonus[k]=crop(im,0,12,m['frameWidth']+4,m['frameHeight']+4,m['frameWidth'],m['frameHeight'])
flight=Image.open(b/manifest['flight']['aqua']['file']).convert('RGBA')
flightframes=[crop(flight,i,12,148,116,144,112) for i in range(125)]
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def text(d,x,y,t,size,b=False,fill='#243944'):d.text((x,y),t,font=ImageFont.truetype(bold if b else font,size),fill=fill,anchor='mt')
layout=[[0,1,2,3,0,2,1],[1,3,0,2,3,1,0],[1,0,2,3,2,1,0],[3,2,1,3,0,1,0],[2,3,1,2,3,0,2],[0,1,2,3,3,1,2],[2,3,0,1,3,0,2]]
def cell(r,c):return X+c*S+S/2,Y+r*S+S/2
def sprite(im,asset,pos,size,alpha=1,tint=None,rotation=0,height=None):
 if alpha<=.008 or size<1:return
 width=max(1,round(size));ht=max(1,round(height if height is not None else size))
 a=asset.resize((width,ht),Image.Resampling.BICUBIC)
 if tint:
  a=Image.merge('RGBA',tuple(a.getchannel(k).point(lambda n, v=tint[i]:round(n*v/255)) for i,k in enumerate('RGB'))+(a.getchannel('A'),))
 if alpha<1:a.putalpha(a.getchannel('A').point(lambda n:round(n*alpha)))
 if rotation:a=a.rotate(-rotation*180/math.pi,Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(a,(round(pos[0]-a.width/2),round(pos[1]-a.height/2)))
def field(label,subtitle,objects={},removed=set()):
 im=Image.new('RGBA',(W,H),'#e3e9ee');d=ImageDraw.Draw(im)
 text(d,360,15,'Makar’s Adventures',24,True)
 text(d,360,51,label,32,True)
 text(d,360,99,subtitle,18)
 d.rounded_rectangle((X-9,Y-9,X+S*7+9,Y+S*7+9),14,fill='#4b366e')
 d.rounded_rectangle((X-5,Y-5,X+S*7+5,Y+S*7+5),10,fill='#aa91c3')
 d.rectangle((X,Y,X+S*7,Y+S*7),fill='#466a79')
 for r,row in enumerate(layout):
  for c,n in enumerate(row):
   x=X+c*S;y=Y+r*S
   d.rounded_rectangle((x+1,y+1,x+S-1,y+S-1),6,fill='#769eac' if (r+c)%2==0 else '#638a9b',outline='#527a89',width=1)
   if (r,c) in removed:continue
   k=objects.get((r,c),n)
   a=norm[k] if isinstance(k,int) else bonus[k]
   sprite(im,a,cell(r,c),S*(1.03525 if isinstance(k,int) else 1.1))
 text(d,360,670,'Графический предпросмотр · не запись игры',16)
 return im
def impulse(im,p,pos,colour,accent=None):
 sprite(im,legacy['ring'],pos,S*p['ringSize'],p['ringAlpha'],accent or colour)
 sprite(im,vfx[p['frame']],pos,S*p['glowSize'],p['glowAlpha'],colour)
def render(scene,j):
 # j is 60fps pose index, exported at 30fps for review
 if scene in ['bomb','tnt']:
  radius=1 if scene=='bomb' else 2
  i=j-26;rem={(r,c) for r in range(7) for c in range(7) if i>=0 and abs(r-3)<=radius and abs(c-3)<=radius and math.hypot(r-3,c-3)*45<=i*1000/60}
  im=field('Бомба · 3×3' if radius==1 else 'TNT · 5×5','Объёмное пламя и волна', {(3,3):scene},rem)
  if 0<=i<len(poses[scene]):
   p=poses[scene][i];sprite(im,legacy['glow'],C,p['haloSize'],p['haloAlpha'],(255,156,50));sprite(im,legacy['smoke'],C,p['smokeSize'],p['smokeAlpha'],(152,128,110))
   sprite(im,vfx[p['frame']],C,p['flameSize'],p['flameAlpha'],rotation=.28+.36*i/len(poses[scene]))
   sprite(im,legacy['ring'],C,p['shockSize'],p['shockAlpha'],(255,209,122));sprite(im,legacy['glow'],C,p['coreSize'],p['coreAlpha'],(255,241,192))
  return im
 if scene=='spear':
  i=j-26;d=max(0,i)*5.4;rem={(3,c) for c in range(7) if i>=0 and abs(cell(3,c)[0]-C[0])<=d}
  im=field('Копьё','Направленный огненный шлейф',{(3,3):'spear-horizontal'},rem)
  if 0<=i<54:
   for sign in [-1,1]:
    x=C[0]+sign*d
    sprite(im,vfx[40+int((i/60*8)%1*12)],(x-sign*S*.75,C[1]),S*2.4,.90,rotation=math.pi if sign==1 else 0,height=S*1.0)
    sprite(im,bonus['spear-horizontal'],(x,C[1]),S*1.12,1,rotation=math.pi if sign==1 else 0)
  return im
 if scene=='sphere':
  i=j-26;rem={(r,c) for r in range(7) for c in range(7) if i>=0 and math.hypot(r-3,c-3)*43<=i*1000/60}
  im=field('Сфера + сфера','Радиальная волна по полю',{(3,3):'sphere',(3,4):'sphere'},rem)
  if 0<=i<len(poses['sphere']):
   p=poses['sphere'][i];sprite(im,legacy['glow'],C,p['glowSize'],p['glowAlpha'],(184,148,255));sprite(im,vfx[p['frame']],C,p['coreScale'],p['coreAlpha'],(255,241,225))
   ov=Image.new('RGBA',im.size);d=ImageDraw.Draw(ov)
   for r,w,color,a in [(p['radius'],S*.31,(156,115,240),p['waveAlpha']*.19),(p['radius'],S*.13,(169,244,250),p['waveAlpha']*.62),(p['radius'],S*.046,(255,246,237),p['waveAlpha'])]:
    if r>0.5:d.ellipse((C[0]-r,C[1]-r,C[0]+r,C[1]+r),outline=(*color,round(255*a)),width=max(1,round(w)))
   im.alpha_composite(ov)
  return im
 if scene=='scarab':
  i=j-12;f=poses['scarab'];rem={(4,1)} if i>=0 else set()
  if i>=len(f)-1:rem.add((3,5))
  im=field('Скарабей','Шлейф только на траектории атаки',{(4,1):'scarab-aqua'},rem)
  if 0<=i<len(f):
   p=f[i]
   for q in p['trail']:sprite(im,vfx[33],(q['x'],q['y']),S*q['size'],q['alpha'],(69,189,182))
   sprite(im,flightframes[p['index']],(p['x'],p['y']),S*2.1*p['scale'],1,rotation=p['heading'],height=S*2.1*p['scale']*112/144)
  if 0<=i-len(f)<len(poses['land']):impulse(im,poses['land'][i-len(f)],(504,398),(69,189,182))
  return im
 i=j-24;im=field('Появление и объединение','Короткие акценты формирования / комбо',{(3,2):'bomb',(3,4):'sphere'})
 if 0<=i<len(poses['formation']):impulse(im,poses['formation'][i],cell(3,2),(255,186,82))
 k=i-34
 if 0<=k<len(poses['merge']):impulse(im,poses['merge'][k],cell(3,4),(212,128,255),(69,189,182))
 return im
proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate','30','-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',out],stdin=subprocess.PIPE)
for name,n in [('bomb',83),('tnt',89),('spear',100),('sphere',90),('scarab',len(poses['scarab'])+42),('formation',100)]:
 for j in range(0,n,2):proc.stdin.write(render(name,j).convert('RGB').tobytes())
proc.stdin.close();assert proc.wait()==0
