"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.20."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2520)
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


bronze=mat('Weathered jungle gold',(.48,.28,.09),.44,.34)
gold=mat('Polished carved brass',(.94,.60,.21),.38,.25)
stone=mat('Dark teal temple stone',(.06,.22,.24),.58)
dark=mat('Deep magic recess',(.025,.035,.075),.50)
cream=mat('Soft golden reptile belly',(.86,.67,.34),.60)
eye=mat('Dark expressive pupil',(.025,.035,.025),.36)
white=mat('Warm ivory eyelid',(.84,.88,.70),.48)
wood=mat('Jungle branch wood',(.40,.23,.10),.62)
purple=mat('Deep magical violet',(.24,.16,.60),.40,.12)
violet=mat('Glowing purple plasma',(.57,.28,.99),.27,.10,.28)
aqua=mat('Bright magic turquoise',(.09,.85,.83),.30,.05,.35)
cold=mat('Resting purple swirl',(.28,.38,.49),.55)
pale=mat('Light magical swirl',(.68,.88,1),.31,.02,.28)
palette={'coral':(.86,.25,.20),'aqua':(.10,.57,.81),'leaf':(.29,.67,.19),'gold':(.95,.65,.105)}
def scaled(c,n,loc,dim,m,rotz=0):
 o=ball(c,n,loc,dim,m);o.rotation_euler.z=rotz;return o
# Sculptured chameleon perched on a curved twig. Distinct body hue and visible armor spots.
for name,col in palette.items():
 body=mat(name+' chameleon skin',col,.57)
 lighter=mat(name+' dorsal highlight',tuple(min(1,v*1.24+.075) for v in col),.51)
 darker=mat(name+' dorsal ridge',tuple(v*.60 for v in col),.65)
 for hp in range(4):
  c=collection(f'chameleon-{name}-{hp}')
  # Broad little base only, not a solid square.
  ball(c,'Rounded jungle sandstone foot',(0,0,.10),(.88,.70,.11),stone)
  line(c,'Natural rounded perch',[(-.78,.17,.24),(-.35,.10,.31),(.15,.05,.32),(.78,-.03,.25)],.15,wood)
  if not hp:
   for j in range(3):
    ball(c,'Faded camouflage fragments',((j-1)*.38,.04,.34),(.15,.13,.10),lighter,True)
   continue
  scaled(c,'Chameleon rounded body',(-.04,.08,.76),(.57,.37,.43),body)
  scaled(c,'Rounded light belly',(.00,-.075,.57),(.43,.33,.25),cream)
  scaled(c,'Friendly wide head',(.43,-.05,1.03),(.38,.32,.34),body)
  scaled(c,'Short rounded muzzle',(.69,-.10,.96),(.31,.25,.21),lighter)
  # Distinct bulging lateral eyes, irises and raised ridge.
  for sy in [-1,1]:
   y=sy*.27
   ball(c,'Rotating eye turret',(.47,y,1.14),(.20,.17,.21),lighter)
   ball(c,'Ivory iris rim',(.53,y+sy*.115,1.15),(.125,.075,.135),white)
   ball(c,'Dark chameleon pupil',(.57,y+sy*.17,1.15),(.066,.045,.075),eye)
   ball(c,'Pupil glint',(.58,y+sy*.203,1.19),(.021,.018,.022),white)
  line(c,'Smiling mouth',[((.66),-.31,.92),(.79,-.31,.90),(.91,-.18,.94)],.019,darker)
  for x,z in [(-.42,1.03),(-.24,1.14),(-.05,1.19),(.14,1.16),(.28,1.11)]:
   ball(c,'Rounded dorsal ridge',(x,.08,z),(.097,.10,.105),lighter)
  # Curled tail, thick at root and tapering to center.
  tail=[(-.49,.10,.75)]
  for j in range(28):
   a=math.pi/2+j*math.tau/28*1.05;r=.35*(1-j/37)
   tail.append((-.79+r*math.cos(a),.08,.66+r*math.sin(a)))
  # Jointed tapered beads blend into a single softly curved tail.
  for j,xyz in enumerate(tail):
   r=.112-max(0,j-1)*.0025
   ball(c,'Curled tapered tail',xyz,(r,r*.95,r),body)
  # Four bent limbs and fingers visibly hold the twig.
  for x in [-.29,.34]:
   for sy in [-1,1]:
    pts=[(x,sy*.245,.70),(x+(.10 if x>0 else -.11),sy*.43,.50),(x+.10,sy*.30,.31)]
    line(c,'Bent grasping limb',pts,.075,body)
    for k in [-1,0,1]:ball(c,'Gripping toe',(x+.10+k*.056,sy*.31,.30),(.055,.070,.054),lighter)
  for j in range(3):
   x=(j-1)*.27
   ball(c,'Removable camouflage patch',(x,-.29,.89),(.105,.063,.115),gold if j<hp else darker,True)
# Three detachable gold seals around a sculpted alternating spiral well.
for phase,hp in [('warning',0)]+[(phase,hp) for phase in ['warning','cooldown'] for hp in [1,2,3]]:
 name='magicVortex-'+('cooldown-' if phase=='cooldown' else '')+str(hp)
 c=collection(name)
 ball(c,'Jade temple foundation',(0,0,.12),(.86,.86,.15),stone)
 ring(c,'Bronze spiral basin',(0,0,.31),.76,.12,bronze)
 ball(c,'Deep dark magic throat',(0,0,.35),(.65,.65,.07),dark)
 for i in range(3):
  a=i*math.tau/3-math.pi/2
  x,y=.69*math.cos(a),.69*math.sin(a)
  ball(c,'Detachable seal seat',(x,y,.41),(.20,.18,.13),stone)
  ball(c,'Detachable gold seal' if i<hp else 'Empty seal recess',(x,y,.51),(.15,.14,.11),gold if i<hp else dark,True)
 if not hp:
  for a in [0,2.1,4.2]:ball(c,'Dissipated vortex fragment',(.30*math.cos(a),.30*math.sin(a),.38),(.12,.12,.11),cold,True)
 else:
  energized=phase=='warning'
  for j in range(3):
   pts=[]
   for i in range(35):
    t=i/34;a=j*math.tau/3+t*math.tau*1.30;r=.11+.56*t
    pts.append((r*math.cos(a),r*math.sin(a),.46+.52*t if energized else .44+.16*t))
   line(c,'Three raised magical spiral arms',pts,.083 if energized else .056,[violet,aqua,pale][j] if energized else cold)
  ball(c,'Deep magic core',(0,0,.47),(.135,.135,.13),purple)
# Warning target drawn below real chips: two inward arrowheads and open center.
c=collection('vortexPullTarget-1')
ring(c,'Violet suction target ring',(0,0,.095),.73,.075,violet)
for j in range(4):
 a=j*math.tau/4
 pts=[]
 for x,y in [(.75,-.14),(.55,0),(.75,.14)]:
  pts.append((x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a),.18))
 line(c,'Inward marked arrow',pts,.065,aqua)
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2520.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
