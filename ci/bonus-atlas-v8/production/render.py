import bpy, math, sys, os, json
from mathutils import Vector, Matrix
mode,job,out=sys.argv[sys.argv.index('--')+1:sys.argv.index('--')+4]
out=os.path.abspath(out);os.makedirs(out,exist_ok=True);s=bpy.context.scene;cam=s.camera
s.render.resolution_x=s.render.resolution_y=176;s.render.resolution_percentage=100;s.cycles.samples=6;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.22;s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
sc=mode.startswith('scarab')
if sc:
 X=Vector((1,0,0));D=Vector((0,-math.cos(math.radians(70)),math.sin(math.radians(70))));U=Vector((0,math.sin(math.radians(70)),math.cos(math.radians(70))));center=U*.1+D*.2
 models={}
 for a in [o for o in s.objects if o.type=='ARMATURE']:
  v='scarab-coral' if 'Coral' in a.name else 'scarab-aqua';models[v]=(a,[o for o in s.objects if o.type=='MESH' and o.parent==a and not o.hide_render])
 active,parts=models[mode]
 def track(name):
  for a,pp in models.values():
   for tr in a.animation_data.nla_tracks:tr.mute=tr.name!=name
   for o in pp:
    if o.data.shape_keys and o.data.shape_keys.animation_data:
     for tr in o.data.shape_keys.animation_data.nla_tracks:tr.mute=tr.name!=name
  return next(t for t in active.animation_data.nla_tracks if t.name==name).strips[0]
 def set_pose(name,t,angle,ortho,pitch=70):
  strip=track(name);frame=strip.frame_start+(strip.frame_end-strip.frame_start)*max(0,min(1,t));s.frame_set(int(frame),subframe=frame-int(frame))
  for name,(arm,pp) in models.items():
   arm.location=(0,0,0)
   for o in pp:o.hide_render=name!=mode
  # Native camera orbit follows the existing flight's visual stages.
  p=math.radians(pitch);D=Vector((0,-math.cos(p),math.sin(p)));U=Vector((0,math.sin(p),math.cos(p)))
  a=math.radians(angle);direction=D*math.cos(a)+X*math.sin(a);right=X*math.cos(a)-D*math.sin(a)
  # Keep the model in a consistent camera-space frame across the orbit.
  center=U*.1+D*.2
  cam.location=center+direction*5;cam.rotation_euler=Matrix((right,U,direction)).transposed().to_euler();cam.data.ortho_scale=ortho
else:
 assembly=next(o for o in s.objects if o.type=='EMPTY' and 'assembly' in o.name.lower());original=assembly.rotation_euler.copy();scale=assembly.scale.copy()
def render(n):
 s.render.filepath=os.path.join(out,f'{n:03d}.png');bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
if job=='orbit':
 # 48 real native views, including prior even samples; render only missing angles.
 for i in range(1,48,2):
  if sc:set_pose('Scarab_Deploy',0,i*7.5,1.49)
  else:
   assembly.rotation_euler=original;assembly.scale=scale;assembly.rotation_euler.rotate_axis('X' if mode=='spear-horizontal' else 'Z',math.radians(i*7.5))
  render(i)
elif job=='flight':
 # 125 native keyframed poses. Native pose clips drive actual wings/legs;
 # existing runtime trajectory and attack/impact time stay unchanged.
 s.render.resolution_x=216;s.render.resolution_y=168;s.cycles.samples=4;s.cycles.adaptive_threshold=.26
 def sm(t):t=max(0,min(1,t));return t*t*(3-2*t)
 def interp(x,y,t):return x+(y-x)*sm(t)
 for i in range(125):
  if i<=22:
   t=i/22;name='Scarab_Deploy';yaw=interp(0,85,t);pitch=interp(70,12,t);w=interp(2.55,2.35,t)
  elif i<=102:
   name='Scarab_FlyLoop';t=((i-22)%10)/10;w=2.35;pitch=12
   if i<=36:yaw=interp(85,180,(i-22)/14)
   elif i<=44:yaw=180
   elif i<=64:yaw=interp(180,360,(i-44)/20)
   elif i<=79:yaw=interp(360,330,(i-64)/15)
   elif i<=94:yaw=interp(330,390,(i-79)/15)
   else:yaw=interp(390,360,(i-94)/8)
  elif i<=113:name='Scarab_FlyLoop';t=(i-103)/10;yaw=360;pitch=12;w=2.35
  else:name='Scarab_Strike';t=(i-114)/10;yaw=interp(360,360,t);pitch=interp(12,70,t);w=interp(2.35,2.55,t)
  set_pose(name,t,yaw,w,pitch);render(i)
else:raise ValueError(job)
