"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.13."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2513)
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
bronze=mat('Antique bronze',(.45,.23,.08),.38,.58);gold=mat('Golden accents',(.88,.49,.10),.35,.45)
dark=mat('Dark enamel',(.055,.075,.06),.62);red=mat('Coral plumage',(.81,.12,.065),.50)
teal=mat('Jade feathers',(.04,.58,.47),.45);blue=mat('Deep blue feathers',(.035,.22,.48),.47)
cream=mat('Ivory cheeks',(.96,.75,.45),.54);black=mat('Glossy eyes',(.025,.015,.011),.24)
wood=mat('Polished warm chestnut',(.34,.12,.035),.56);soil=mat('Warm seed soil',(.22,.10,.034),.75)
leaf=mat('Spring leaf',(.13,.55,.035),.53);leaf2=mat('Light leaf tip',(.33,.73,.08),.49)
petal=mat('Tropical apricot blossom',(.93,.34,.09),.49);pollen=mat('Honey pollen',(.98,.68,.12),.43)
stone=mat('Weathered blue limestone',(.30,.39,.40),.61);stone2=mat('Limestone edges',(.45,.50,.48),.59)
crack=mat('Stone fracture',(.08,.12,.13),.77);moss=mat('Stone moss',(.17,.36,.055),.67)
jade=mat('Atlantean dark jade',(.035,.26,.24),.48,.08)
gem=mat('Bright cyan heart',(.035,.68,.63),.27,.12,.24)
gemDim=mat('Dormant deep teal heart',(.018,.31,.29),.37,.13)
gemMid=mat('Awakening turquoise heart',(.026,.48,.45),.32,.13,.09)
gemOn=mat('Charged sea glass',(.11,.95,.72),.22,.12,.58)
gemOff=mat('Uncharged emerald',(.045,.29,.25),.45,.08)
def leaf_shape(c,n,loc,scale,rot,m):
 o=ball(c,n,loc,scale,m);o.rotation_euler.z=rot;return o
# Four parrot states. Open bird is an independent silhouette for release flight.
for hp in range(4):
 c=collection('parrot-'+str(hp));free=hp==0
 if not free:
  ball(c,'Rounded cage foot',(0,0,.16),(.91,.87,.17),wood)
  ring(c,'Cage bronze base',(0,0,.26),.84,.075,bronze)
  rod(c,'Perch',(-.64,0,.52),(.64,0,.52),.075,wood)
 z=.90 if not free else .99
 ball(c,'Rounded coral breast',(0,0,z),(.41,.34,.54),red)
 ball(c,'Bright large head',(0,-.05,z+.40),(.36,.30,.33),teal)
 ball(c,'Forehead crest',(0,.04,z+.65),(.12,.13,.22),red)
 for x in (-1,1):
  ball(c,'Ivory cheek',(x*.18,-.26,z+.42),(.135,.105,.15),cream)
  ball(c,'Dark expressive eye',(x*.20,-.34,z+.45),(.050,.035,.055),black)
  ball(c,'Eye sparkle',(x*.20-.014,-.367,z+.469),(.015,.011,.018),cream)
  o=ball(c,'Wing',(x*(.54 if free else .28),.02,z+.02),(.43 if free else .22,.16,.34),teal);o.rotation_euler.y=x*(-.75 if free else -.30)
  for i in range(3):
   o=ball(c,'Blue flight feather',(x*(.68+i*.12 if free else .35),.055,z-.13-i*.08),(.105,.115,.30),blue);o.rotation_euler.y=x*(-1.02 if free else -.30)
  rod(c,'Tiny toe',(x*.12,-.15,z-.53),(x*.12,-.29,z-.53),.045,gold)
 for i in range(3):
  o=ball(c,'Long tail',((i-1)*.11,.25,z-.40),(.08,.12,.35),blue if i%2 else teal);o.rotation_euler.x=-.45
 ball(c,'Hooked mango beak',(0,-.42,z+.31),(.115,.14,.115),gold)
 ball(c,'Beak tip',(0,-.47,z+.26),(.075,.09,.10),wood)
 if not free:
  # side and rear rails leave face legible.
  for a in [-.12,.51,1.12,1.76,2.40,3.02,3.72,5.55]:
   x=.81*math.cos(a);y=.81*math.sin(a)
   line(c,'Curved golden cage rib',[(x,y,.29),(x,y,1.26),(x*.76,y*.76,1.62),(x*.27,y*.27,1.80)],.031,bronze)
  ring(c,'Cage top girdle',(0,0,1.26),.80,.047,bronze);ring(c,'Cage roof crown',(0,0,1.78),.23,.06,gold)
  # Filled sockets are the actual visible servings, remaining cells are empty.
  for i,x in enumerate((-.46,0,.46)):
   ball(c,'Feeder recess',(x,-.69,.32),(.15,.11,.065),dark)
   if i<3-hp:
    ball(c,'Fed golden fruit',(x,-.72,.40),(.13,.10,.11),pollen)
    leaf_shape(c,'Fruit leaf',(x,-.70,.49),(.08,.035,.025),.4,leaf)
