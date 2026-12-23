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

palette={
 'coral':(.82,.045,.09),
 'aqua':(.018,.59,.76),
 'leaf':(.12,.51,.035),
 'gold':(.96,.55,.025),
}
colorM={n:mat('Facet '+n,c,.24,.12,.14) for n,c in palette.items()}
glowingM={n:mat('Charged facet '+n,c,.22,.12,.65) for n,c in palette.items()}
chestWood=mat('Deep explorer walnut',(.25,.09,.026),.58)
chestEdge=mat('Chest edge polished wood',(.39,.16,.046),.45)
chestGold=mat('Chest worn gilding',(.80,.45,.095),.31,.56)
socket=mat('Empty dark bronze recess',(.16,.115,.055),.6)
ceramic=mat('Terracotta body',(.57,.19,.063),.53)
ceramicLight=mat('Glazed clay stripe',(.86,.37,.13),.42)
wax=mat('Deep red terracotta seals',(.58,.075,.026),.51)
sandM=[mat('Granular golden sand '+str(i),c,.83) for i,c in enumerate([(.68,.43,.18),(.82,.57,.27),(.91,.68,.36),(.56,.32,.12)])]
def curve(c,n,points,width,m):
 d=bpy.data.curves.new(n,'CURVE');d.dimensions='3D';d.bevel_depth=width;d.bevel_resolution=4;spline=d.splines.new('POLY');spline.points.add(len(points)-1)
 for point,xyz in zip(spline.points,points):point.co=(*xyz,1)
 obj=bpy.data.objects.new(n,d);c.objects.link(obj);obj.data.materials.append(m);return obj
def lathe(c,n,rings,m,segments=48):
 verts=[];faces=[]
 for z,r in rings:
  for i in range(segments):
   a=2*math.pi*i/segments;verts.append((r*math.cos(a),r*math.sin(a),z))
 for j in range(len(rings)-1):
  for i in range(segments):
   a=j*segments+i;b=j*segments+(i+1)%segments;faces.append((a,b,b+segments,a+segments))
 faces.append(tuple(reversed(range(segments))));faces.append(tuple(range((len(rings)-1)*segments,len(rings)*segments)))
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new(n,mesh);c.objects.link(obj);obj.data.materials.append(m)
 for p in mesh.polygons:p.use_smooth=len(p.vertices)==4
 return obj
def gemShape(c,n,x,y,z,r,h,m):
 pts=[(x+r*math.cos(2*math.pi*i/6),y+r*math.sin(2*math.pi*i/6),z) for i in range(6)]
 pts += [(x+r*.77*math.cos(2*math.pi*i/6),y+r*.77*math.sin(2*math.pi*i/6),z+h*.60) for i in range(6)]
 pts += [(x,y,z+h),(x,y,z-.22)]
 f=[]
 for i in range(6):
  j=(i+1)%6;f.extend([(i,j,j+6,i+6),(i+6,j+6,12),(i,13,j)])
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(pts,[],f);mesh.update()
 obj=bpy.data.objects.new(n,mesh);c.objects.link(obj);obj.data.materials.append(m);return obj
