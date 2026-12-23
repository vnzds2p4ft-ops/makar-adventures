"""Original AC.25.10 colored and layered obstacle meshes, transparent fixed-camera sprites, no reference art."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]; os.makedirs(out, exist_ok=True)
random.seed(2510)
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
stone=mat('Basalt jade',(.07,.24,.20),.58);stoneTop=mat('Sea-worn teal stone',(.12,.38,.30),.49);gold=mat('Antique expedition brass',(.78,.43,.12),.35,.58)
shadow=mat('Inset dark jade',(.028,.065,.056),.55)
charge=mat('Living turquoise',(.045,.95,.67),.23,.10,.8)
egg=mat('Warm ivory eggshell',(.81,.66,.40),.49);eggTip=mat('Eggshell ochre spots',(.59,.31,.13),.56);crack=mat('Dark eggshell fissure',(.19,.085,.026),.56)
dino=mat('Young dinosaur green',(.24,.57,.11),.48);dinoLight=mat('Dinosaur muzzle',(.62,.76,.24),.51)
eye=mat('Dark warm eyes',(.025,.015,.009),.32);eyeShine=mat('Soft eye reflection',(.95,.91,.77),.2)
shell=mat('Tortoise olive shell',(.12,.29,.075),.52);plate=mat('Amber carapace plates',(.62,.36,.10),.42);skin=mat('Tortoise jade skin',(.24,.47,.13),.53);belly=mat('Tortoise pale belly',(.66,.63,.25),.6)
coco=mat('Coconut dark shell',(.25,.09,.026),.64);fiber=mat('Coconut husk ochre',(.55,.28,.085),.64);fiberDark=mat('Coconut fiber warm brown',(.36,.15,.047),.7);flesh=mat('Coconut fresh white flesh',(.86,.81,.65),.5)
# rounded stone idol, 3 luminous sockets and a clear central emitter
for stage in range(4):
 c=collection(f'rayIdol-{stage}')
 cube(c,'Carved basalt pedestal',(0,0,.17),(1.76,1.60,.30),stone,.13)
 cube(c,'Gold rim',(0,0,.34),(1.62,1.46,.13),gold,.065)
 cube(c,'Jade carved head',(0,.06,.85),(1.47,1.36,.94),stoneTop,.18)
 cube(c,'Brow',(0,-.62,1.08),(1.40,.24,.18),stone,.07)
 for x in (-.38,.38):
  cube(c,'Carved eye socket',(x,-.73,.87),(.34,.12,.25),shadow,.08)
  sphere(c,'Idol luminous eye',(x,-.81,.87),(.113,.045,.073),charge if stage==3 else gold,True)
 cube(c,'Carved nose',(0,-.75,.69),(.25,.26,.37),stone,.06)
 cube(c,'Emitting mouth',(0,-.72,.46),(.62,.18,.14),shadow,.065)
 sphere(c,'Ray core',(0,-.82,.46),(.20,.05,.055),charge if stage==3 else shadow)
 for i,x in enumerate((-.48,0,.48)):
  ring(c,'Charge socket',(x,.03,1.35),.16,.05,gold)
  sphere(c,'Charge light' if i<stage else 'Empty charge seat',(x,.03,1.36),(.12,.12,.092 if i<stage else .025),charge if i<stage else shadow,True)
# rounded egg with spots and progressive physical fissures
def ellipsoid(theta,z):
 r=math.sqrt(max(0,1-z*z));return Vector((.74*r*math.cos(theta),.64*r*math.sin(theta),.87+.84*z))
def egg_shell(c,n,opening=False):
 o=sphere(c,n,(0,0,.87),(.74,.64,.84),egg)
 # Spots on upper front surface, anchored to the ellipsoid
 for theta,z,k in [(-1.10,.39,.09),(-1.96,.03,.08),(-.62,-.16,.065),(-2.3,.49,.055),(-1.48,.67,.07)]:
  p=ellipsoid(theta,z);q=sphere(c,'Egg mottling',tuple(p), (k,k,.025),eggTip)
  norm=Vector((p.x/.74**2,p.y/.64**2,(p.z-.87)/.84**2));q.rotation_euler=norm.to_track_quat('Z','Y').to_euler()
 if opening: o.hide_render=True
 return o
def fissure(c,path):
 pts=[tuple(ellipsoid(t,z)+Vector((math.cos(t),math.sin(t),z))*.018) for t,z in path]
 curve(c,'Growing shell fracture',pts,.028,crack)
for hp in (3,2,1):
 c=collection(f'dinoEgg-{hp}');egg_shell(c,'Ivory speckled egg')
 if hp<=2:fissure(c,[(-2.25,.28),(-1.98,.43),(-1.74,.18),(-1.53,.34),(-1.27,.07),(-1.03,.22)])
 if hp==1:
  fissure(c,[(-1.74,.18),(-1.67,-.10),(-1.94,-.33),(-1.88,-.58)])
  fissure(c,[(-1.27,.07),(-.95,-.16),(-1.12,-.40),(-.82,-.58)])
  fissure(c,[(-1.98,.43),(-2.05,.65),(-1.76,.81)])
# hatching state: low broken shell cup, tiny original hatchling
def cup(c,n,rx,ry,base,top,m,segments=28):
 verts=[(0,0,base)]
 for rad,z in [(.65,base+.07),(1,top)]:
  for i in range(segments):
   a=math.tau*i/segments;verts.append((rx*rad*math.cos(a),ry*rad*math.sin(a),z+(.07*(i%2) if rad==1 else 0)))
 faces=[]
 for i in range(segments):
  j=(i+1)%segments;faces.extend([(0,1+j,1+i),(1+i,1+j,1+segments+j,1+segments+i)])
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(n,mesh);c.objects.link(o);o.data.materials.append(m)
 sol=o.modifiers.new('Shell thickness','SOLIDIFY');sol.thickness=.065
 bev=o.modifiers.new('Rounded broken rim','BEVEL');bev.width=.025;bev.segments=3
 return o
c=collection('dinoEgg-0');cup(c,'Broken lower shell',.76,.66,.015,.58,egg)
sphere(c,'Hatchling body',(0,.12,.67),(.37,.34,.48),dino)
sphere(c,'Hatchling rounded head',(0,-.10,1.24),(.48,.39,.40),dino)
sphere(c,'Soft round muzzle',(0,-.42,1.12),(.34,.23,.20),dinoLight)
for x in (-.24,.24):
 sphere(c,'Hatchling eye',(x,-.39,1.31),(.105,.11,.13),eye)
 sphere(c,'Eye shine',(x-.025,-.48,1.36),(.032,.022,.037),eyeShine)
 sphere(c,'Small paw',(x,-.38,.68),(.14,.15,.12),dinoLight)
for i in range(3):sphere(c,'Small rounded crown ridge',(0,.23-i*.19,1.55-i*.02),(.09,.10,.07),dinoLight)
# Coconut — husk, hard shell, cracked exposed flesh, opened halves
for hp in (3,2,1):
 c=collection(f'coconut-{hp}')
 sphere(c,'Rounded coconut body',(0,0,.73),(.79,.76,.71),fiber if hp==3 else coco)
 if hp==3:
  for i in range(30):
   t=math.tau*i/30
   pts=[]
   for k in range(12):
    z=-.78+1.55*k/11;r=math.sqrt(1-z*z);a=t+.04*math.sin(k*.75+i)
    pts.append(((.80+.009)*r*math.cos(a),(.77+.01)*r*math.sin(a),.73+.72*z))
   curve(c,'Longitudinal husk fibre',pts,.018,fiberDark if i%3 else gold)
 else:
  for i in range(19):
   t=random.uniform(0,math.tau);z=random.uniform(-.7,.84);r=math.sqrt(1-z*z)
   p=(.80*r*math.cos(t),.77*r*math.sin(t),.73+.71*z)
   sphere(c,'Textured shell fleck',p,(.027,.027,.017),fiberDark,True)
 for x,y in [(-.19,-.22),(.19,-.22),(0,.02)]:
  sphere(c,'Coconut eye',(x,y,1.39),(.092,.085,.032),crack)
 if hp==1:
  for seg in [[(-1.95,-.45),(-1.72,-.24),(-1.83,-.02),(-1.51,.14),(-1.64,.36),(-1.43,.58)],[(-1.83,-.02),(-2.08,.03),(-2.20,.24)],[(-1.51,.14),(-1.22,.03),(-1.12,-.24)]]:
   pts=[]
   for (a,z),(b,w) in zip(seg,seg[1:]):
    for k in range(5):
     u=k/5;t=a+(b-a)*u;v=z+(w-z)*u;r=math.sqrt(1-v*v)
     pts.append((.80*r*math.cos(t),.77*r*math.sin(t)-.012,.73+.72*v))
   curve(c,'Exposed branching coconut fissure',pts,.038,flesh)
c=collection('coconut-0')
for sign in (-1,1):
 x=sign*.43
 o=cup(c,'Opened coconut cup',.43,.58,.08,.45,coco);o.location.x=x
 o=sphere(c,'Fresh coconut flesh',(x,0,.44),(.39,.54,.095),flesh)
 o=sphere(c,'Coconut hollow',(x,0,.51),(.26,.39,.035),fiberDark)
# Turtle facing four exact directions, three removable protective scutes.
# Right is canonical; each body part rotates around root.
for direction,angle in [('right',0),('up',math.pi/2),('left',math.pi),('down',-math.pi/2)]:
 for hp in (3,2,1,0):
  c=collection(f'turtle-{direction}-{hp}')
  sphere(c,'Rounded belly',(0,0,.31),(.73,.57,.26),belly)
  sphere(c,'Domed shell',(0,0,.57),(.76,.60,.45),shell)
  for x,y in [(-.49,-.43),(.47,-.43),(-.49,.43),(.47,.43)]:
   sphere(c,'Turtle foot',(x,y,.17),(.23,.20,.15),skin)
  sphere(c,'Forward neck',(.65,0,.36),(.30,.27,.22),skin)
  sphere(c,'Turtle head',(.91,0,.42),(.32,.28,.25),skin)
  for y in (-.24,.24):
   sphere(c,'Turtle eye',(.97,y,.49),(.078,.053,.086),eye)
   sphere(c,'Turtle eye catchlight',(1.00,y+(-.032 if y<0 else .032),.52),(.022,.016,.023),eyeShine)
  sphere(c,'Short tail',(-.77,0,.24),(.23,.11,.095),skin)
  # Distinct amber shell armor pads over dark olive carapace, one lost per hit.
  for i,(x,y,z) in enumerate([(-.35,0,.95),(.07,0,1.015),(.43,0,.92)]):
   o=sphere(c,'Empty shell scute seat',(x,y,z-.035),(.19,.25,.04),shadow,True)
   if i<hp:sphere(c,'Removable amber scute',(x,y,z),(.195,.255,.091),plate,True)
  for k,y in enumerate((-.38,.38)):
   sphere(c,'Permanent side shell scute',(0,y,.78),(.29,.13,.095),skin,True)
  rot=Matrix.Rotation(angle,3,'Z')
  for o in c.objects:
   o.location=rot@o.location;o.rotation_euler=(rot@o.rotation_euler.to_matrix()).to_euler()
# one locked camera, transparent frames, consistent registration
cam.data.ortho_scale=3.55
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2511.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