# Seed growth registers to an open ground frame, visible around a moving chip.
for stage in range(4):
 c=collection('seeds-'+str(stage))
 corners=[(-.76,-.76),(.76,-.76),(-.76,.76),(.76,.76)] if stage else [(0,0)]
 for x,y in corners:
  if stage:
   ball(c,'Rounded soil pocket',(x,y,.09),(.26,.26,.11),soil)
  if stage==1:
   for i in (-1,1):
    o=ball(c,'Golden seed',(x+i*.07,y-.04,.20),(.065,.105,.045),pollen);o.rotation_euler.z=i*.45
  elif stage==2:
   rod(c,'Emerging sprout',(x,y,.15),(x,y,.34),.035,leaf)
   for side in (-1,1):
    o=leaf_shape(c,'Tender sprout leaf',(x+side*.105,y,.35),(.13,.065,.04),side*.4,leaf2);o.rotation_euler.y=side*-.35
  else:
   r=.18 if stage else .55;z=.31 if stage else .39
   rod(c,'Blossom stem',(x,y,.12),(x,y,z),.04,leaf)
   for a in range(5):
    t=a*math.tau/5
    leaf_shape(c,'Rounded apricot petal',(x+r*.70*math.cos(t),y+r*.70*math.sin(t),z),(r*.65,r*.36,r*.25),t,petal)
   ball(c,'Golden center',(x,y,z+.035),(r*.43,r*.43,r*.28),pollen)
