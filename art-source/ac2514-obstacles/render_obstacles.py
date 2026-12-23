"""Original fixed-camera, registered obstacle meshes for Makar's Adventures AC.25.14."""
import bpy, math, random, os, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
random.seed(2514)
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
bronze=mat('Ancient brushed bronze',(.46,.24,.075),.43,.50)
gold=mat('Warm gold',(.92,.53,.13),.37,.39)
dark=mat('Carved recess',(.043,.07,.061),.63)
jade=mat('Ancient jade',(.035,.29,.23),.48)
turquoise=mat('Sea glass',(.045,.58,.46),.37,.08)
bright=mat('Activated turquoise',(.08,.94,.70),.24,.09,.49)
stone=mat('Slate stone',(.24,.36,.39),.65)
stoneEdge=mat('Slate stone edge',(.40,.50,.50),.58)
wood=mat('Warm rounded cedar',(.35,.13,.038),.63)
wood2=mat('Cedar grain highlight',(.56,.28,.075),.52)
soil=mat('Moss ground',(.10,.19,.04),.75)
green=mat('Dinosaur spring green',(.25,.62,.10),.54)
greenDark=mat('Fern shading',(.09,.30,.056),.55)
belly=mat('Dinosaur warm cream',(.93,.73,.37),.56)
eye=mat('Dinosaur dark eye',(.025,.028,.019),.23)
coral=mat('Apricot dinosaur plates',(.88,.29,.06),.53)
cap=mat('Luminous seafoam mushroom',(.11,.79,.59),.37,0,.32)
capBlue=mat('Luminous blue mushroom',(.10,.54,.82),.41,0,.26)
capOff=mat('Dormant mushroom',(.24,.29,.19),.61)
stem=mat('Pale mushroom stem',(.76,.78,.52),.60)
spore=mat('Glowing cap spots',(.50,.97,.74),.30,0,.32)
def turned(c,n,loc,scale,angle,m):
 o=ball(c,n,loc,scale,m);o.rotation_euler.z=angle;return o
# Rounded stone disc. The inner engraved pointer and spokes rotate 90 degrees each step.
for hp,frame in [(i,0) for i in range(5)]+[(after,frame) for after in range(4) for frame in range(1,6)]:
 c=collection('rotatingDisc-'+str(hp) if frame==0 else 'rotatingDisc-turn-'+str(hp)+'-'+str(frame));angle=-(4-hp-(1-frame/6 if frame else 0))*math.pi/2
 ball(c,'Round sandstone foundation',(0,0,.17),(.96,.96,.17),stone)
 ring(c,'Bronze circular rim',(0,0,.31),.83,.10,bronze)
 ball(c,'Dark inner circular bed',(0,0,.34),(.72,.72,.08),dark)
 if hp or frame:
  ball(c,'Rotating jade plate',(0,0,.46),(.66,.66,.12),jade)
  ring(c,'Raised rotor edge',(0,0,.52),.57,.055,gold)
  for i in range(4):
   t=angle+i*math.pi/2
   rod(c,'Quarter engraved stroke',(math.cos(t)*.13,math.sin(t)*.13,.57),(math.cos(t)*.51,math.sin(t)*.51,.57),.035,bronze)
  a=Vector((math.cos(angle),math.sin(angle),0));b=Vector((-math.sin(angle),math.cos(angle),0));origin=Vector((0,0,.63))
  tip=origin+a*.52;neck=origin+a*.19;tail=origin-a*.28
  line(c,'Central directional arrow',[tuple(tail),tuple(neck),tuple(tip),tuple(neck+b*.16),tuple(tip),tuple(neck-b*.16)],.055,bright)
  ball(c,'Central round bearing',(0,0,.56),(.12,.12,.10),gold)
 else:
  ring(c,'Open disc golden socket',(0,0,.46),.55,.095,bright)
  ball(c,'Unlocked treasure light',(0,0,.45),(.35,.35,.12),bright)
 for i in range(4):
  t=i*math.pi/2+math.pi/4
  x,y=.80*math.cos(t),.80*math.sin(t)
  ball(c,'Quarter progress recess',(x,y,.40),(.13,.13,.07),dark)
  ball(c,'Quarter latch light',(x,y,.46),(.095,.095,.068),bright if i<4-hp-(1 if frame else 0) else gold,True)
# Mushrooms live on the edge of the cell, never hide the ordinary chip in its center.
for hp in range(3):
 c=collection('glowingMushrooms-'+str(hp))
 for i,(x,y) in enumerate([(-.76,-.76),(.76,.76),(.76,-.76),(-.76,.76)]):
  ball(c,'Soft moss bed',(x,y,.08),(.24,.23,.11),soil)
  if hp==0:
   ball(c,'Faded mushroom bud',(x,y,.15),(.09,.08,.045),capOff)
   continue
  count=2 if hp==2 else 1
  for j in range(count):
   xx=x+(j-.45)*.16;yy=y+(j-.30)*.10
   z=.48 if j==0 else .32;r=.18 if j==0 else .12
   rod(c,'Cream stem',(xx,yy,.10),(xx,yy,z),.063,stem)
   ball(c,'Rounded glowing cap',(xx,yy,z+.05),(r,r,r*.42),cap if i%2==0 else capBlue)
   for k in range(4):
    a=k*math.pi/2
    ball(c,'Luminous round spot',(xx+math.cos(a)*r*.51,yy+math.sin(a)*r*.51,z+.05+r*.35),(.029,.029,.014),spore)
