"""Original rigid bonus models for Makar's Adventures. Blender Z-up, fixed camera."""
import bpy, math, sys, os, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import pi, sin, cos, sqrt
args=sys.argv[sys.argv.index('--')+1:];out=args[0];selected=set(args[1:]);os.makedirs(out,exist_ok=True)
def linear(c): return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
def mat(name,rgb,metal=0,rough=.35,em=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');c=tuple(linear(v) for v in rgb)+(1,);p.inputs['Base Color'].default_value=c;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if em:p.inputs['Emission Color'].default_value=c;p.inputs['Emission Strength'].default_value=em
 return m
def finish(o,name,ma,smooth=True):
 o.name=name;o.parent=root
 if ma:o.data.materials.append(ma)
 if smooth and o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
 return o
def sphere(name,loc,scale,ma):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=loc);o=bpy.context.object;o.scale=scale;return finish(o,name,ma)
def lathe(name,profile,ma,n=64):
 v=[(r*cos(2*pi*j/n),r*sin(2*pi*j/n),z) for z,r in profile for j in range(n)]
 f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(profile)-1) for j in range(n)]
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return finish(o,name,ma)
def torus(name,z,r,t,ma):
 bpy.ops.mesh.primitive_torus_add(location=(0,0,z),major_radius=r,minor_radius=t,major_segments=72,minor_segments=12);return finish(bpy.context.object,name,ma)
def tube(name,points,r,ma):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('POLY');s.points.add(len(points)-1)
 for p,v in zip(s.points,points):p.co=(*v,1)
 o=bpy.data.objects.new(name,c);scene.collection.objects.link(o);return finish(o,name,ma)
def cube(name,loc,scale,ma,bevel=.06):
 bpy.ops.mesh.primitive_cube_add(size=2,location=loc);o=bpy.context.object;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);b=o.modifiers.new('Rounded forged edges','BEVEL');b.width=bevel;b.segments=4;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return finish(o,name,ma,False)
def target(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def studio(center,scale):
 bpy.ops.object.camera_add(location=(0,-6,2.32));cam=bpy.context.object;target(cam,(0,0,center));cam.data.type='ORTHO';cam.data.ortho_scale=scale;scene.camera=cam
 for name,loc,power,size,color in [('Soft key',(-3.5,-4.5,5.2),560,5,(1,.9,.76)),('Cool fill',(4,-2,2.4),140,5,(.78,.88,1)),('Rim',(1.7,3,4),410,4,(1,.79,.46))]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=color;target(l,(0,0,0))
 scene.world=bpy.data.worlds.new('Studio ambient');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.38,.38,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64;scene.cycles.use_denoising=False;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_x=128;scene.render.resolution_y=128;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.render.threads_mode='FIXED';scene.render.threads=8
 return cam
# Editable bird with actual jointed 3D meshes, layered sculpted feathers,
# independently articulated head, a gold necklace and two distinct gems.
def empty(name,loc,parent):
 o=bpy.data.objects.new(name,None);scene.collection.objects.link(o);o.parent=parent;o.location=loc;return o
def localize(o,parent):
 o.parent=parent
 return o
def plume(name,start,end,width,depth,ma,parent,curve=.12,front=-1):
 # Elliptical cross sections with a tapered rounded solid surface.
 v=[];n=12;steps=18
 a,b=Vector(start),Vector(end);delta=b-a
 bend=Vector((0,front*curve,curve*.52))
 def path(t):return a+delta*t+bend*sin(pi*t)
 for j in range(steps+1):
  t=j/steps;p=path(t);tangent=(path(min(1,t+.001))-path(max(0,t-.001))).normalized()
  side=tangent.cross(Vector((0,1,0))).normalized()
  normal=side.cross(tangent).normalized()
  w=width*(.025+.975*sin(pi*t)**.68);d=depth*(.025+.975*sin(pi*t)**.73)
  for k in range(n):
   angle=2*pi*k/n;v.append(tuple(p+side*(w*cos(angle))+normal*(d*sin(angle))))
 f=[(j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k) for j in range(steps) for k in range(n)]
 f.extend([tuple(range(n-1,-1,-1)),tuple(steps*n+k for k in range(n))])
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
 o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);finish(o,name,ma);o.parent=parent;return o
