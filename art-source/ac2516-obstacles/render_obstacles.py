"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.16."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2516)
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
stone=mat('Ancient rich sandstone',(.46,.30,.14),.62)
stone2=mat('Warm carved limestone',(.82,.60,.32),.56)
dark=mat('Ancient carved recess',(.07,.10,.088),.67)
jade=mat('Ancient jade',(.065,.35,.27),.51)
gold=mat('Soft brushed gold',(.91,.52,.12),.40,.35)
bronze=mat('Weathered bronze',(.42,.23,.068),.50,.36)
leaf=mat('Vine spring green',(.24,.64,.07),.55)
leafDark=mat('Vine forest green',(.07,.30,.065),.61)
vine=mat('Woody vine',(.31,.18,.049),.64)
fruit=mat('Golden coral jungle berries',(.95,.24,.058),.36)
petal=mat('Warm ivory flower',(.98,.78,.32),.52)
moss=mat('Golem moss stone',(.22,.39,.29),.67)
moss2=mat('Golem polished olive armor',(.40,.53,.31),.58)
eyes=mat('Guardian glowing eyes',(.32,.96,.77),.31,0,.65)
ice=mat('Frost blue stone',(.20,.55,.78),.43,.08)
ice2=mat('Frost pale faceted armor',(.57,.83,.95),.32,.06)
iceDark=mat('Frozen deep blue',(.065,.20,.38),.51)
iceLit=mat('Ready ice glow',(.33,.92,1),.28,.09,.55)
iceOff=mat('Resting blue core',(.12,.36,.52),.45)
def ellipse(c,n,loc,dim,m,rot):
 o=ball(c,n,loc,dim,m);o.rotation_euler.z=rot;return o
def slab(c,n,loc,dim,m,rot=0):
 return box(c,n,loc,dim,m,.055,rot)
# A growing ground vine occupies the tile edges, not the ordinary chip's centre.
for stage in range(4):
 c=collection('fruitVine-'+str(stage))
 for side in (-1,1):
  pts=[(side*.78,-.85,.09),(side*.83,-.45,.12),(side*.82,-.08,.13),(side*.73,.39,.15),(side*.53,.76,.16)]
  line(c,'Curved woody climbing stem',pts,.06,vine)
  for j in range(3):
   y=-.54+j*.50
   ellipse(c,'Thick matte leaf',(side*.82,y,.18),(.19,.10,.046),leaf if j%2 else leafDark,side*(-.50+j*.42))
  if stage>=2:
   for j in range(5):
    a=j*math.tau/5
    ellipse(c,'Flower petal',(side*.70+math.cos(a)*.10,.59+math.sin(a)*.10,.27),(.12,.065,.04),petal,a)
   ball(c,'Flower centre',(side*.70,.59,.31),(.075,.075,.045),gold)
  if stage==3:
   for j in range(2):
    x=side*(.73 if j==0 else .56);y=-.58+j*.13
    ball(c,'Ripe round jungle fruit',(x,y,.24),(.18,.18,.20),fruit)
    ellipse(c,'Fruit leaf',(x,y+.12,.43),(.12,.06,.035),leaf,.5*side)
  elif stage==1:
   ball(c,'Closed budding fruit',(side*.73,-.57,.18),(.10,.095,.12),leaf,True)
  elif stage==0:
   ball(c,'Harvested fruit stem',(side*.73,-.57,.15),(.065,.065,.05),vine)
# A low, horizontally laid sarcophagus has three independently removed engraved seal bars.
for hp in range(4):
 c=collection('sarcophagus-'+str(hp))
 box(c,'Stone sarcophagus base',(0,0,.15),(1.65,2.02,.24),stone,.14)
 box(c,'Carved stone coffin rim',(0,0,.36),(1.51,1.88,.33),stone2,.14)
 box(c,'Dark inner hollow',(0,0,.55),(1.20,1.54,.07),dark,.12)
 if hp:
  box(c,'Fitted sandstone lid',(0,0,.60),(1.43,1.82,.22),stone2,.16)
  ball(c,'Portrait relief',(0,.50,.75),(.30,.28,.11),jade)
  ball(c,'Carved face',(0,.48,.83),(.16,.16,.06),stone2)
  for side in [-1,1]:
   line(c,'Engraved contour',[(side*.18,.59,.84),(side*.37,.25,.77),(side*.35,-.53,.76)],.035,bronze)
  for i,y in enumerate([-.57,-.13,.31]):
   if i>=hp:continue
   box(c,'Heavy separate seal bar',(0,y,.80),(1.40,.22,.18),bronze,.05)
   ball(c,'Embossed gold seal',(0,y,.92),(.18,.15,.06),gold,True)
   line(c,'Incised seal cross',[(-.08,y,.982),(.08,y,.982),(0,y,.982),(0,y+.07,.982)],.017,dark)
 else:
  ring(c,'Released relief socket',(0,.32,.59),.26,.075,gold)
  ball(c,'Small released jade relic',(0,.29,.66),(.21,.26,.10),jade,True)
 for side in [-1,1]:
  for y in [-.68,.68]:ball(c,'Bronzed corner fastening',(side*.70,y,.44),(.087,.09,.07),bronze)
