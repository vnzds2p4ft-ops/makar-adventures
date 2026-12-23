"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.17."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2517)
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
from mathutils import Matrix
bronze=mat('Ancient brushed bronze',(.46,.25,.08),.47,.45)
gold=mat('Warm soft gold',(.93,.54,.12),.39,.37)
dark=mat('Carved slate recess',(.045,.075,.081),.65)
jade=mat('Deep turquoise jade',(.055,.30,.29),.48)
stone=mat('Sandstone',(.64,.40,.17),.58)
sand=mat('Soft golden sand',(.68,.47,.23),.71)
sand2=mat('Light sand armor',(.93,.68,.28),.60)
worm=mat('Ochre worm skin',(.62,.29,.07),.54)
belly=mat('Warm cream worm muzzle',(.96,.74,.37),.49)
eye=mat('Worm dark pupil',(.035,.023,.016),.25)
steel=mat('Antique iron links',(.30,.36,.38),.40,.58)
steelLight=mat('Soft iron highlights',(.50,.58,.59),.44,.46)
purple=mat('Amethyst electric glass',(.30,.13,.66),.31,.10)
lit=mat('Bright violet electric core',(.66,.43,1),.25,.05,.6)
runeColors=[(.99,.58,.15),(.13,.76,.85),(.61,.90,.29),(.89,.33,.66)]
runeLit=[mat('Activated rune '+str(i),col,.27,.08,.62) for i,col in enumerate(runeColors)]
runeDim=[mat('Dormant rune '+str(i),tuple(v*.65 for v in col),.50,.08) for i,col in enumerate(runeColors)]
def runeShape(c,g,x,y,z,r,m):
 if g==0:
  ring(c,'Sun centre',(x,y,z),r*.49,.036,m)
  for j in range(8):
   a=j*math.tau/8
   rod(c,'Sun rays',(x+math.cos(a)*r*.64,y+math.sin(a)*r*.64,z),(x+math.cos(a)*r,y+math.sin(a)*r,z),.029,m)
 elif g==1:
  for i in range(2):
   pts=[(x+(-1+2*j/10)*r,y+math.sin(j/10*math.tau)*r*.22+(i-.5)*r*.45,z) for j in range(11)]
   line(c,'Wave glyph',pts,.035,m)
 elif g==2:
  o=ball(c,'Leaf glyph',(x,y,z),(.13,.24,.045),m);o.rotation_euler.z=-math.pi/4
  line(c,'Leaf vein',[(x-r*.52,y-r*.52,z+.048),(x+r*.52,y+r*.52,z+.048)],.015,dark)
 else:
  pts=[(x,y+r,z),(x-r*.86,y-r*.50,z),(x+r*.86,y-r*.50,z),(x,y+r,z)]
  line(c,'Triad glyph',pts,.04,m)
for glyph in range(4):
 for stage in range(3):
  c=collection('pairedRune-'+str(glyph)+'-'+str(stage))
  # Large mirrored corner medallions and illuminated perimeter reveal matching symbols
  # even when a normal chip occludes the center.
  for x,y in [(-.70,-.70),(.70,.70)]:
   ball(c,'Rune stone medallion',(x,y,.09),(.30,.30,.08),jade)
   ring(c,'Inlaid rune rim',(x,y,.17),.25,.033,runeLit[glyph] if stage!=1 else bronze)
   runeShape(c,glyph,x,y,.20,.20,runeLit[glyph] if stage!=1 else runeDim[glyph])
  for x in [-.88,.88]:
   line(c,'Rune side rail',[(x,-.42,.07),(x,.42,.07)],.035,runeLit[glyph] if stage!=1 else bronze)
  for y in [-.88,.88]:
   line(c,'Rune top bottom rail',[(-.42,y,.07),(.42,y,.07)],.035,runeLit[glyph] if stage!=1 else bronze)
  if stage==0:
   for j in range(4):
    a=j*math.pi/2
    ball(c,'Completed pair spark',(.93*math.cos(a),.93*math.sin(a),.12),(.07,.07,.07),runeLit[glyph],True)
# Three distinct reinforced chain strands, with physically modeled staggered oval links.
for hp in range(4):
 c=collection('reinforcedChain-'+str(hp))
 if hp==0:
  for i,x in enumerate([-.72,.72]):
   o=ring(c,'Broken separated chain link',(x,-.53,.19),.16,.046,steel);o.scale=(1.4,.70,1)
  continue
 rows=[0] if hp==1 else [-.44,.44] if hp==2 else [-.66,0,.66]
 for i,y in enumerate(rows):
  for j,x in enumerate([-.75,-.45,-.15,.15,.45,.75]):
   o=ring(c,'Individual connected iron oval',(x,y,.16),.15,.052,steelLight if j%2 else steel)
   o.scale=(1.52,.74,1);o.rotation_euler.x=math.pi*.29 if j%2 else -math.pi*.23
   o.rotation_euler.z=(-.13 if i%2 else .13)
  for x in [-.90,.90]:
   ball(c,'Reinforced end rivet',(x,y,.14),(.085,.11,.085),bronze)
  box(c,'Visible golden reinforced clasp',(0,y,.23),(.24,.23,.12),bronze,.047)
  ball(c,'Clasp highlight',(0,y,.31),(.073,.07,.034),gold,True)
