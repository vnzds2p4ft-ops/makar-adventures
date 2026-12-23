"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.18."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2518)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=192;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('Warm studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.14,.18,.22,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.42
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-5,6.7));cam=bpy.context.object;look(cam,(0,0,.30));cam.data.type='ORTHO';cam.data.ortho_scale=3.75;s.camera=cam
for pos,power,size,col in [((-3,-4,6),410,4,(1,.86,.68)),((4,0,4),250,3,(.64,.86,1)),((0,4,6),325,3,(1,.96,.83))]:
 bpy.ops.object.light_add(type='AREA',location=pos);l=bpy.context.object;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=col;look(l,(0,0,0))
def mat(name,c,rough=.48,metal=0,em=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 if em:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=em
 return m
models={}
def collection(name):
 c=bpy.data.collections.new(name);s.collection.children.link(c);models[name]=c;return c
def add(c,o,m):
 for cc in list(o.users_collection):cc.objects.unlink(o)
 c.objects.link(o);o.data.materials.append(m);return o
def box(c,n,loc,dim,m,bev=.04,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=dim;o.rotation_euler.z=rot
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bev:
  b=o.modifiers.new('Carved rounded edges','BEVEL');b.width=bev;b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return add(c,o,m)
def ball(c,n,loc,dim,m,ico=False):
 if ico:bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=loc)
 else:bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=1,location=loc)
 o=bpy.context.object;o.name=n;o.scale=dim
 for f in o.data.polygons:f.use_smooth=not ico
 return add(c,o,m)
def rod(c,n,a,b,width,m):
 a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=width,depth=d.length,location=(a+b)/2);o=bpy.context.object;o.name=n;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return add(c,o,m)
def ring(c,n,loc,major,minor,m):
 bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=10,location=loc,major_radius=major,minor_radius=minor);o=bpy.context.object;o.name=n;return add(c,o,m)
def line(c,n,points,width,m):
 d=bpy.data.curves.new(n,'CURVE');d.dimensions='3D';d.bevel_depth=width;d.bevel_resolution=3;spline=d.splines.new('POLY');spline.points.add(len(points)-1)
 for a,xyz in zip(spline.points,points):a.co=(*xyz,1)
 ob=bpy.data.objects.new(n,d);c.objects.link(ob);ob.data.materials.append(m);return ob
basalt=mat('Volcanic dark basalt',(.13,.145,.15),.74)
cooled=mat('Cooled stone crust',(.28,.25,.23),.71)
lava=mat('Deep glowing molten magma',(.93,.13,.022),.40,0,.52)
hot=mat('Hot golden lava fissure',(1,.44,.045),.37,0,.85)
dull=mat('Cooling copper fissure',(.51,.16,.055),.58,0,.07)
ash=mat('Dark ash',(.21,.18,.16),.78)
bronze=mat('Weathered bronze',(.43,.24,.084),.47,.40)
gold=mat('Warm carved gold',(.95,.58,.13),.38,.31)
dark=mat('Cut-in recess',(.037,.071,.065),.64)
jade=mat('Deep teal jade base',(.05,.28,.24),.51)
crystal=mat('Regenerating emerald crystal',(.075,.64,.38),.28,.08)
crystalLit=mat('Restorative seafoam crystal',(.32,.95,.58),.26,.05,.45)
sand=mat('Warm granular golden sand',(.78,.54,.25),.72)
sand2=mat('Golden sand highlight',(.96,.74,.38),.66)
clay=mat('Warm terracotta amphora',(.53,.20,.075),.59)
clay2=mat('Terracotta rim',(.76,.32,.12),.50)
ivory=mat('Sandstone decorated band',(.84,.58,.29),.54)
# Raised cooling crust on the cell perimeter; leave normal carrier clearly visible.
for hp in range(4):
 c=collection('magma-'+str(hp))
 for sx in [-1,1]:
  for sy in [-1,1]:
   x,y=sx*.72,sy*.72
   if hp:
    ball(c,'Rounded lava corner pool',(x,y,.075),(.32,.29,.085),lava if hp==3 else dull if hp==2 else cooled)
   for j in range(3):
    xx=x+sx*(j-1)*.105;yy=y-sy*(j-1)*.10
    ball(c,'Cooling fractured rock',(xx,yy,.15),(.13+.015*j,.13,.08+.025*j),basalt if hp>=2 else cooled if hp else ash,True)
   if hp>=2:
    line(c,'Molten fissure',[(x-sx*.22,y,.17),(x-sx*.075,y-sy*.10,.20),(x+sx*.05,y+.01*sy,.20),(x+sx*.18,y-sy*.17,.17)],.032 if hp==3 else .021,hot if hp==3 else dull)
 for side in [-1,1]:
  for horizontal in [False,True]:
   pts=[(.86*side,-.43,.09),(.79*side,-.18,.095),(.87*side,.06,.095),(.80*side,.43,.09)]
   if horizontal:pts=[(y,x,z) for x,y,z in pts]
   line(c,'Magma perimeter fissure',pts,.050 if hp==3 else .032 if hp==2 else .022,hot if hp==3 else dull if hp==2 else ash)
