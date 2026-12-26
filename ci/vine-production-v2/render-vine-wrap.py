"""Makar's original approved vine-wrap reference, adapted to a chip-independent overlay.
Reference: Покадровое расплетание лиан вокруг валуна.png (generated 2026-12-21).
Three rounded thick coils, heart-shaped leaves; visible arc shortens and its leaves
travel along the same arc during retraction. No rock or chip is baked into the sprites.
"""
import bpy,sys,os,math,random,argparse
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--anim',action='store_true')
args=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=os.path.abspath(args.out);os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if not c.objects:bpy.data.collections.remove(c)
scene=bpy.context.scene
def material(name,col,rough=.41,spec=.30):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Specular IOR Level'].default_value=spec
 return m
# Physically shaded, lime-olive green as in our approved reference. Soft broad light, no hard specular.
stem=material('Living smooth lime vine',(.205,.39,.023),.40,.30)
stem_light=material('Young rounded lime stem',(.235,.43,.031),.41,.28)
leaf_m=[material('Soft chartreuse heart leaf',(.205,.43,.028),.43,.27),material('Golden-lime heart leaf',(.26,.46,.031),.42,.27),material('Fresh leafy green',(.16,.36,.022),.43,.27)]
rib=material('Pale green leaf crease',(.27,.48,.038),.49,.23)
def col(n):
 c=bpy.data.collections.new(n);scene.collection.children.link(c);return c
def smooth_mesh(c,name,vs,fs,m):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(name,me);c.objects.link(o);me.materials.append(m)
 for q in me.polygons:q.use_smooth=True
 return o
def catmull(pts,t):
 # Clamped Catmull–Rom interpolation with continuous direction along the authored arc.
 n=len(pts);t=max(0,min(1,t))*(n-1);i=min(n-2,int(t));u=t-i
 a=Vector(pts[max(0,i-1)]);b=Vector(pts[i]);c=Vector(pts[i+1]);d=Vector(pts[min(n-1,i+2)])
 return .5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u)
def arc(pts, samples=240):
 a=[catmull(pts,i/samples) for i in range(samples+1)];ls=[0.]
 for i in range(1,len(a)):ls.append(ls[-1]+(a[i]-a[i-1]).length)
 total=ls[-1];return a,[x/total for x in ls],total
def at(A,u):
 ps,ls,total=A
 u=max(0,min(1,u))
 import bisect
 i=max(0,min(len(ps)-2,bisect.bisect_right(ls,u)-1))
 f=(u-ls[i])/max(.0001,ls[i+1]-ls[i]);return ps[i].lerp(ps[i+1],f)
def dirat(A,u):
 return (at(A,min(1,u+.014))-at(A,max(0,u-.014))).normalized()