# Friendly carved stone sentinels with distinct, individually removed armor pieces.
def body(c,frozen,ready):
 main=ice if frozen else moss;accent=iceDark if frozen else jade;edge=ice2 if frozen else moss2;glow=iceLit if frozen and ready else iceOff if frozen else eyes
 box(c,'Rounded footing',(0,0,.11),(1.62,1.46,.19),accent,.10)
 for side in [-1,1]:
  box(c,'Rounded squat foot',(side*.31,-.13,.32),(.48,.55,.35),main,.11)
  box(c,'Stone forearm',(side*.58,-.12,.78),(.36,.47,.51),main,.12)
  box(c,'Small fist',(side*.61,-.25,.51),(.34,.41,.27),edge,.095)
 ball(c,'Rounded torso',(0,.04,.86),(.53,.43,.43),main)
 box(c,'Block head',(0,.02,1.37),(.82,.67,.53),main,.15)
 for side in [-1,1]:
  box(c,'Deep inset eye socket',(side*.19,-.32,1.42),(.24,.07,.15),accent,.04)
  box(c,'Light eye',(side*.19,-.37,1.42),(.15,.047,.075),glow,.025)
 line(c,'Friendly carved mouth',[(-.16,-.345,1.23),(0,-.38,1.21),(.16,-.345,1.23)],.025,accent)
 ball(c,'Central sentinel core',(0,-.40,.85),(.16,.08,.16),glow,True)
 return main,accent,edge,glow
for hp in range(5):
 c=collection('ancientGolem-'+str(hp))
 if hp==0:
  box(c,'Disarmed collapsed footing',(0,0,.16),(1.53,1.38,.24),jade,.12)
  for i,(x,y) in enumerate([(-.5,-.28),(.43,-.25),(.12,.35)]):ball(c,'Fallen stone fragment',(x,y,.37),(.27,.23,.22),moss2,True)
  ball(c,'Released golem core',(0,-.09,.44),(.22,.19,.17),eyes,True)
  continue
 body(c,False,True)
 if hp>=4:box(c,'Separate helmet armor',(0,.035,1.67),(.91,.74,.20),moss2,.09)
 if hp>=3:box(c,'Separate left shoulder armor',(-.57,.06,1.15),(.47,.55,.31),moss2,.09,-.09)
 if hp>=2:box(c,'Separate right shoulder armor',(.57,.06,1.15),(.47,.55,.31),moss2,.09,.09)
 if hp>=1:
  box(c,'Separate chest armor',(0,-.49,.83),(.64,.17,.45),moss2,.085)
  ball(c,'Carved chest medallion',(0,-.59,.87),(.13,.045,.12),gold,True)
for hp,ready in [(i,True) for i in range(4)]+[(i,False) for i in range(1,4)]:
 c=collection('iceGuardian-'+('' if ready else 'cooldown-')+str(hp))
 if hp==0:
  for x,y in [(-.52,-.23),(.49,-.16),(0,.38)]:ball(c,'Shattered ice fragment',(x,y,.29),(.28,.22,.28),ice2,True)
  ball(c,'Dim guardian core',(0,0,.34),(.21,.18,.19),iceOff,True)
  continue
 body(c,True,ready)
 if hp>=3:
  ball(c,'Faceted ice helmet',(0,.015,1.64),(.53,.40,.24),ice2,True)
  ball(c,'Royal frost crest',(0,.02,1.84),(.15,.14,.22),ice2,True)
 if hp>=2:
  for side in [-1,1]:ball(c,'Shoulder ice armor',(side*.57,.05,1.16),(.32,.28,.24),ice2,True)
 if hp>=1:
  ball(c,'Front ice shield',(0,-.48,.84),(.39,.15,.35),ice2,True)
  for x,z in [(-.17,.88),(.17,.88),(0,.69)]:ball(c,'Shield frost facets',(x,-.59,z),(.075,.04,.085),iceLit if ready else iceOff,True)
# Warning corners indicate future cells; stronger glass frame marks a live, held special.
for name,filled in [('guardianWarning',False),('guardianFreeze',True)]:
 c=collection(name+'-1')
 for sx in [-1,1]:
  for sy in [-1,1]:
   line(c,'Frost target corners',[(sx*.58,sy*.89,.10),(sx*.89,sy*.89,.10),(sx*.89,sy*.58,.10)],.067 if filled else .046,ice2 if filled else iceLit)
   if filled:
    ball(c,'Corner ice shard',(sx*.83,sy*.83,.22),(.14,.13,.22),ice2,True)
 if filled:
  for sx in [-1,1]:
   line(c,'Frozen side rail',[(sx*.89,-.58,.08),(sx*.89,.58,.08)],.045,ice2)
  for sy in [-1,1]:
   line(c,'Frozen top/bottom rail',[(-.58,sy*.89,.08),(.58,sy*.89,.08)],.045,ice2)
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2516.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