# Three visible crystal shards; two countdown sockets light before one shard reforms.
for hp,wait in [(0,0),(1,0),(1,1),(2,0),(2,1),(3,0)]:
 c=collection(f'regeneratingCrystal-{hp}-{wait}')
 ball(c,'Ancient repair pedestal',(0,0,.16),(.88,.84,.16),jade)
 ring(c,'Bronze restorative ring',(0,0,.32),.70,.075,bronze)
 if hp:
  ball(c,'Central faceted green crystal',(0,.06,.89),(.36,.32,.66),crystal,True)
  line(c,'Engraved healing vein',[(.08,-.26,1.37),(-.13,-.31,1.09),(.08,-.31,.96),(-.08,-.25,.68)],.034,crystalLit)
  if hp>=2:ball(c,'Restorable left crystal shard',(-.46,.10,.58),(.24,.21,.34),crystalLit,True)
  else:ball(c,'Broken left shard stump',(-.46,.10,.35),(.18,.17,.10),dark,True)
  if hp>=3:ball(c,'Restorable right crystal shard',(.43,.15,.66),(.27,.24,.40),crystalLit,True)
  else:ball(c,'Broken right shard stump',(.43,.15,.35),(.18,.17,.10),dark,True)
 else:
  for x,y in [(-.46,.1),(.43,.15),(0,-.10)]:ball(c,'Final crystal fragment',(x,y,.39),(.19,.18,.13),crystalLit,True)
 # The empty paired recesses are distinguishable from the bright full first step.
 for i,x in enumerate([-.28,.28]):
  ball(c,'Countdown recess',(x,-.65,.38),(.18,.12,.11),dark)
  ball(c,'Countdown lamp',(x,-.70,.46),(.12,.085,.08),crystalLit if hp in [1,2] and i<wait else bronze,True)
 for side in [-1,1]:
  line(c,'Repair ring incised arrow',[(side*.37,-.52,.36),(side*.53,-.42,.37),(side*.45,-.34,.37)],.027,gold)