# The actual visible wraps follow the reference: lower arc rises to the right; the next arc
# drops gracefully in the middle and rises at the far right; the third arc lies higher.
# Anchor is tucked at the side; the visible free end is pulled towards the anchor.
# Z only shapes the vine's lighting; no obstacle volume or baked chip.
coils=[
 {'name':'Lower sweeping coil','pts':[(.79,-.26,.12),(.71,-.31,.18),(.48,-.40,.255),(.17,-.51,.285),(-.20,-.60,.27),(-.55,-.66,.18),(-.76,-.57,.12),(-.82,-.48,.10)],'r':.096,'m':0,'leaves':[(.14,-1.18,.46,.36,1)]},
 {'name':'Middle embracing coil','pts':[(-.77,.36,.10),(-.69,.20,.17),(-.46,.08,.245),(-.12,-.005,.29),(.23,-.03,.28),(.52,.04,.22),(.70,.22,.15),(.79,.40,.10)],'r':.096,'m':0,'leaves':[(.22,-1.22,.48,.38,0)]},
 {'name':'Upper curled coil','pts':[(.66,.47,.10),(.63,.65,.14),(.46,.74,.19),(.16,.68,.25),(-.09,.52,.27),(-.32,.32,.25),(-.41,.24,.23)],'r':.088,'m':1,'leaves':[(.09,-1.50,.43,.34,0),(.75,2.68,.45,.36,1)]}
]
# The approved frame sequence retracts the lower loop to the left (not the right).
coils[0]['pts']=list(reversed(coils[0]['pts']))
coils[0]['leaves']=[(.86,-1.18,.46,.36,1)]
for v in coils:v['arc']=arc(v['pts'])
def leaf(c,name,base,angle,L,W,matid,scale=1,bend=.0):
 if scale<.025:return
 L*=scale;W*=scale;D=.135*scale;forward=Vector((math.cos(angle),math.sin(angle),0));side=Vector((-math.sin(angle),math.cos(angle),0));base=Vector(base);base.z+=.025
 vs=[];fs=[];nr=18;nc=14
 # Plump rounded heart blade with the two soft lobes around its base, tapering to a curved tip.
 # t=0 is near the insertion point; outer lobes curl slightly back toward the vine.
 for surface in (1,-1):
  for i in range(nr+1):
   t=i/nr
   w=(W*.5)*(math.sin(math.pi*t)**.62)*(1.43-.68*t)
   for j in range(nc+1):
    u=-1+2*j/nc
    notch=-.25*L*(abs(u)**1.25)*math.exp(-((t-.20)/.22)**2)
    y=L*t+notch
    x=w*u
    # Closed rounded upper and lower surfaces. Ridge separates two supple leaf lobes.
    swell=(max(0,math.sin(math.pi*t))**.75)*(max(0,1-u*u)**.67)
    crease=.021*scale*math.exp(-((u)/.20)**2)*math.sin(math.pi*t)
    relief=surface*D*(.60*swell)+(.038*scale*t*t)+bend*t*(1-.35*t)
    if surface>0:relief-=crease;relief+=.019*scale*math.exp(-((abs(u)-.45)/.26)**2)*math.sin(math.pi*t)
    pos=base+forward*y+side*x;pos.z+=relief
    vs.append(tuple(pos))
 count=(nr+1)*(nc+1)
 for layer in (0,1):
  z=layer*count
  for i in range(nr):
   for j in range(nc):
    a=z+i*(nc+1)+j;f=(a,a+nc+1,a+nc+2,a+1)
    fs.append(f if layer==0 else tuple(reversed(f)))
 for i in range(nr):
  for j in (0,nc):
   a=i*(nc+1)+j;b=(i+1)*(nc+1)+j;fs.append((a,b,b+count,a+count))
 for j in range(nc):
  for i in (0,nr):
   a=i*(nc+1)+j;b=a+1;fs.append((a,b,b+count,a+count))
 o=smooth_mesh(c,name,vs,fs,leaf_m[matid%3]);mod=o.modifiers.new('Silky rounded leaf','SUBSURF');mod.levels=1;mod.render_levels=1
 # Soft shallow center crease, no contrasting vein line: the reference is a smooth heart.
 return o
def tube(c,name,points,r,material,taper=1):
 # Tube swept around each cross-section with smoothly rounded caps.
 N=len(points);sides=18;vs=[];fs=[]
 for i,p in enumerate(points):
  prev=points[max(0,i-1)];nxt=points[min(N-1,i+1)];t=(nxt-prev).normalized()
  # normal in image plane, second vector with a substantial +Z component
  side=Vector((-t.y,t.x,0))
  if side.length<.001:side=Vector((1,0,0))
  side.normalize();up=t.cross(side).normalized()
  distance=min(i/(N-1),(N-1-i)/(N-1))
  cap=math.sqrt(max(.0005,1-(1-min(1,distance/.065))**2)) if distance<.065 else 1
  radius=r*cap*(.96+.04*math.sin(i/(N-1)*math.pi))*taper
  for k in range(sides):
   angle=k*math.tau/sides;pos=p+radius*(math.cos(angle)*side+math.sin(angle)*up);vs.append(tuple(pos))
 for i in range(N-1):
  for k in range(sides):j=(k+1)%sides;a=i*sides;b=(i+1)*sides;fs.append((a+k,b+k,b+j,a+j))
 fs.append(tuple(reversed(range(sides))));fs.append(tuple((N-1)*sides+k for k in range(sides)))
 return smooth_mesh(c,name,vs,fs,material)
