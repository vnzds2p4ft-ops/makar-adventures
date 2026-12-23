"""Original rigid bonus models for Makar's Adventures. Blender Z-up, fixed camera."""
import bpy, math, sys, os, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import pi, sin, cos, sqrt
args=sys.argv[sys.argv.index('--')+1:];out=args[0];selected=set(args[1:]);os.makedirs(out,exist_ok=True)
def linear(c): return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
def mat(name,rgb,metal=0,rough=.35,em=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');c=tuple(linear(v) for v in rgb)+(1,);p.inputs['Base Color'].default_value=c;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if em:p.inputs['Emission Color'].default_value=c;p.inputs['Emission Strength'].default_value=em
 return m
def finish(o,name,ma,smooth=True):
 o.name=name;o.parent=root
 if ma:o.data.materials.append(ma)
 if smooth and o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
 return o
def sphere(name,loc,scale,ma):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=loc);o=bpy.context.object;o.scale=scale;return finish(o,name,ma)
def lathe(name,profile,ma,n=64):
 v=[(r*cos(2*pi*j/n),r*sin(2*pi*j/n),z) for z,r in profile for j in range(n)]
 f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(profile)-1) for j in range(n)]
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return finish(o,name,ma)
def torus(name,z,r,t,ma):
 bpy.ops.mesh.primitive_torus_add(location=(0,0,z),major_radius=r,minor_radius=t,major_segments=72,minor_segments=12);return finish(bpy.context.object,name,ma)
def tube(name,points,r,ma):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('POLY');s.points.add(len(points)-1)
 for p,v in zip(s.points,points):p.co=(*v,1)
 o=bpy.data.objects.new(name,c);scene.collection.objects.link(o);return finish(o,name,ma)
def cube(name,loc,scale,ma,bevel=.06):
 bpy.ops.mesh.primitive_cube_add(size=2,location=loc);o=bpy.context.object;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);b=o.modifiers.new('Rounded forged edges','BEVEL');b.width=bevel;b.segments=4;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return finish(o,name,ma,False)
def target(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def studio(center,scale):
 bpy.ops.object.camera_add(location=(0,-6,2.32));cam=bpy.context.object;target(cam,(0,0,center));cam.data.type='ORTHO';cam.data.ortho_scale=scale;scene.camera=cam
 for name,loc,power,size,color in [('Soft key',(-3.5,-4.5,5.2),560,5,(1,.9,.76)),('Cool fill',(4,-2,2.4),140,5,(.78,.88,1)),('Rim',(1.7,3,4),410,4,(1,.79,.46))]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=color;target(l,(0,0,0))
 scene.world=bpy.data.worlds.new('Studio ambient');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.38,.38,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64;scene.cycles.use_denoising=False;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_x=128;scene.render.resolution_y=128;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.render.threads_mode='FIXED';scene.render.threads=8
 return cam
def spear(horizontal):
 for s in [-1,1]:
  p=[(.33,.0),(.33,.125),(.38,.16),(.46,.16),(.47,.22),(.49,.232),(.55,.229),(.64,.178),(.84,.06),(.93,.018),(.94,0)]
  lathe('Forged arrowhead '+str(s),[(z*s,r) for z,r in p] if s==1 else list(reversed([(z*s,r) for z,r in p])),gold)
  for z in (.27,.39):torus('Rolled shaft collar',s*z,.151,.029,light)
 cube('Heavy squared central collar',(0,0,0),(.245,.245,.31),gold,.075)
 root.scale.x=root.scale.y=1.32
 cube('Gold jewel bezel',(0,-.223,0),(.185,.075,.195),light,.065)
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(0,-.304,0));o=bpy.context.object;o.scale=(.161,.088,.17);finish(o,'Faceted sapphire',mat('Midnight sapphire',(.105,.26,.63),.24,.21),False)
 if horizontal:
  axis=bpy.data.objects.new('Horizontal orientation',None);scene.collection.objects.link(axis);axis.rotation_euler.y=pi/2;root.parent=axis
 return 0,2.13,None