def orb(name,loc,scale,ma,parent):
 o=sphere(name,loc,scale,ma);o.parent=parent;return o
def chain(name,pts,r,ma,parent):
 o=tube(name,pts,r,ma);o.parent=parent;return o
def make_hunter():
 global gold,light,deep,root
 gold=mat('Warm sculpted gold feathers',(.92,.53,.105),.20,.34)
 light=mat('Honey luminous feather tips',(1,.77,.26),.17,.32)
 deep=mat('Amber feather roots',(.68,.26,.065),.16,.37)
 tan=mat('Cream chest and eyebrows',(1,.86,.48),.06,.38)
 orange=mat('Sunset tail tips',(.98,.40,.12),.12,.38)
 iris=mat('Amber iris',(.76,.35,.05),.04,.35)
 dark=mat('Deep eye and beak groove',(.115,.055,.032),.04,.30)
 white=mat('Warm eye white',(1,.94,.76),.0,.28)
 gem=mat('Coral pendant',(.99,.53,.37),.12,.26)
 # tail fans backward, three distinctive long forked flight-feathers.
 tail=empty('Independent tail', (0,.18,-.21),root)
 for j in range(-2,3):
  plume('Solid tail plume '+str(j),(j*.045,.05,-.04),(j*.23,.30,-1.17+abs(j)*.12),.13,.075,orange if abs(j)==2 else gold,tail,.15,1)
 orb('Tapered golden torso',(0,0,-.02),(.34,.30,.54),gold,root)
 orb('Cream breast',(0,-.21,.06),(.268,.145,.40),tan,root)
 for j in range(5):
  for side in (-1,1):
   plume('Breast curved feather', (side*.025,-.325,.24-j*.10),(side*.17,-.29,.10-j*.115),.071,.031,light if j%2==0 else tan,root,.025)
 # neck and head rotate together about an anatomical neck pivot.
 head=empty('Hunter head and independent gaze',(0,-.105,.45),root)
 orb('Neck',(0,0,-.035),(.21,.205,.24),gold,head)
 orb('Head',(0,-.035,.18),(.247,.238,.225),light,head)
 # sculpted eagle-shaped hooked beak centred in the head, readable at side angles.
 plume('Upper hooked beak',(0,-.18,.17),(0,-.52,-.015),.128,.112,gold,head,.08)
 plume('Lower beak',(0,-.19,.055),(0,-.39,-.025),.086,.049,deep,head,.035)
 for side in (-1,1):
  orb('Eye socket',(side*.192,-.183,.214),(.083,.055,.078),deep,head)
  orb('Eye white',(side*.203,-.216,.215),(.061,.039,.045),white,head)
  orb('Amber iris',(side*.210,-.241,.208),(.043,.025,.037),iris,head)
  orb('Pupil',(side*.211,-.259,.208),(.023,.014,.027),dark,head)
  orb('Eye catchlight',(side*.214,-.269,.225),(.009,.008,.009),white,head)
  plume('Confident brow',(side*.080,-.218,.245),(side*.245,-.146,.286),.050,.041,gold,head,.025)
 for j in range(3):
  plume('Swept crown crest',((j-1)*.105,.03,.32),((j-1)*.15,.33,.64-abs(j-1)*.07),.088,.045,light if j==1 else gold,head,.10,1)
 # thick rounded rim and genuine stone; cord slopes naturally across chest.
 chain('Necklace cord',[(-.22,-.17,.27),(-.17,-.32,.19),(-.095,-.365,.09),(0,-.382,.035),(.095,-.365,.09),(.17,-.32,.19),(.22,-.17,.27)],.021,deep,root)
 pendant=empty('Pendant pivot',(0,-.395,.025),root)
 orb('Rim of pendant',(0,0,0),(.145,.047,.145),deep,pendant)
 orb('Raised polished rim',(0,-.025,0),(.127,.042,.128),light,pendant)
 orb('Colored round stone',(0,-.058,0),(.115,.055,.115),gem,pendant)
 wings=[]
 for sign in (-1,1):
  shoulder=empty('Wing shoulder '+str(sign),(sign*.24,.03,.22),root)
  orb('Rounded shoulder',(sign*.22,.02,.04),(.32,.14,.17),gold,shoulder)
  # upper wing coverts and solid primary fan with physically hinged outer span.
  for j in range(5):
   plume('Layered shoulder covert '+str(j),(sign*(.04+j*.11),-.02,.075),(sign*(.34+j*.14),.015,-.22-j*.025),.12,.063,light if j%2 else gold,shoulder,.045)
  elbow=empty('Outer wing joint '+str(sign),(sign*.49,.06,.01),shoulder)
  for j in range(10):
   plume('Long feather '+str(j),(sign*(.015+j*.043),.01,.10-j*.027),(sign*(1.14-j*.064),.10+j*.032,.23-j*.102),.135+.012*(j%2),.067,light if j%3==0 else gold,elbow,.09)
   if j<8:
    plume('Overlapping secondary covert '+str(j),(sign*(.02+j*.055),-.06,.10-j*.025),(sign*(.62-j*.026),-.035,-.05-j*.066),.09,.042,light,elbow,.045)
  wings.append((sign,shoulder,elbow))
  # small folded feet, present during lift as talons.
  orb('Talon thigh',(sign*.125,-.065,-.46),(.09,.09,.16),deep,root)
  for j in range(3):
   plume('Small curved talon',(sign*.125+(j-1)*.04,-.08,-.57),(sign*.125+(j-1)*.05,-.22,-.68),.032,.031,gold,root,.035)
 return head,tail,wings,gem,pendant
