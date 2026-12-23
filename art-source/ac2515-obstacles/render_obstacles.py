"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.15."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2515)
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
bronze=mat('Weathered bronze',(.48,.25,.07),.42,.42)
gold=mat('Warm gold',(.94,.57,.13),.38,.35)
dark=mat('Dark carved sockets',(.035,.052,.06),.65)
jade=mat('Ancient blue jade',(.045,.27,.29),.47)
stone=mat('Sandstone blue grey',(.25,.38,.42),.64)
aqua=mat('Sea glass turquoise',(.035,.72,.62),.31,.1,.12)
lit=mat('Charged turquoise',(.12,1,.8),.25,.06,.7)
purple=mat('Storm amethyst',(.26,.12,.75),.27,.10)
violet=mat('Charged amethyst',(.57,.31,1),.24,.04,.65)
amber=mat('Shock energy',(.99,.52,.09),.30,.05,.35)
cream=mat('Bird ivory',(.96,.79,.44),.51)
blue=mat('Bird sea blue',(.035,.39,.65),.40)
navy=mat('Bird deep blue',(.025,.12,.26),.46)
eye=mat('Bird eye',(.015,.022,.03),.20)
coral=mat('Coral ruby',(.88,.19,.16),.33,.08)
colors=[coral,aqua,amber]
def base(c):
 box(c,'Carved stone plinth',(0,0,.14),(1.72,1.59,.25),stone,.12)
 box(c,'Jade inset',(0,0,.30),(1.48,1.36,.12),jade,.07)
def sockets(c,stage,energy):
 for i,x in enumerate([-.51,0,.51]):
  ball(c,'Carved indicator recess',(x,-.66,.38),(.16,.12,.10),dark)
  ball(c,'Charge lamp',(x,-.70,.44),(.105,.085,.076),energy if i<stage else bronze,True)
def bird(c,fly):
 z=.78 if fly else .99
 ball(c,'Blue feather body',(0,.04,z),(.37,.39,.45),blue)
 ball(c,'Cream breast',(0,-.29,z-.015),(.28,.16,.33),cream)
 ball(c,'Round head',(0,-.09,z+.43),(.35,.33,.32),blue)
 for x in (-.18,.18):
  ball(c,'Eye surround',(x,-.37,z+.47),(.115,.067,.116),cream)
  ball(c,'Glossy eye',(x,-.423,z+.47),(.062,.035,.067),eye)
  ball(c,'Eye catchlight',(x-.018,-.449,z+.495),(.019,.012,.020),cream)
 ball(c,'Golden beak',(0,-.43,z+.32),(.12,.21,.09),gold,True)
 for side in [-1,1]:
  for j in range(4):
   if fly:
    x=side*(.38+j*.15);y=.06+j*.08;zz=z+.10-j*.04
    o=ball(c,'Outstretched flying feather',(x,y,zz),(.30,.13,.095),blue if j%2==0 else navy);o.rotation_euler.z=side*.37
   else:
    o=ball(c,'Folded wing feather',(side*(.29+j*.028),.06+j*.052,z-.02-j*.067),(.14,.30,.20),blue if j%2==0 else navy);o.rotation_euler.x=.38
 for j in range(3):
  o=ball(c,'Tail feather',((j-1)*.12,.40,z-.28),(.10,.39,.09),navy);o.rotation_euler.z=(j-1)*.18
 for side in [-1,1]:
  ball(c,'Small golden claw',(side*.17,-.13,z-.46),(.12,.16,.065),gold)
for stage in range(4):
 c=collection('seekerBird-'+str(stage));base(c)
 ball(c,'Bird perch',(0,.13,.47),(.60,.42,.13),bronze);bird(c,False);sockets(c,stage,lit)
 c=collection('stormCrystal-'+str(stage));base(c)
 for x,y,z,scale in [(0,.06,.97,(.47,.40,.72)),(-.39,.12,.61,(.22,.21,.37)),(.38,.15,.60,(.23,.22,.39))]:
  ball(c,'Faceted storm gemstone',(x,y,z),scale,violet if stage==3 else purple,True)
 line(c,'Lightning bolt',[(.15,-.42,1.42),(-.14,-.44,1.08),(.08,-.46,1.08),(-.17,-.47,.68)],.045,lit if stage==3 else gold)
 sockets(c,stage,violet)
 c=collection('shockTotem-'+str(stage));base(c)
 box(c,'Engraved shock pillar',(0,.08,.75),(.92,.83,.79),stone,.14)
 ball(c,'Round shock face',(0,-.37,1.03),(.57,.17,.57),jade)
 for rr,m in [(.43,bronze),(.29,amber if stage==3 else gold)]:
  o=ring(c,'Raised concentric wave',(0,-.51,1.03),rr,.044,m);o.rotation_euler.x=math.pi/2
 ball(c,'Energy core',(0,-.55,1.03),(.13,.06,.13),amber)
 sockets(c,stage,amber)
def jewel(c,index,loc,m,r=.13):
 if index==0:return ball(c,'Ruby triangular mark',loc,(r,r,r),m,True)
 if index==1:return ball(c,'Round aqua mark',loc,(r,r,r),m)
 return box(c,'Square amber mark',loc,(r*1.5,r*1.5,r*1.5),m,.035,math.pi/4)
for mask in range(8):
 c=collection('treasury-'+str(mask))
 box(c,'Treasure chest body',(0,0,.42),(1.75,1.35,.75),jade,.16)
 for x in (-.70,.70):box(c,'Gold reinforced chest corners',(x,0,.43),(.17,1.38,.76),gold,.06)
 if mask==7:
  lid=box(c,'Raised open chest lid',(0,.47,1.13),(1.76,1.35,.27),jade,.12);lid.rotation_euler.x=math.radians(52)
  for j in range(6): jewel(c,j%3,((j%3-1)*.4,(j//3-.5)*.38,.80),colors[j%3],.20)
 else:box(c,'Closed domed lid',(0,0,.88),(1.79,1.39,.33),jade,.15)
 for i,x in enumerate((-.47,0,.47)):
  ball(c,'Key socket',(x,-.714,.55),(.18,.10,.18),bronze)
  ball(c,'Dark socket interior',(x,-.80,.55),(.12,.035,.12),dark)
  jewel(c,i,(x,-.85,.55),colors[i] if mask&(1<<i) else stone,.097)
for i in range(3):
 c=collection('treasuryKey-'+str(i))
 # An edge-mounted key preserves the centre of the carrier chip.
 ring(c,'Ground key corner housing',(.65,-.64,.12),.25,.055,bronze)
 jewel(c,i,(.65,-.64,.23),colors[i],.15)
 rod(c,'Key stem',(.65,-.42,.16),(.65,-.05,.16),.075,gold)
 rod(c,'Key tooth',(.65,-.10,.16),(.86,-.10,.16),.062,gold)
 rod(c,'Key second tooth',(.65,-.24,.16),(.82,-.24,.16),.052,gold)
c=collection('seekerFlight-1');bird(c,True)
for name,m in [('stormTarget',violet),('shockTarget',amber)]:
 c=collection(name+'-1')
 for x in [-.9,.9]:
  for y in [-.9,.9]:
   line(c,'Target corner',[(x*.56,y,.10),(x,y,.10),(x,y*.56,.10)],.052,m)
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2515.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