def tnt():
 orange=mat('Burnished vermilion barrel',(.95,.245,.045),.12,.39);dark=mat('Recessed lacquer',(.66,.13,.025),.1,.44)
 lathe('Bowed solid barrel',[(-.68,0),(-.68,.48),(-.63,.57),(-.46,.65),(-.22,.7),(.17,.7),(.39,.65),(.54,.57),(.59,.48),(.59,0)],orange)
 for z,r in [(-.56,.604),(.48,.592)]:
  lathe('Thick brass ferrule',[(z-.10,r-.022),(z-.086,r+.019),(z+.06,r+.019),(z+.09,r-.014)],gold)
  torus('Rounded brass lower edge',z-.077,r+.015,.022,light);torus('Rounded brass upper edge',z+.068,r+.011,.022,light)
 lathe('Inset barrel lid',[(.58,0),(.58,.52),(.615,.52),(.615,0)],dark)
 # Separate curved wooden stave grooves, subtle enough to retain the approved silhouette.
 for k in range(10):
  a=2*pi*k/10+pi/10
  tube('Stave seam',[(r*cos(a),r*sin(a),z) for z,r in [(-.42,.66),(-.22,.702),(0,.705),(.20,.698),(.35,.665)]],.008,dark)
 # Raised cream lettering hugs front face; each character is placed tangent to barrel.
 cream=mat('Warm ivory embossing',(1,.87,.53),.06,.35)
 for ch,a in zip('TNT',[-.40,0,.40]):
  c=bpy.data.curves.new('Embossed '+ch,'FONT');c.body=ch;c.font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');c.size=.43;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.025;c.bevel_depth=.012;c.bevel_resolution=3
  o=bpy.data.objects.new('Raised '+ch,c);scene.collection.objects.link(o);o.location=(.705*sin(a),-.705*cos(a),.035);o.rotation_euler=(pi/2,0,a);finish(o,'Raised '+ch,cream)
 rope=mat('Honey hemp',(.77,.54,.29),.02,.6);braid=mat('Wick braid',(.94,.75,.43),.03,.55)
 def p(t):return Vector((.055+.48*t*t,.02,.60+.18*sin(t*pi/2)+.10*t))
 tube('Wick',[p(i/48) for i in range(49)],.048,rope)
 for k in range(3):
  points=[]
  for i in range(81):
   t=i/80;tan=(p(min(1,t+.001))-p(max(0,t-.001))).normalized();side=Vector((0,1,0));other=tan.cross(side).normalized();a=2*pi*(4.5*t+k/3);points.append(p(t)+.033*(cos(a)*side+sin(a)*other))
  tube('Wick strand',points,.015,braid)
 tip=p(1);sphere('Glowing ember',tip,(.041,)*3,mat('Ember',(1,.39,.045),0,.4,.8))
 return .08,2.10,tip
def feather(name,pts,width,depth,ma):
 # Rounded tapered loft, individual solid curved feather, not a flat card.
 v=[];n=12
 for j,pt in enumerate(pts):
  t=j/(len(pts)-1);p=Vector(pt);tangent=(Vector(pts[min(j+1,len(pts)-1)])-Vector(pts[max(j-1,0)])).normalized();normal=Vector((p.x,p.y,0)).normalized();side=tangent.cross(normal).normalized();normal=side.cross(tangent).normalized()
  w=width*(.09+.91*sin(pi*t)**.65);d=depth*(.14+.86*sin(pi*t)**.7)
  for k in range(n):a=2*pi*k/n;v.append(tuple(p+w*cos(a)*side+d*sin(a)*normal))
 f=[(j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k) for j in range(len(pts)-1) for k in range(n)]
 f.extend([tuple(range(n-1,-1,-1)),tuple((len(pts)-1)*n+k for k in range(n))])
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return finish(o,name,ma)
def phoenix(aqua):
 color=(.03,.57,.65) if aqua else (.92,.255,.20);orb=mat('Aquamarine enamel' if aqua else 'Coral enamel',color,.15,.26)
 sphere('Colored solid rounded core',(0,0,-.16),(.68,.66,.67),orb)
 # Feather tips wrap forward around the colored core: two symmetrical folded wings,
 # five overlapping separate sculptured feathers each, visible from every viewpoint.
 for s in [-1,1]:
  for j in range(4):
   pts=[]
   for i in range(19):
    t=i/18;z=.35-j*.205-.40*t+.035*sin(pi*t);a=(1.18-.09*j)*(1-t)+(.47+.023*j)*t;radius=sqrt(max(.12,.72**2-(z+.16)**2));pts.append((s*radius*sin(a),-radius*cos(a),z))
   feather('Folded golden wing '+str(s)+' feather '+str(j),pts,.16-.015*j,.080,light if j%2==0 else gold)
   # Rear arc of same wing and feather hinge, makes side profile unmistakably solid.
   pts=[]
   for i in range(19):
    t=i/18;z=.31-j*.19-.37*t;a=1.18+1.65*(1-t);r=sqrt(max(.11,.714**2-(z+.16)**2));pts.append((s*r*sin(a),-r*cos(a),z))
   feather('Rear feather '+str(s)+' '+str(j),pts,.125-.009*j,.064,gold)
 # Phoenix head, curved beak and swept layered crest.
 sphere('Gold neck',(0,-.10,.42),(.27,.24,.28),gold);sphere('Sculpted bird head',(.035,-.20,.64),(.30,.24,.205),light)
 feather('Curved golden beak',[(.17,-.31,.66),(.28,-.39,.61),(.30,-.43,.54),(.25,-.46,.46)],.12,.087,gold)
 eye=mat('Dark amber eyes',(.20,.085,.021),.05,.30)
 for s in [-1,1]:sphere('Dark eye',(.15,-.21+s*.205,.682),(.055,.03,.043),eye)
 for j in range(3):
  feather('Swept crest '+str(j),[(.12,-.14,.72),(-.03,-.08,.79+j*.035),(-.25,.03,.80+j*.055),(-.33,.10,.85+j*.05),(-.27,.15,.93+j*.04)],.12-.015*j,.065,light if j%2==0 else gold)
 return .065,2.14,None