def ease(t):return t*t*(3-2*t)
def build_coil(c,index,progress=0):
 v=coils[index];A=v['arc'];progress=max(0,min(1,progress))
 if progress>=.999:return
 # Time-to-arc-length retraction. The anchored end stays put; the free end slides back
 # across the live chip along precisely the curve that it occupied at rest.
 pull=ease(progress);remain=1-pull
 if remain<.012:return
 N=max(9,round(110*remain));pts=[]
 for i in range(N):
  q=i/(N-1);u=q*remain;P=at(A,u)
  # The releasing tip initially peels up and away, then rounds back as it slides.
  # In front view the deformation remains local and no separate object rises above the cell.
  tangent=dirat(A,u);perp=Vector((-tangent.y,tangent.x,0));sgn=1 if index!=1 else -1
  flex=math.sin(math.pi*progress)*(.10 if index!=2 else .13)*(q**4)
  P+=perp*(flex*sgn);P.z+=.055*math.sin(math.pi*progress)*q**3
  pts.append(P)
 tube(c,v['name'],pts,v['r'],stem if v['m']==0 else stem_light,min(1,remain*5+.2))
 # Leaves travel with material points. They do not fade separately or blink into a new overlay.
 for j,(u,angle,L,W,mi) in enumerate(v['leaves']):
  t=u*remain
  # Leaves remain attached as the coil slides, only shrinking on the final short
  # retreat at the cell edge. This follows the old storyboard's moving leaf.
  scale=min(1,max(0,remain/.17))
  if scale<.025:continue
  base=at(A,max(0,t));base.z+=v['r']*.62
  orig=dirat(A,u);now=dirat(A,max(0,t));d=math.atan2(now.y,now.x)-math.atan2(orig.y,orig.x)
  # Leaf rotates with the moving vine and gently follows its frictional sweep.
  a=angle+d+.21*math.sin(math.pi*progress)*(1 if j%2 else -1)
  base.z+=.020*math.sin(math.pi*progress)
  leaf(c,f'{v["name"]} heart leaf {j}',base,a,L,W,mi,scale,.025*math.sin(math.pi*progress))
def make_stage(hp,progress=0):
 c=col(f'{hp} HP, release {progress:.3f}')
 for i in range(hp):build_coil(c,i,progress if i==hp-1 else 0)
 return c
bpy.ops.object.camera_add(location=(0,0,5));cam=bpy.context.object;cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=2.10;scene.camera=cam;cam.name='Front cell camera'
def area(name,loc,energy,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
area('Soft upper-left daylight',(-3,4,5),420,4.4,(1,.98,.88))
area('Sky fill',(2.5,-1.6,4),110,4.6,(.86,.94,1))
area('Subtle warm graded highlight',(2.4,2.4,3.4),65,4,(.97,1,.87))
scene.world.color=(.13,.13,.13);scene.render.engine='CYCLES';scene.cycles.samples=96;scene.cycles.use_denoising=False;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.render.resolution_percentage=100
stages={hp:make_stage(hp) for hp in (1,2,3)}
def show(c):
 for d in list(scene.collection.children):
  if ' HP, release ' in d.name:d.hide_render=d!=c;d.hide_viewport=d!=c
 # cameras and lights are in the scene root collection, not the stage collection.
 # Camera created via bpy operator is in root or existing collection; keep its collection live.
show(stages[3])
for hp,c in stages.items():
 show(c);scene.render.resolution_x=scene.render.resolution_y=512
 scene.render.filepath=os.path.join(out,f'vine-{hp}.png');bpy.ops.render.render(write_still=True)
show(stages[3]);scene.render.resolution_x=scene.render.resolution_y=512
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Makar_Vine_Wrap_V21.blend'))
if args.anim:
 scene.cycles.samples=48;scene.render.resolution_x=scene.render.resolution_y=256
 for hp in (3,2,1):
  for f in range(13):
   c=make_stage(hp,f/12);show(c);scene.render.filepath=os.path.join(out,f'unwrap-{hp}-{f:02}.png');bpy.ops.render.render(write_still=True)
   for ob in list(c.objects):bpy.data.objects.remove(ob,do_unlink=True)
   bpy.data.collections.remove(c)