# Stylized baby dinosaur: original friendly long tail, rounded face and distinctive apricot plates.
def dinosaur(c,free):
 z=.75 if free else .79
 ball(c,'Rounded baby dinosaur body',(0,.12,z),(.42,.36,.43),green)
 ball(c,'Soft cream belly',(0,-.19,z-.04),(.29,.13,.32),belly)
 ball(c,'Large friendly head',(0,-.10,z+.43),(.38,.36,.35),green)
 ball(c,'Rounded dinosaur snout',(0,-.40,z+.32),(.29,.25,.17),green)
 for i in range(3):
  ball(c,'Apricot dinosaur head ridge',(0,-.03+i*.12,z+.72-i*.02),(.09,.09,.11),coral,True)
 for x in (-.19,.19):
  ball(c,'Round ivory eye patch',(x,-.35,z+.48),(.12,.08,.14),belly)
  ball(c,'Bright black eye',(x,-.412,z+.49),(.056,.041,.071),eye)
  ball(c,'Eye highlight',(x-.016,-.449,z+.514),(.017,.011,.020),belly)
  ball(c,'Nostril',(x*.55,-.62,z+.34),(.032,.018,.025),greenDark)
  ball(c,'Tiny arm',(x*1.75,-.09,z-.04),(.13,.20,.18),green)
  ball(c,'Big foot',(x*1.36,-.11,z-.42),(.18,.25,.15),green)
  for j in (-1,0,1):ball(c,'Tiny rounded claw',(x*1.36+j*.055,-.30,z-.42),(.035,.056,.035),belly)
 for i in range(4):
  yy=.27+i*.14;zz=z+.34-i*.13
  ball(c,'Rounded back plate',(0,yy,zz),(.115,.10,.14),coral,True)
 for i in range(4):
  t=i/3
  ball(c,'Tapering curved tail',(.18+t*.43,.28+t*.36,z-.19+t*.05),(.19*(1-t)+.05,.20*(1-t)+.055,.16*(1-t)+.05),green)
 line(c,'Dinosaur gentle smile',[(-.18,-.56,z+.24),(-.07,-.62,z+.215),(.07,-.62,z+.215),(.18,-.56,z+.24)],.013,greenDark)
for hp in range(4):
 c=collection('dinoCage-'+str(hp));dinosaur(c,hp==0)
 if hp:
  box(c,'Rounded cedar crate base',(0,0,.15),(1.83,1.67,.23),wood,.10)
  for x in (-.82,.82):
   for y in (-.73,.73):
    box(c,'Rounded cage corner post',(x,y,.83),(.14,.14,1.34),wood2,.045)
    ball(c,'Warm bronze post cap',(x,y,1.50),(.10,.10,.075),bronze)
  for y in (-.73,.73):
   rod(c,'Roof warm cedar rail',(-.82,y,1.51),(.82,y,1.51),.064,wood)
  for x in (-.82,.82):
   rod(c,'Roof side rail',(x,-.73,1.51),(x,.73,1.51),.064,wood)
  for x in (-.55,0,.55):
   rod(c,'Rear safe cage bar',(x,.73,.28),(x,.73,1.47),.045,bronze)
  # Each lock bar is visually removed; remaining bars are placed on the frontage edges.
  for i,x in enumerate((-.57,.57,0)):
   if i<hp:
    rod(c,'Removable bronzed cage bar',(x,-.74,.27),(x,-.74,1.49),.048,bronze)
    box(c,'Visible remaining cage clasp',(x,-.78,.39),(.19,.10,.20),gold,.045)
# A carved wind totem with a readable spinning four-vane wind wheel and three charge gems.
for stage in range(4):
 c=collection('windTotem-'+str(stage))
 box(c,'Wind stone square base',(0,0,.15),(1.72,1.65,.27),stone,.12)
 box(c,'Jade inlaid base',(0,0,.33),(1.42,1.34,.14),jade,.06)
 box(c,'Tall carved wind post',(0,.13,.80),(.72,.65,.87),stoneEdge,.12)
 # Horizontal-axis wheel tilted toward the fixed camera; its rounded vanes remain readable.
 hub=(0,-.26,1.34)
 ball(c,'Wheel housing',hub,(.58,.20,.58),jade)
 for i in range(4):
  a=i*math.pi/2+stage*math.pi/7
  x,z=.34*math.cos(a),1.34+.34*math.sin(a)
  o=ball(c,'Rounded carved wind vane',(x,-.48,z),(.28,.075,.115),turquoise if stage<3 else bright)
  o.rotation_euler.y=-a
 ball(c,'Gold pinwheel hub',(0,-.53,1.34),(.13,.06,.13),gold)
 for i,x in enumerate((-.48,0,.48)):
  ball(c,'Wind charge recess',(x,-.68,.40),(.15,.10,.09),dark)
  ball(c,'Wind charge jewel',(x,-.68,.48),(.105,.075,.09),bright if i<stage else gold,True)
 for side in (-1,1):
  line(c,'Engraved wind streak',[(side*.23,-.25,.88),(side*.33,-.27,.75),(side*.23,-.30,.62)],.025,turquoise)
for c in models.values():c.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'obstacles-2514.blend'),compress=True)
for name,c in models.items():
 c.hide_render=False;s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True);c.hide_render=True;print('DONE',name,flush=True)