def cosmic():
 # An actual UV texture of an original generated galaxy. Coordinates remain attached
 # to the physical sphere across the two full revolutions.
 import random
 from array import array
 w,h=512,256;pix=array('f');random.seed(2501)
 for y in range(h):
  lat=(y/(h-1)-.5)*pi
  for x in range(w):
   u=x/w;theta=(u-.25)*2*pi;theta=(theta+pi)%(2*pi)-pi
   xx=theta*.82;yy=(lat-.65)*.95;r=sqrt(xx*xx+yy*yy);angle=math.atan2(yy,xx);arm=(.5+.5*cos(2*angle-13*r))**4
   glow=math.exp(-2.0*r*r);core=math.exp(-75*r*r);cloud=.5+.5*sin(9*xx+6*yy+1.8*sin(13*yy));a=arm*glow*(.62+.38*cloud);star=.18 if random.random()<.001 else 0
   pix.extend((min(1,.20+.76*a+.80*core+star),min(1,.009+.10*a+.56*core+star),min(1,.44+.52*a+.56*core+star),1))
 im=bpy.data.images.new('Original UV spiral galaxy',width=w,height=h,alpha=True);im.pixels.foreach_set(pix);im.pack()
 m=mat('Deep violet stellar glass',(.22,.035,.57),.02,.32);nodes=m.node_tree.nodes;links=m.node_tree.links;p=nodes.get('Principled BSDF');tex=nodes.new('ShaderNodeTexImage');tex.image=im;links.new(tex.outputs['Color'],p.inputs['Base Color']);links.new(tex.outputs['Color'],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=.85;p.inputs['Specular IOR Level'].default_value=.26
 o=sphere('Solid rotating galaxy globe',(0,0,0),(.73,)*3,m)
 torus('Thick golden orbit ring',-.04,.759,.053,gold);torus('Raised gold ring highlight',.005,.771,.018,light);torus('Ring underside',-.085,.764,.018,deep)
 return 0,2.06,None
models=[('spear-horizontal',lambda:spear(True)),('spear-vertical',lambda:spear(False)),('phoenix-coral',lambda:phoenix(False)),('phoenix-aqua',lambda:phoenix(True)),('sphere',cosmic),('tnt',tnt)]
for name,builder in models:
 if selected and name not in selected:continue
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;root=bpy.data.objects.new('Rigid model pivot',None);scene.collection.objects.link(root)
 gold=mat('Warm forged gold',(.98,.61,.125),.37,.34);light=mat('Chamfered gold',(1,.75,.24),.43,.31);deep=mat('Inset amber gold',(.69,.33,.055),.42,.36)
 center,scale,tip=builder();cam=studio(center,scale);directory=os.path.join(out,name);os.makedirs(directory,exist_ok=True)
 root.rotation_euler.z=0;bpy.context.view_layer.update();bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=os.path.join(directory,name+'.blend'),compress=True)
 coordinates=[]
 for idx in list(range(0,96,24))+[i for i in range(96) if i%24]:
  root.rotation_euler.z=idx/96*2*pi;bpy.context.view_layer.update()
  if tip is not None:
   p=world_to_camera_view(scene,cam,root.matrix_world@tip);coordinates.append((idx,round(p.x-.5,6),round(.5-p.y,6)))
  scene.render.filepath=os.path.join(directory,f'{idx:03}.png');bpy.ops.render.render(write_still=True)
  print('DONE',name,idx,flush=True)
 if tip is not None:json.dump(sorted(coordinates),open(os.path.join(directory,'wick.json'),'w'))
