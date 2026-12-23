"""Original AC.25.09 physical meshes, transparent fixed-camera sprites, no reference art."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]; os.makedirs(out, exist_ok=True)
random.seed(2509)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=192;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.world=bpy.data.worlds.new('Warm studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.14,.18,.22,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.42
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-5.0,6.7));cam=bpy.context.object;look(cam,(0,0,.30));cam.data.type='ORTHO';cam.data.ortho_scale=2.92;s.camera=cam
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
# Profiles preserve readable top silhouette at tiny cell sizes.
for hp in (1,2,3):
 c=collection(f'crate-{hp}')
 cube(c,'Cedar box body',(0,0,.46),(1.76,1.76,.88),dark,.09)
 for i in range(4):
  x=-.66+.44*i
  cube(c,'Lid plank '+str(i),(x,0,.91),(.418,1.71,.14),wood[i],.035)
  cube(c,'Front plank '+str(i),(x,-.875,.46),(.414,.12,.83),wood[i],.032)
  cube(c,'Side plank '+str(i),(.875,x,.46),(.12,.414,.83),wood[(i+1)%4],.032)
 for x in (-.72,.72):
  cube(c,'Corner post',(x,-.91,.48),(.19,.17,.94),wood[2],.04)
 for y in (-.75,.75):
  cube(c,'Lid rim',(0,y,1.0),(1.86,.16,.15),wood[2],.035)
 if hp>=2:
  for y in (-.43,.43):cube(c,'Reinforcing cross plank',(0,y,1.07),(1.82,.24,.16),wood[2],.035)
 if hp>=3:
  for x in (-.69,.69):
   for y in (-.70,.70):
    cube(c,'Metal protector',(x,y,1.13),(.29,.29,.11),metal,.045)
    sphere(c,'Brass nail',(x,y,1.21),(.075,.075,.04),brass)
# Water and moss stay below moving chips.
c=collection('magicWater-1');cube(c,'Deep pool rim',(0,0,.015),(2.03,2.03,.15),aquaDark,.15)
cube(c,'Clear smooth shallow surface',(0,0,.075),(1.94,1.94,.105),aqua,.14)
for x,y,r in [(-.61,.58,.18),(.56,-.63,.23),(.63,.57,.13)]:
 ring(c,'Soft ripples',(x,y,.15),r,.022,foam)
for hp in (1,2):
 c=collection(f'moss-{hp}');cube(c,'Soft organic earth',(0,0,.015),(1.99,1.99,.19),ground,.17)
 for i in range(44 if hp==2 else 20):
  side=i%4;t=random.uniform(-.80,.80);d=random.uniform(.7,.89)
  x,y=((t,d),(d,t),(t,-d),(-d,t))[side]
  sphere(c,'Moss cushion',(x,y,.15+random.uniform(0,.08)),(.15+random.random()*.12,.13+random.random()*.11,.10+random.random()*.10),green[i%4])
 for x,y in ((-.78,.80),(.82,-.76)):
  for k in range(3):sphere(c,'Fresh leaf',(x+.09*k,y-.07*k,.32),(.11,.19,.055),green[2])
# Frosted perimeter; actual chip remains visible through the open center.
for hp in (1,2):
 c=collection(f'iceV2-{hp}')
 for axis in (0,1):
  for sign in (-1,1):
   loc=(sign*.89,0,.24) if axis==0 else (0,sign*.89,.24)
   dim=(.26,1.95,.40) if axis==0 else (1.77,.26,.40)
   cube(c,'Frost frame',loc,dim,iceA,.10)
 for x,y in [(-.88,-.88),(.88,-.88),(-.88,.88),(.88,.88)]:
  sphere(c,'Angular crystal corner',(x,y,.40),(.24,.24,.28 if hp==2 else .15),iceB,True)
 for i in range(6 if hp==2 else 3):
  x=-.70+(i%3)*.65;y=.89 if i%2 else -.89
  rod(c,'Fine frost fissure',(x,y-.10,.46),(x+.10,y+.10,.45),.018,iceC)
# Three visible charge sockets imply the altar's behavior without explanatory text.
for charge in (0,1,2,3):
 c=collection(f'ancientAltar-{charge}')
 cube(c,'Stone plinth',(0,0,.14),(1.94,1.91,.26),sandDark,.14)
 cube(c,'Stepped base',(0,0,.38),(1.78,1.71,.30),sand,.12)
 cube(c,'Weathered pedestal',(0,.02,.72),(1.50,1.46,.68),sand,.13)
 cube(c,'Top ceremonial slab',(0,0,1.09),(1.91,1.81,.25),sandLight,.13)
 for x in (-.49,0,.49):
  cube(c,'Jade inlay',(x,-.78,.68),(.19,.05,.37),stoneTeal,.035)
  ring(c,'Recessed socket',(x,-.47,1.242),.185,.048,sandDark)
 for i,x in enumerate((-.49,0,.49)):
  sphere(c,'Charge gemstone' if i<charge else 'Unlit hollow',(x,-.47,1.25),(.145,.145,.12 if i<charge else .03),gem if i<charge else sandDark,True)
 sphere(c,'Carved compass relic',(0,.36,1.25),(.38,.29,.12),stoneTeal,True)
 for x in (-.65,.65):cube(c,'Copper corner accent',(x,.63,1.245),(.29,.18,.08),brass,.04)
c=collection('relic-1')
ring(c,'Gilded artifact rim',(0,0,.23),.52,.13,brass)
sphere(c,'Rare aquamarine relic',(0,0,.41),(.52,.52,.38),gem,True)
for i in range(4):
 a=i*math.pi/2
 sphere(c,'Engraved setting',(math.cos(a)*.58,math.sin(a)*.58,.33),(.14,.14,.13),sandLight,True)
# Save editable mesh source with each item/stage in a separate named collection.
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2509.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
