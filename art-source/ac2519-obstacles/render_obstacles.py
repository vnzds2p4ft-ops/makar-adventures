"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.19."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2519)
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

bronze=mat('Antique bronze',(.48,.27,.085),.44,.38)
gold=mat('Carved warm gold',(.95,.59,.16),.35,.30)
stone=mat('Teal basalt',(.095,.25,.25),.55)
dark=mat('Engraved deep recess',(.038,.075,.085),.62)
wood=mat('Warm expedition timber',(.56,.29,.12),.60)
wood2=mat('Light timber',(.78,.45,.18),.56)
water=mat('Turquoise clear water surface',(.025,.65,.72),.25,.07,.10)
foam=mat('Aqua luminous edges',(.50,.95,.94),.28,.02,.26)
ivory=mat('Ancient limestone',(.76,.63,.42),.55)
obsidian=mat('Slate armored stone',(.19,.29,.31),.48)
mint=mat('Blue green spirit',(.21,.83,.70),.31,.03,.36)
palette={'coral':(.92,.22,.18),'aqua':(.10,.62,.94),'leaf':(.30,.70,.16),'gold':(.98,.67,.10)}
mats={k:mat(k+' luminous crystal',v,.27,.10,.14) for k,v in palette.items()}
angles={'right':math.pi/2,'up':math.pi,'left':-math.pi/2,'down':0}
def rotate(c,a):
 for o in c.objects:
  x,y=o.location.x,o.location.y;o.location.x=x*math.cos(a)-y*math.sin(a);o.location.y=x*math.sin(a)+y*math.cos(a);o.rotation_euler.z+=a
# Open frame with timber rails and removable corner brass plates. Clearly leaves central chip unobscured.
for d in angles:
 for hp in range(3):
  c=collection(f'movingPlatform-{d}-{hp}')
  for side in [-1,1]:
   box(c,'Side wooden runner',(side*.76,0,.14),(.31,1.70,.20),wood,.07)
   for y in [-.65,.65]:
    box(c,'Rounded bronze bracket',(side*.76,y,.25),(.33,.36,.16),bronze,.055)
    ball(c,'Round rivet',(side*.76,y,.35),(.075,.075,.038),gold)
  for y in [-.74,.74]:box(c,'Crosswise runner',(0,y,.12),(1.55,.30,.19),wood2,.06)
  for i in range(hp):
   x=(-.30,.30)[i];box(c,'Removable travel latch',(x,-.74,.30),(.32,.30,.15),gold,.045)
  # Directional engraved arrow in exposed front rail; visual indicator also supplied by UI.
  line(c,'Travel arrow shaft',[(0,-.48,.26),(0,-.87,.26)],.045,mint)
  line(c,'Travel arrow tip',[(-.15,-.72,.27),(0,-.91,.27),(.15,-.72,.27)],.048,mint)
  rotate(c,angles[d])
# Ancient fountain altar. Four levels of the internal bowl water and three distinct sockets.
for stage in range(4):
 c=collection(f'waterAltar-{stage}')
 ball(c,'Round ancient limestone base',(0,0,.12),(.88,.82,.14),ivory)
 ring(c,'Carved bronze foot',(0,0,.23),.72,.07,bronze)
 box(c,'Jade basin column',(0,0,.50),(.78,.74,.57),stone,.12)
 ball(c,'Low basin body',(0,0,.78),(.86,.74,.23),stone)
 ring(c,'Broad raised basin wall',(0,0,.99),.70,.135,stone)
 ring(c,'Bronze upper basin rim',(0,0,1.105),.70,.065,gold)
 ball(c,'Deep dry bowl bottom',(0,0,.93),(.61,.61,.07),dark)
 if stage:
  ball(c,'Rising pool of turquoise water',(0,0,.94+.054*stage),(.59,.59,.038),water)
  for j in range(stage):ring(c,'Distinct concentric water ripple',(0,0,.985+.054*stage),.18+.15*j,.021,foam)
 for i,x in enumerate([-.36,0,.36]):
  ball(c,'Round charge socket',(x,-.60,.72),(.135,.095,.135),bronze)
  ball(c,'Water charge gemstone',(x,-.68,.72),(.09,.055,.09),foam if i<stage else dark,True)
 for sx in [-1,1]:
  line(c,'Engraved channels',[(sx*.33,-.42,.40),(sx*.33,-.45,.61),(sx*.53,-.52,.80)],.035,gold)
 if stage==3:
  for x,y in [(-.44,0),(.44,0),(0,-.35),(0,.35)]:
   ball(c,'Rising liquid droplet',(x,y,1.44),(.12,.12,.22),foam)
