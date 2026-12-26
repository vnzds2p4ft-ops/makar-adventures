# Render directly from the V24 .blend. No mesh regeneration or imported Python.
import bpy,math,sys,os,time,json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
args=sys.argv[sys.argv.index('--')+1:]
color,dest=args[:2]
indices=[int(i) for i in args[2].split(',')] if len(args)>2 else list(range(80))
os.makedirs(dest,exist_ok=True)
s=bpy.context.scene
root=bpy.data.objects['Pose-controlled phoenix rig'];head=bpy.data.objects['Hunter head and independent gaze'];tail=bpy.data.objects['Independent tail'];pendant=bpy.data.objects['Pendant pivot']
wings=[(sign,bpy.data.objects['Wing shoulder '+str(sign)],bpy.data.objects['Outer wing joint '+str(sign)]) for sign in (-1,1)]
def smooth01(t):
 t=max(0,min(1,t));return t*t*(3-2*t)
def mix(a,b,t):return a+(b-a)*smooth01(t)
def sample(keys,t):
 for (a,p),(b,q) in zip(keys,keys[1:]):
  if t<=b:return mix(p,q,(t-a)/(b-a))
 return keys[-1][1]
def pose(i):
 # The three original V24 animation sections: opening, searching, attacking.
 if i<20:
  t=i/19;fold=1-smooth01(t/.46)
  wing=sample([(0,67),(.28,-54),(.65,37),(1,-4)],t)
  yaw=0;headYaw=0;lean=mix(-.08,0,t)
 elif i<44:
  t=(i-20)/23;fold=0;wing=-4
  yaw=0;headYaw=sample([(0,0),(.32,-57),(.72,57),(1,35)],t);lean=0
 else:
  t=(i-44)/35;fold=smooth01((t-.84)/.16)*.58
  wing=sample([(0,-4),(.14,-53),(.34,43),(.47,-5),(.64,-48),(.82,36),(1,16)],t)
  yaw=sample([(0,0),(.22,27),(1,40)],t)
  headYaw=sample([(0,35),(.24,10),(1,0)],t);lean=sample([(0,0),(.36,.16),(1,.28)],t)
 root.rotation_euler=(lean,0,math.radians(yaw))
 head.rotation_euler=(.06*fold,0,math.radians(headYaw))
 tail.rotation_euler.x=-.10-.23*fold+.17*lean
 pendant.rotation_euler.x=lean*.30
 for sign,shoulder,elbow in wings:
  shoulder.rotation_euler=(0,math.radians(sign*wing),math.radians(sign*fold*58))
  elbow.rotation_euler=(0,math.radians(sign*(wing*.20+fold*42)),math.radians(sign*fold*34))
 bpy.context.view_layer.update()
# Determine the fixed camera framing across all poses; only widen if required.
# Use actual transformed bounding boxes of each mesh, avoiding any dynamic cropping.
s.camera.data.ortho_scale=6.4
objects=[x for x in s.objects if x.type=='MESH']
minx,miny,maxx,maxy=1,1,0,0
for i in range(80):
 pose(i)
 for o in objects:
  for corner in o.bound_box:
   p=world_to_camera_view(s,s.camera,o.matrix_world@Vector(corner))
   minx=min(minx,p.x);maxx=max(maxx,p.x);miny=min(miny,p.y);maxy=max(maxy,p.y)
factor=max(1, max(.5-minx,maxx-.5,.5-miny,maxy-.5)/.465)
s.camera.data.ortho_scale*=factor
print('CAMERA',minx,miny,maxx,maxy,float(s.camera.data.ortho_scale),flush=True)
s.render.resolution_x=s.render.resolution_y=192
s.render.resolution_percentage=100
s.render.threads_mode='FIXED';s.render.threads=int(os.environ.get('PH_THREADS','4'))
s.cycles.samples=int(os.environ.get('PH_SAMPLES','12'));s.cycles.adaptive_min_samples=4;s.cycles.adaptive_threshold=.09;s.cycles.use_adaptive_sampling=True;s.cycles.use_denoising=False
s.render.use_persistent_data=True
s.render.film_transparent=True;s.render.image_settings.color_mode='RGBA';s.render.image_settings.file_format='PNG'
for i in indices:
 path=os.path.join(dest,f'{i:03}.png')
 if os.path.exists(path):continue
 pose(i);s.render.filepath=path
 before=time.time();bpy.ops.render.render(write_still=True);print('FRAME',color,i,round(time.time()-before,2),flush=True)