# Charged orb: distinct visual profile from a faceted storm crystal.
for stage in range(4):
 c=collection('lightningOrb-'+str(stage))
 ball(c,'Round slate base',(0,0,.16),(.88,.83,.15),jade)
 ring(c,'Bronze orb seat',(0,0,.30),.62,.08,bronze)
 ball(c,'Violet glass sphere',(0,.07,.86),(.58,.58,.60),lit if stage==3 else purple)
 for j in range(3):
  a=j*math.tau/3+.4
  pts=[]
  for i in range(7):
   t=i/6
   pts.append((.52*math.cos(a+t*math.pi*.7)*math.sin(math.pi*t*.88+.08),.07+.52*math.sin(a+t*math.pi*.7)*math.sin(math.pi*t*.88+.08),.86+.54*math.cos(math.pi*t*.88+.08)))
  line(c,'Braided embedded lightning arc',pts,.028,lit if j<stage else gold)
 line(c,'Raised lightning sigil',[(.21,-.39,1.28),(-.18,-.54,1.02),(.055,-.54,1.02),(-.15,-.52,.70)],.051,belly if stage==3 else lit)
 o=ring(c,'Orb diagonal bronze orbit',(0,.07,.86),.61,.042,bronze);o.rotation_euler.x=.58;o.rotation_euler.y=.27
 for i,x in enumerate([-.46,0,.46]):
  ball(c,'Orb indicator recess',(x,-.62,.36),(.15,.10,.095),dark)
  ball(c,'Orb charge gem',(x,-.67,.42),(.10,.076,.073),lit if i<stage else bronze,True)
# Original one-cell sand worm: three armored dorsal segments and animated movement
# are registered across true 3D directions (not a flat sprite rotation).
angles={'right':0,'up':math.pi/2,'left':math.pi,'down':-math.pi/2}
for direction,angle in angles.items():
 for hp in range(4):
  c=collection('sandWorm-'+direction+'-'+str(hp))
  ball(c,'Rounded sand mound',(0,0,.14),(.97,.75,.16),sand)
  if hp==0:
   for x,y in [(-.5,-.18),(.43,-.29),(.10,.30)]:ball(c,'Abandoned sand armor fragment',(x,y,.28),(.18,.14,.13),sand2,True)
  else:
   for j in range(5):
    x=-.63+j*.245;y=.08*math.sin(j*1.2);z=.34+j*.047
    ball(c,'Curled segmented worm body',(x,y,z),(.24,.25+j*.035,.20+j*.025),worm)
   for j in range(3):
    if j>=hp:continue
    x=-.45+j*.33
    ball(c,'Removable sandstone dorsal segment',(x,.01,.58+j*.04),(.17,.30,.13),sand2,True)
   ball(c,'Large explorer worm head',(.51,-.015,.70),(.34,.37,.36),worm)
   ball(c,'Round pale snout',(.77,-.02,.61),(.19,.28,.19),belly)
   for sy in [-1,1]:
    ball(c,'Cream eye rim',(.58,sy*.28,.84),(.15,.096,.14),belly)
    ball(c,'Expressive pupil',(.64,sy*.35,.85),(.067,.043,.071),eye)
    ball(c,'Eye catchlight',(.64,sy*.38,.88),(.022,.016,.02),belly)
   line(c,'Rounded smile',[(.877,-.15,.60),(.91,0,.56),(.877,.15,.60)],.022,bronze)
   for j in range(3):
    x=-.60+j*.30;ball(c,'Sand grains beside crawler',(x,-.4,.20),(.08,.08,.045),sand2,True)
  bpy.context.view_layer.update()
  for o in c.objects:o.matrix_world=Matrix.Rotation(angle,4,'Z')@o.matrix_world
c=collection('wormTrail-1')
for sx in [-1,1]:
 for sy in [-1,1]:
  line(c,'Trail corner marker',[(sx*.58,sy*.90,.08),(sx*.90,sy*.90,.08),(sx*.90,sy*.58,.08)],.043,sand2)
  for j in range(3):
   ball(c,'Sand trail granules',(sx*(.70+j*.075),sy*.70,.10),(.05,.05,.035),sand,True)
c=collection('lightningTarget-1')
for sx in [-1,1]:
 for sy in [-1,1]:
  line(c,'Electric target corners',[(sx*.57,sy*.9,.10),(sx*.90,sy*.90,.10),(sx*.90,sy*.57,.10)],.058,lit)
  ball(c,'Electric target gem',(sx*.84,sy*.84,.16),(.083,.083,.085),lit,True)
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2517.blend'),compress=True)
only=set(sys.argv[sys.argv.index('--')+2:]);
for name,c in models.items():
 if only and name not in only:continue
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