# Prism has a single faceted central jewel and three removable colored light petals.
for name,m in mats.items():
 for hp in range(4):
  c=collection(f'prismCrystal-{name}-{hp}')
  ball(c,'Carved triangular lens stand',(0,0,.13),(.78,.74,.16),stone)
  ring(c,'Optical bronze lens cage',(0,0,.27),.64,.075,bronze)
  if hp:
   # Triangular optical prism with a beveled silhouette and cut end facets.
   verts=[]
   for z,r in [(0.30,.37),(.48,.53),(1.30,.53),(1.53,.37)]:
    for j in range(3):
     a=math.tau*j/3-math.pi/2;verts.append((r*math.cos(a),r*math.sin(a),z))
   faces=[(2,1,0),(9,10,11)]
   for k in range(3):
    for j in range(3):
     a=k*3+j;b=k*3+(j+1)%3;faces.append((a,b,b+3,a+3))
   mesh=bpy.data.meshes.new('Triangular cut prism');mesh.from_pydata(verts,[],faces);mesh.update()
   ob=bpy.data.objects.new('True prismatic gem',mesh);c.objects.link(ob);mesh.materials.append(m)
   bevel=ob.modifiers.new('Polished jewel bevel','BEVEL');bevel.width=.035;bevel.segments=1
   ob.modifiers.new('Facet normals','WEIGHTED_NORMAL')
   for i in range(hp):
    a=i*math.tau/3-math.pi/2
    ob=ball(c,'Charged optical petal',(.53*math.cos(a),.53*math.sin(a),.54),(.20,.17,.35),mats[list(mats)[(list(mats).index(name)+i)%4]],True)
    ob.rotation_euler.z=a
  else:
   for i,k in enumerate(mats):
    a=i*math.tau/4
    ball(c,'Refracted colored fragment',(.45*math.cos(a),.45*math.sin(a),.38),(.18,.16,.19),mats[k],True)
  for i in range(3):
   ball(c,'Lens status slot',((i-1)*.25,-.63,.35),(.09,.07,.075),gold if i<hp else dark,True)
# Small armored guardian with an unmistakable front shield and three gold armor bands.
for d in angles:
 for hp in range(4):
  c=collection(f'movingGuardian-{d}-{hp}')
  if hp:
   for sx in [-1,1]:
    box(c,'Stone guardian foot',(sx*.27,.04,.19),(.41,.58,.29),obsidian,.09)
    box(c,'Armored stone arm',(sx*.57,.02,.77),(.31,.40,.64),stone,.10)
   box(c,'Rounded carved torso',(0,.02,.73),(.84,.59,.75),obsidian,.14)
   ball(c,'Golden helmet',(0,.02,1.31),(.47,.42,.41),bronze)
   box(c,'Dark visor',(0,-.32,1.30),(.58,.15,.18),dark,.055)
   for sx in [-1,1]:ball(c,'Glowing eye',(sx*.13,-.40,1.31),(.075,.05,.065),mint)
   for i in range(hp):
    z=.47+i*.19;box(c,'Removable chest armor band',(0,-.33,z),(.67,.18,.13),gold,.045)
   box(c,'Front shield broad plate',(0,-.67,.75),(.99,.22,.90),bronze,.13)
   box(c,'Inset jade shield face',(0,-.80,.75),(.75,.10,.67),stone,.11)
   ball(c,'Shield central emboss',(0,-.88,.77),(.20,.075,.21),gold,True)
   for i in range(hp):ball(c,'Shield armor socket',((i-1)*.22,-.85,.48),(.079,.04,.065),mint)
   # Three high, visible armor indicators remain readable from every facing.
   for i in range(3):
    z=1.54+i*.056
    ring(c,'Circular helmet armor indicator',(0,.02,z),.28-i*.047,.032,mint if i<hp else dark)
  else:
   box(c,'Broken armored base',(0,0,.18),(1.04,.75,.30),obsidian,.07)
   for x,y in [(-.44,-.24),(.35,.05),(.04,.38)]:ball(c,'Scattered bronze armor',(x,y,.35),(.23,.17,.14),bronze,True)
  rotate(c,angles[d])
# Target badge for the prism four-cell burst.
c=collection('prismTarget-1')
ring(c,'Prism four-color target rim',(0,0,.10),.66,.065,gold)
for i,k in enumerate(mats):
 a=i*math.tau/4
 ball(c,'Refraction color mark',(.70*math.cos(a),.70*math.sin(a),.18),(.14,.14,.10),mats[k],True)
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2519.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