# Original three stone sections rather than scaling one sprite.
for hp in range(4):
 c=collection('ancientStatue-'+str(hp))
 if hp:
  box(c,'Wide carved pedestal',(0,0,.15),(1.73,1.63,.28),stone,.13)
  box(c,'Raised foundation',(0,0,.35),(1.42,1.34,.19),stone2,.045)
  for x in (-.51,.04,.51):
   ball(c,'Soft moss',(x,-.63,.39),(.16,.09,.045),moss)
 if hp>=2:
  box(c,'Carved torso',(0,0,.79),(.95,.79,.76),stone,.13)
  for x in (-.55,.55):box(c,'Folded sculpted arm',(x,-.07,.77),(.32,.59,.56),stone2,.085)
  box(c,'Belt ridge',(0,-.40,.55),(.85,.12,.12),stone2,.035)
  ball(c,'Jade waist emblem',(0,-.49,.76),(.17,.055,.18),jade,True)
 if hp==3:
  box(c,'Elongated explorer guardian head',(0,-.025,1.47),(.70,.68,.65),stone2,.12)
  box(c,'Crown slab',(0,.06,1.79),(.87,.58,.14),stone,.07)
  for x in (-.18,.18):box(c,'Incised eye',(x,-.38,1.52),(.15,.025,.065),crack,.025)
  box(c,'Carved nose',(0,-.39,1.43),(.13,.12,.19),stone,.03)
  box(c,'Incised mouth',(0,-.39,1.29),(.26,.026,.035),crack,.012)
  line(c,'Forehead crack',[(-.23,-.37,1.73),(-.11,-.37,1.66),(-.17,-.37,1.61),(0,-.37,1.55)],.019,crack)
 elif hp==2:
  line(c,'Broken torso seam',[(-.41,-.42,1.05),(-.22,-.42,.91),(-.30,-.42,.81),(-.11,-.42,.63)],.023,crack)
  line(c,'Fracture along upper surface',[(-.44,-.20,1.175),(-.22,-.13,1.175),(-.28,.03,1.175),(.12,.14,1.175),(.32,.32,1.175)],.023,crack)
 elif hp==1:
  line(c,'Broken base seam',[(-.67,-.68,.37),(-.43,-.68,.29),(-.50,-.68,.14),(-.13,-.68,.07)],.025,crack)
  line(c,'Visible upper base fracture',[(-.65,-.31,.45),(-.29,-.22,.45),(-.33,.05,.45),(.05,.13,.45),(.27,.57,.45)],.025,crack)
 else:
  for i in range(7):
   ball(c,'Fallen stone chip',((i%3-1)*.44,(i//3-1)*.31,.16),(.17,.14,.18),stone if i%2 else stone2,True)
# Heart silhouette in an original carved Atlantean shrine, three light sockets.
def jewel(c,m):
 coords=[(0,-.70),(-.64,-.04),(-.70,.29),(-.54,.53),(-.26,.58),(0,.35),(.26,.58),(.54,.53),(.70,.29),(.64,-.04)]
 verts=[(x,y,z) for z in (.54,.89) for x,y in coords]
 n=len(coords);faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new('Sea glass heart');mesh.from_pydata(verts,[],faces);mesh.update()
 o=bpy.data.objects.new('Beveled Atlantis gemstone',mesh);c.objects.link(o);o.data.materials.append(m)
 b=o.modifiers.new('Hand-cut jewel edges','BEVEL');b.width=.11;b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
for stage in range(4):
 c=collection('atlantisHeart-'+str(stage))
 box(c,'Atlantean sanctuary plinth',(0,0,.16),(1.87,1.77,.29),jade,.16)
 box(c,'Bronze engraved rim',(0,0,.32),(1.63,1.54,.13),bronze,.075)
 ball(c,'Recessed jade pillow',(0,0,.45),(.72,.69,.16),gemOff)
 jewel(c,[gemDim,gemMid,gem,gemOn][stage])
 for i,x in enumerate((-.53,0,.53)):
  ball(c,'Rune socket',(x,-.72,.43),(.16,.11,.08),dark)
  ball(c,'Rune status gem',(x,-.74,.52),(.115,.085,.085),gemOn if i<stage else gemOff,True)
# Rune cells have open centers so live chip remains visible.
for stage in range(2):
 c=collection('heartRune-'+str(stage));m=gemOn if stage else gold
 for x in (-.86,.86):box(c,'Rune border side',(x,0,.09),(.12,1.82,.11),jade,.045)
 for y in (-.86,.86):box(c,'Rune border top',(0,y,.09),(1.82,.12,.11),jade,.045)
 for x in (-.82,.82):
  for y in (-.82,.82):
   box(c,'Rounded rune socket',(x,y,.14),(.25,.25,.12),bronze,.05)
   ball(c,'Rune charge jewel',(x,y,.24),(.115,.115,.072),m,True)
 for x,y in [(0,-.86),(0,.86),(-.86,0),(.86,0)]:
  box(c,'Engraved diamond glyph',(x,y,.15),(.19,.19,.045),m,.025,math.pi/4)
# All states share one camera and light rig. Only one collection rendered at a time.
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2513.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