for color,m in colorM.items():
 for hp in (3,2,1,0):
  c=collection(f'gemChest-{color}-{hp}')
  cube(c,'Chest lower body',(0,0,.43),(1.76,1.60,.80),chestWood,.14)
  cube(c,'Raised front panel',(0,-.81,.45),(1.52,.10,.56),chestEdge,.065)
  for x in (-.67,.67):
   cube(c,'Gilded side band',(x,0,.45),(.20,1.67,.87),chestGold,.055)
   cube(c,'Copper foot',(x,-.58,.04),(.32,.36,.15),metal,.04)
  cube(c,'Lock housing',(0,-.89,.65),(.36,.17,.33),chestGold,.07)
  sphere(c,'Lock recess',(0,-.99,.65),(.075,.035,.095),socket,True)
  # A rounded raised lid with three shallow gems, each charge fills exactly one socket.
  lid=cube(c,'Rounded chest lid',(0,.02,.97),(1.85,1.69,.34),chestEdge,.17)
  lidParts=[lid]
  for x in (-.68,.68):lidParts.append(cube(c,'Lid metal band',(x,.02,1.04),(.21,1.71,.24),chestGold,.05))
  for i,x in enumerate((-.43,0,.43)):
   lidParts.append(ring(c,'Gem socket',(x,-.34,1.15),.16,.053,chestGold))
   lidParts.append(sphere(c,'Filled socket' if i<3-hp else 'Empty socket',(x,-.34,1.17),(.127,.127,.10 if i<3-hp else .032),m if i<3-hp else socket,True))
  if hp==0:
   # Open around the rear hinge; keep all lid-mounted parts together.
   import mathutils
   pivot=Vector((0,.86,.85));rot=mathutils.Matrix.Rotation(-.92,4,'X')
   for o in lidParts:
    o.location=pivot+rot.to_3x3()@(o.location-pivot)
    o.rotation_euler=(rot.to_3x3()@o.rotation_euler.to_matrix()).to_euler()
   for x,y in ((-.48,-.32),(0,-.42),(.48,-.28),(0,.30)):
    gemShape(c,'Reward bright jewel',x,y,.82,.20,.28,glowingM[color])
  else:
   # Matching chip icon is overlaid in UI on this clear gold emblem seat.
   ring(c,'Required chip medallion',(0,.38,1.15),.24,.044,chestGold)
 for charge in (0,1,2,3):
  c=collection(f'magicCrystal-{color}-{charge}')
  cube(c,'Weathered pedestal base',(0,0,.13),(1.80,1.73,.22),sandDark,.15)
  cube(c,'Carved gilded mount',(0,0,.33),(1.59,1.51,.26),chestGold,.12)
  gemShape(c,'Main six-facet crystal',0,.10,.50,.60,.96,m if charge<3 else glowingM[color])
  for x,y in ((-.54,.37),(.55,.37)):
    gemShape(c,'Small crystal shard',x,y,.46,.23,.58,m)
  for i,x in enumerate((-.47,0,.47)):
   ring(c,'Three charge sockets',(x,-.56,.48),.16,.048,chestGold)
   sphere(c,'Crystal charge' if i<charge else 'Unlit socket',(x,-.56,.52),(.12,.12,.095 if i<charge else .03),glowingM[color] if i<charge else socket,True)
  # Medallion seat for required-chip silhouette, positioned at lower front.
  ring(c,'Required chip medallion',(0,-.81,.25),.22,.04,chestGold)
for hp in (1,2,3):
 c=collection(f'sealedAmphora-{hp}')
 lathe(c,'Curved terracotta vessel',[(.04,.35),(.16,.52),(.36,.70),(.72,.73),(.99,.59),(1.17,.38),(1.35,.26),(1.43,.34),(1.55,.34)],ceramic)
 for z,r in [(.17,.52),(.62,.75),(1.46,.36)]:ring(c,'Glazed band',(0,0,z),r,.055,ceramicLight)
 for sign in (-1,1):
  pts=[(sign*(.36+.38*math.sin(t*math.pi)),0,1.35-.62*t) for t in [i/18 for i in range(19)]]
  curve(c,'Rounded loop handle',pts,.082,ceramicLight)
 cube(c,'Clay stopper',(0,0,1.6),(.62,.58,.12),sandDark,.10)
 # Seals sit clearly on the front of the belly, each hit removes one seal.
 for i,(x,z) in enumerate([(-.34,.85),(.34,.85),(0,1.15)][:hp]):
  sphere(c,'Sealing clay disc',(x,-.65 if i<2 else -.38,z),(.225,.115,.225),wax)
  sphere(c,'Stamped seal sign',(x,-.76 if i<2 else -.49,z),(.115,.035,.115),chestGold,True)
for hp in (1,2):
 c=collection(f'sand-{hp}')
 cube(c,'Soft golden sand base',(0,0,.02),(1.98,1.96,.15),sandM[0],.16)
 for i in range(16 if hp==1 else 35):
  side=i%4;v=random.uniform(-.79,.79);d=random.uniform(.69,.91);x,y=[(v,d),(d,v),(v,-d),(-d,v)][side]
  sphere(c,'Rounded sandy drift',(x,y,.095+random.random()*.025),(.17+random.random()*.15,.13+random.random()*.14,.025+random.random()*.025),sandM[i%4])
 for i in range(16):
  x,y=[random.uniform(-.82,.82) for _ in range(2)]
  sphere(c,'Tiny grain',(x,y,.11),(.03,.027,.025),sandM[i%4])
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2510.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
