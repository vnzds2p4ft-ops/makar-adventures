"""AC.25.12 original 3D trap, frost totem, sand vortex, pearl shell and warning/capture frames."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]; os.makedirs(out, exist_ok=True)
random.seed(2512)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=128;s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=192;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.world=bpy.data.worlds.new('Warm studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.14,.18,.22,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.42
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-5.0,6.7));cam=bpy.context.object;look(cam,(0,0,.30));cam.data.type='ORTHO';cam.data.ortho_scale=3.55;s.camera=cam
for pos,power,size,c in [((-3,-4,6),410,4,(1,.86,.68)),((4,0,4),250,3,(.64,.86,1)),((0,4,6),325,3,(1,.96,.83))]:
 bpy.ops.object.light_add(type='AREA',location=pos);l=bpy.context.object;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=c;look(l,(0,0,0))
def mat(name,c,rough=.44,metal=0,em=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 if em:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=em
 return m
wood=[mat('Warm cedar '+str(i),c,.59) for i,c in enumerate([(.29,.102,.027),(.40,.16,.040),(.48,.23,.062),(.34,.135,.035)])]
# Procedural longitudinal grain, subtle relief rather than painted stripes.
for w in wood:
 n=w.node_tree.nodes;link=w.node_tree.links;b=n.get('Principled BSDF');tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=8;tex.inputs['Detail'].default_value=2
 coord=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(10,1.4,5);link.new(coord.outputs['Generated'],mapping.inputs[0]);link.new(mapping.outputs[0],tex.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB');base=b.inputs['Base Color'].default_value[:3];ramp.color_ramp.elements[0].position=.1;ramp.color_ramp.elements[0].color=(*(v*.68 for v in base),1);ramp.color_ramp.elements[1].position=.9;ramp.color_ramp.elements[1].color=(*(v*1.22 for v in base),1);link.new(tex.outputs['Fac'],ramp.inputs[0]);link.new(ramp.outputs['Color'],b.inputs['Base Color'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.035;link.new(tex.outputs['Fac'],bump.inputs['Height']);link.new(bump.outputs['Normal'],b.inputs['Normal'])
dark=mat('End grain' ,(.20,.078,.024),.65);brass=mat('Antique brass',(.60,.32,.09),.34,.65);metal=mat('Forged copper bronze',(.25,.18,.11),.37,.6)
green=[mat('Velvet moss '+str(i),c,.66) for i,c in enumerate([(.075,.28,.022),(.105,.39,.025),(.20,.52,.055),(.035,.18,.027)])]
ground=mat('Moss soil',(.065,.17,.032),.76)
aqua=mat('Aquamarine pool',(.008,.35,.30),.25,.07);aquaDark=mat('Deep water edge',(.019,.27,.28),.43);foam=mat('Gentle jade crest',(.045,.65,.54),.32,0,.09)
iceA=mat('Frosted aquamarine ice',(.26,.69,.80),.23,.04);iceB=mat('Snowy facet',(.62,.90,.96),.3);iceC=mat('Deep ice seam',(.08,.35,.46),.36)
sand=mat('Golden worn limestone',(.46,.25,.10),.66);sandLight=mat('Polished edges',(.62,.38,.15),.53);sandDark=mat('Deep cut sandstone',(.32,.21,.13),.65);stoneTeal=mat('Ancient jade',(.035,.38,.30),.43);gem=mat('Charged aquamarine',(.10,.94,.65),.19,.12,.7)
models={}
def collection(name):
 c=bpy.data.collections.new(name);s.collection.children.link(c);models[name]=c;return c
def add(c,obj,m):
 for cc in list(obj.users_collection):cc.objects.unlink(obj)
 c.objects.link(obj);obj.data.materials.append(m);return obj
def cube(c,n,loc,dim,m,bev=.045,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=dim;o.rotation_euler.z=rot
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bev:
  b=o.modifiers.new('Rounded edges','BEVEL');b.width=bev;b.segments=4
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return add(c,o,m)
def sphere(c,n,loc,dim,m,ico=False):
 if ico:bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=loc)
 else:bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=1,location=loc)
 o=bpy.context.object;o.name=n;o.scale=dim
 for p in o.data.polygons:p.use_smooth=not ico
 return add(c,o,m)
def rod(c,n,a,b,width,m):
 a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=width,depth=d.length,location=(a+b)/2);o=bpy.context.object;o.name=n;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return add(c,o,m)
def ring(c,n,loc,major,minor,m):
 bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=10,location=loc,major_radius=major,minor_radius=minor);o=bpy.context.object;o.name=n;return add(c,o,m)

def curve(c,n,points,width,m):
 d=bpy.data.curves.new(n,'CURVE');d.dimensions='3D';d.bevel_depth=width;d.bevel_resolution=4;spline=d.splines.new('POLY');spline.points.add(len(points)-1)
 for point,xyz in zip(spline.points,points):point.co=(*xyz,1)
 obj=bpy.data.objects.new(n,d);c.objects.link(obj);obj.data.materials.append(m);return obj

from mathutils import Matrix
bronze=mat('Explorer bronze',(.45,.23,.08),.38,.60);gold=mat('Polished gold edges',(.87,.50,.12),.36,.54)
jade=mat('Dark verdigris',(.055,.24,.19),.52);recess=mat('Deep socket',(.035,.055,.045),.64)
light=mat('Light green magic crystal',(.09,.92,.52),.23,.13,.55)
ice=mat('Chiseled icy turquoise',(.14,.55,.75),.28,.12);iceLight=mat('Frozen white glints',(.63,.89,.95),.28,.05)
iceOn=mat('Luminous frost',(.10,.81,.99),.21,.15,.62);iceOff=mat('Quiet frost',(.19,.39,.53),.47)
stone=mat('Ancient bluestone',(.12,.24,.31),.52);sandStone=mat('Warm amber carved stone',(.47,.25,.08),.6)
sand=mat('Golden sand',(.76,.46,.15),.65);sandPale=mat('Pale blown sand',(.91,.66,.28),.53)
sandOn=mat('Bright vortex heart',(.96,.51,.058),.3,0,.62);sandOff=mat('Quiet sand core',(.47,.26,.085),.6)
shell=mat('Coral rose exterior',(.64,.28,.20),.47);shellLine=mat('Shell ivory rib',(.84,.53,.37),.42)
inside=mat('Mother of pearl',(.89,.73,.56),.32,.16);pearl=mat('Lustrous sea pearl',(.90,.86,.69),.19,.18)
pearlGlow=mat('Pearl ivory glow',(.95,.90,.78),.26,.11,.12)
def gem(c,n,loc,scale,m):
 return sphere(c,n,loc,scale,m,True)
def frame(c,m,edge,z=.10):
 for x in (-.88,.88):
  cube(c,'Rounded side rail',(x,0,z),(.17,1.88,.19),m,.065)
 for y in (-.88,.88):
  cube(c,'Rounded horizontal rail',(0,y,z),(1.88,.17,.19),m,.065)
 for x in (-.84,.84):
  for y in (-.84,.84):
   cube(c,'Reinforced corner',(x,y,z+.03),(.31,.31,.24),edge,.08)
# Low open frame under the chip, actual open center. Capture frame high jaws on the corners.
for stage in (0,1,2):
 c=collection(f'magicTrap-{stage}')
 frame(c,jade,bronze,.10)
 for x in (-1,1):
  for y in (-1,1):
   sign=Vector((x,y,0)).normalized()
   gem(c,'Corner jade rune',(x*.82,y*.82,.25),(.105,.105,.072),light if stage==2 else gold)
   if stage==2:
    cube(c,'Raised claw pedestal',(x*.79,y*.79,.45),(.25,.25,.54),bronze,.07)
    rod(c,'Inward curved clamp',(x*.79,y*.79,.69),(x*.56,y*.56,.89),.12,gold)
    gem(c,'Rounded gripping jaw',(x*.54,y*.54,.89),(.16,.16,.125),jade)
   elif stage==1:
    o=cube(c,'Folded clamp',(x*.74,y*.74,.23),(.35,.16,.17),gold,.06,math.atan2(-y,-x))
   else:
    o=cube(c,'Released clamp',(x*1.0,y*1.0,.18),(.29,.13,.12),gold,.045,math.atan2(y,x))
# Frozen special overlay leaves center fully readable. Actual icy corner crystals.
c=collection('freeze-1')
frame(c,ice,iceLight,.10)
for x in (-1,1):
 for y in (-1,1):
  gem(c,'Angular ice chunk',(x*.81,y*.81,.30),(.21,.20,.34),ice)
  gem(c,'Snow-white crystal tip',(x*.82,y*.82,.47),(.11,.11,.16),iceLight)
  rod(c,'Ice ridge',(x*.81,y*.81,.18),(x*.61,y*.61,.52),.057,iceLight)
# Two visually distinct warning breadcrumbs, flat below chip.
for name,m,e in [('frostWarning',ice,iceOn),('vortexWarning',sandStone,sandOn)]:
 c=collection(name+'-1')
 frame(c,m,e,.035)
 for x,y in [(.78,0),(-.78,0),(0,.78),(0,-.78)]:
  gem(c,'Warning direction marker',(x,y,.14),(.13,.13,.08),e)
# Totem has two removable ice armor blocks, luminous core on warning stage.
for phase in ('warning','cooldown'):
 for hp in (1,2):
  c=collection('frostTotem-'+('cooldown-' if phase=='cooldown' else '')+str(hp))
  cube(c,'Heavy frost-carved plinth',(0,0,.15),(1.75,1.72,.28),stone,.14)
  cube(c,'Ice rim',(0,0,.34),(1.53,1.48,.13),ice,.05)
  cube(c,'Snow-carved pillar',(0,0,.82),(.96,.92,1.06),stone,.14)
  gem(c,'Core faceted frost crystal',(0,0,1.43),(.50,.48,.55),iceOn if phase=='warning' else iceOff)
  for i,x in enumerate((-.48,.48)):
   cube(c,'Inset armor socket',(x,-.41,.72),(.36,.23,.55),recess,.065)
   if i<hp:
    gem(c,'Detachable icy shield',(x,-.53,.76),(.28,.19,.43),iceLight)
  for a in range(4):
   t=math.pi*a/2
   rod(c,'Frost sigil',(math.cos(t)*.42,math.sin(t)*.42,1.15),(math.cos(t+.22)*.63,math.sin(t+.22)*.63,1.33),.065,ice)
# Spiral sand channel, raised ancient basin, removable stone anchors.
for phase in ('warning','cooldown'):
 for hp in (1,2):
  c=collection('sandVortex-'+('cooldown-' if phase=='cooldown' else '')+str(hp))
  cube(c,'Carved square sandstone foundation',(0,0,.15),(1.87,1.87,.27),sandStone,.15)
  sphere(c,'Raised sandy basin',(0,0,.37),(.78,.78,.20),sand)
  ring(c,'Rounded basin rim',(0,0,.49),.81,.10,gold)
  pts=[]
  for j in range(101):
   t=j/100;r=.72*(1-t)+.055
   a=t*math.pi*4.7;pts.append((r*math.cos(a),r*math.sin(a),.53+.16*t))
  curve(c,'Spiral sand channel',pts,.074,sandPale if phase=='warning' else sandOff)
  gem(c,'Vortex glowing eye',(0,0,.61),(.17,.17,.10),sandOn if phase=='warning' else sandOff)
  for i,x in enumerate((-.65,.65)):
   cube(c,'Stone anchor recess',(x,-.68,.28),(.34,.27,.24),recess,.06)
   if i<hp:cube(c,'Detachable sand anchor',(x,-.69,.39),(.33,.22,.40),gold,.07)
  for i in range(24):
   a=random.uniform(0,math.tau);r=random.uniform(.45,.73)
   gem(c,'Wind swept grain',(r*math.cos(a),r*math.sin(a),.52),(.028,.028,.018),sandPale)
# Original scalloped clam geometry. Shared fan radius, cupped bottom and a hinged upper valve.
def valve(c,n,z,upper=False,opened=False):
 verts=[];midx=[];steps=32;rings=8
 # rear hinge (-ish y) to curved lobed rim
 for j in range(rings+1):
  u=j/rings
  for i in range(steps+1):
   t=i/steps;angle=math.pi*(t-.5)*1.14
   scallop=1+.038*math.cos(t*math.pi*14)
   x=.93*u*math.sin(angle)*scallop
   y=.63-u*(.11+1.20*math.cos(angle))
   h=.18*math.sin(math.pi*u)+.14*(1-u)
   zz=z+(h if upper else -h)+.045*math.cos(t*math.pi*14)*u
   if upper and opened:
    pivot=Vector((0,.63,z));pt=pivot+Matrix.Rotation(-1.0,3,'X')@(Vector((x,y,zz))-pivot);x,y,zz=pt
   verts.append((x,y,zz))
 faces=[]
 for j in range(rings):
  for i in range(steps):
   a=j*(steps+1)+i;faces.append((a,a+1,a+steps+2,a+steps+1))
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new(n,mesh);c.objects.link(obj);obj.data.materials.append(shell if upper else inside)
 sol=obj.modifiers.new('Shell thickness','SOLIDIFY');sol.thickness=.10
 bev=obj.modifiers.new('Rounded lip','BEVEL');bev.width=.025;bev.segments=3
 for f in mesh.polygons:f.use_smooth=True
 # fan ribs trace the same valve surface
 if upper:
  for i in range(1,14):
   t=i/14;angle=math.pi*(t-.5)*1.14;pts=[]
   for j in range(1,10):
    u=j/9;sc=1+.038*math.cos(t*math.pi*14)
    x=.93*u*math.sin(angle)*sc;y=.63-u*(.11+1.20*math.cos(angle));zz=z+.18*math.sin(math.pi*u)+.14*(1-u)+.045*math.cos(t*math.pi*14)*u+.035
    p=Vector((x,y,zz))
    if opened:
     pivot=Vector((0,.63,z));p=pivot+Matrix.Rotation(-1.0,3,'X')@(p-pivot)
    pts.append(tuple(p))
   curve(c,'Natural raised clam rib',pts,.025,shellLine)
for hp in (2,1):
 c=collection('pearlShell-'+str(hp));valve(c,'Lower scalloped shell',.49)
 # outer lip accent and pearl only when open
 if hp==1:
  sphere(c,'Pearl in open shell',(0,-.22,.68),(.30,.30,.30),pearl)
 valve(c,'Upper scalloped shell',.58,True,hp==1)
c=collection('pearlShell-0')
sphere(c,'Collected pearl',(0,0,.65),(.53,.53,.53),pearlGlow)
# consistent pose and registered camera.
cam.data.ortho_scale=3.55
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2512.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