# Rounded terracotta vessel with open sand-filled mouth and visibly removable shell bands.
def amphora_body(c,hp):
 ball(c,'Round terracotta vessel',(0,0,.61),(.64,.54,.63),clay)
 ball(c,'Shallow pedestal foot',(0,0,.15),(.47,.42,.13),clay2)
 box(c,'Short narrow amphora neck',(0,0,1.08),(.55,.48,.23),clay,.105)
 ring(c,'Open amphora lip',(0,0,1.25),.29,.073,clay2)
 ball(c,'Visible mound of dry sand',(0,0,1.24),(.24,.24,.075),sand2)
 for sx in [-1,1]:
  pts=[(sx*.30,.01,1.08),(sx*.59,.015,1.13),(sx*.74,.02,.92),(sx*.64,.02,.60),(sx*.51,.015,.57)]
  line(c,'Curved amphora handle',pts,.075,clay2)
 for i,z in enumerate([.46,.81]):
  if i>=hp:continue
  ring(c,'Distinct carved shell band',(0,0,z),.59 if i==0 else .55,.075,ivory)
  for j in range(8):
   a=j*math.tau/8
   ball(c,'Rounded embossed band button',((.63 if i==0 else .59)*math.cos(a),(.55 if i==0 else .51)*math.sin(a),z),(.073,.064,.057),bronze)
 if hp==1:
  line(c,'Open crack in pottery',[(.17,-.53,.98),(-.06,-.55,.76),(.10,-.56,.66),(-.13,-.53,.42)],.031,dark)
for hp in range(3):
 c=collection('sandAmphora-'+str(hp))
 if hp:amphora_body(c,hp)
 else:
  ball(c,'Exposed golden sand spill',(0,0,.13),(.73,.66,.16),sand2)
  for i,(x,y) in enumerate([(-.55,-.29),(.47,-.35),(.35,.41),(-.30,.47)]):
   o=ball(c,'Visible shattered terracotta shard',(x,y,.27),(.29,.20,.18),clay2,True);o.rotation_euler.z=i*.66
for hp in [0,1]:
 c=collection('sandAmphoraFill-'+str(hp))
 for sx in [-1,1]:
  for sy in [-1,1]:
   x,y=sx*.72,sy*.72
   ball(c,'Sand pile across chip edge',(x,y,.075),(.31,.32,.10 if hp else .045),sand2 if hp else sand)
   if hp:
    for j in range(5):
     a=j*math.tau/5;ball(c,'Distinct golden sand grains',(x+math.cos(a)*.15,y+math.sin(a)*.15,.15),(.05,.055,.033),sand)
    o=ball(c,'Pottery evidence on sand',(x-sx*.1,y,.17),(.16,.10,.063),clay2,True);o.rotation_euler.z=sx*.6
# Three colored solid force bars between two carved pillars. Every lost bar
# reveals a visible gap, while the requested color has its own emblem.
barrierColors={'coral':(.92,.23,.20),'aqua':(.16,.58,.91),'leaf':(.30,.75,.14),'gold':(.99,.67,.10)}
for name,col in barrierColors.items():
 beam=mat('Matte colored energy '+name,col,.34,.10,.24)
 bright=mat('Activated color seal '+name,tuple(min(1,v*1.3+.1) for v in col),.25,.05,.45)
 for hp in range(4):
  c=collection('magicBarrier-'+name+'-'+str(hp))
  box(c,'Stone gate footing',(0,0,.13),(1.80,1.34,.24),jade,.12)
  for side in [-1,1]:
   if hp:
    box(c,'Rounded carved guard column',(side*.69,0,.75),(.30,.59,1.16),bronze,.075)
    box(c,'Top carved column capital',(side*.69,0,1.32),(.43,.66,.21),gold,.08)
    ball(c,'Colored pillar gemstone',(side*.69,-.38,.99),(.12,.08,.13),bright,True)
   else:box(c,'Opened broken pillar stump',(side*.69,0,.28),(.35,.56,.29),bronze,.08)
  for i,z in enumerate([.40,.79,1.18]):
   if i>=hp:continue
   box(c,'Removable glowing barrier crossbar',(0,0,z),(1.21,.32,.28),beam,.083)
   for sx in [-1,1]:ball(c,'Color anchor gem',(sx*.48,-.185,z),(.11,.06,.11),bright,True)
  if hp:
   ball(c,'Central carved color medallion',(0,-.34,.43),(.20,.09,.20),bright,True)
  else:
   ball(c,'Dissipating remaining color spark',(0,0,.29),(.17,.15,.11),beam,True)
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2518.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