def smooth01(t):t=max(0,min(1,t));return t*t*(3-2*t)
def mix(a,b,t):return a+(b-a)*smooth01(t)
def sample(keys,t):
 for (a,p),(b,q) in zip(keys,keys[1:]):
  if t<=b:return mix(p,q,(t-a)/(b-a))
 return keys[-1][1]
# 80 independent renders. All phases share exact joint endpoints.
# Wing angle down is positive, up negative, with no rapid idle flapping.
def pose(i,head,tail,wings,pendant):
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
 return fold
if 'preview' in selected or not selected or 'flight' in selected:
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;root=empty('Pose-controlled phoenix rig',(0,0,0),None)
 head,tail,wings,gem,pendant=make_hunter();cam=studio(-.14,4.12)
 # Slightly lower camera reveals broad wings and profile; all frame extents constant.
 cam.location=(0,-7,1.35);target(cam,(0,0,-.14))
 scene.render.resolution_x=scene.render.resolution_y=176;scene.cycles.samples=64;scene.cycles.use_denoising=False
 os.makedirs(out,exist_ok=True)
 poses=[0,6,13,19,27,36,43,49,56,67,74,79] if 'preview' in selected else list(range(80))
 for color,rgb in [('coral',(.99,.53,.37)),('aqua',(.025,.66,.61))]:
  values=tuple(linear(v) for v in rgb)+(1,);gem.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=values
  directory=os.path.join(out,color);os.makedirs(directory,exist_ok=True)
  if color=='coral':
   pose(19,head,tail,wings,pendant);bpy.context.view_layer.update();bpy.ops.file.pack_all()
   bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'phoenix-hunter.blend'),compress=True)
  for i in poses:
   pose(i,head,tail,wings,pendant);bpy.context.view_layer.update()
   scene.render.filepath=os.path.join(directory,f'{i:03}.png');bpy.ops.render.render(write_still=True);print('DONE',color,i,flush=True)
