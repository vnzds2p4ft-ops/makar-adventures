"""Makar's Adventures original solid chip geometry, pose atlas & five real cuts.
Blender 4+, Python, Z-up. Run blender -b -t 8 -P chip_models.py -- OUT [preview|all]
"""
import bpy, bmesh, math, os, sys, json
from mathutils import Vector, Quaternion, Matrix
from bpy_extras.object_utils import world_to_camera_view
from math import sin,cos,pi,sqrt
args=sys.argv[sys.argv.index('--')+1:];out=args[0];mode=args[1] if len(args)>1 else 'all';selected=set(args[2:]);os.makedirs(out,exist_ok=True)
def linear(c):return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
def mat(name,rgb,rough=.34,metal=.04,em=.0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');c=tuple(linear(v) for v in rgb)+(1,)
 p.inputs['Base Color'].default_value=c;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 p.inputs['Specular IOR Level'].default_value=.37
 if em:p.inputs['Emission Color'].default_value=c;p.inputs['Emission Strength'].default_value=em
 return m
def mesh(name,v,f,ma,smooth=True):
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
 o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);o.parent=root
 if ma:m.materials.append(ma)
 for p in m.polygons:p.use_smooth=smooth
 return o
def uv(name,loc,sc,ma):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=loc);o=bpy.context.object;o.name=name;o.parent=root;o.scale=sc;o.data.materials.append(ma)
 for f in o.data.polygons:f.use_smooth=True
 return o
def rings(name,sections,ma,n=64):
 # Closed solid with no duplicated apex vertices: clean manifold for fracture.
 v=[tuple(p) for p in sections[0][:1]]
 for sec in sections[1:-1]:v.extend(tuple(p) for p in sec)
 v.append(tuple(sections[-1][0]));last=len(v)-1
 f=[(0,1+(j+1)%n,1+j) for j in range(n)]
 for k in range(len(sections)-3):
  a=1+k*n;b=a+n
  f.extend((a+j,a+(j+1)%n,b+(j+1)%n,b+j) for j in range(n))
 a=last-n
 f.extend((a+j,a+(j+1)%n,last) for j in range(n))
 return mesh(name,v,f,ma)
def rounded_curve(name,points,radii,ma,n=32):
 secs=[]
 for i,p in enumerate(points):
  t=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized()
  side=t.cross(Vector((0,1,0))).normalized();depth=side.cross(t).normalized()
  r,d=radii[i]
  secs.append([Vector(p)+side*(r*cos(2*pi*j/n))+depth*(d*sin(2*pi*j/n)) for j in range(n)])
 return rings(name,secs,ma,n)
def tube(name,pts,r,ma):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=4;s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for p,v in zip(s.points,pts):p.co=(*v,1)
 o=bpy.data.objects.new(name,c);scene.collection.objects.link(o);o.parent=root;o.data.materials.append(ma);return o
def strawberry():
 red=mat('Ripe strawberry red enamel',(.88,.045,.105),.33,.025,.055);green=mat('Fresh green crown',(.30,.72,.055),.36,.01,.05);indent=mat('Subtle red seed dimples',(.98,.53,.23),.44,.0,.025)
 profile=[(-.81,0),(-.78,.075),(-.69,.20),(-.55,.36),(-.37,.48),(-.16,.62),(.08,.70),(.26,.70),(.41,.64),(.53,.51),(.59,.33),(.61,.15),(.61,0)]
 n=64;secs=[]
 for z,r in profile:
  secs.append([(r*cos(2*pi*j/n)*(1+.032*cos(4*pi*j/n)),.70*r*sin(2*pi*j/n),z) for j in range(n)])
 body=rings('Rounded solid strawberry',secs,red,n)
 # Organic, sparse shallow seed dimples. Nothing small and high-contrast.
 for z,r,a in [(-.38,.48,-pi*.58),(-.08,.65,-pi*.72),(.12,.70,-pi*.39),(-.49,.40,-pi*.35),(.24,.70,-pi*.84),(.15,.70,-pi*.11),(-.25,.56,-pi*.12),(.04,.68,pi*.38)]:
  # Ellipsoid inside surface, only a soft tinted indentation-like detail visible.
  x=.997*r*cos(a);y=.997*.70*r*sin(a);o=uv('Subtle seed detail',(x,y,z),(.031,.026,.045),indent);o.rotation_euler.z=a+pi/2
 # Four plump sepals in solid geometry, spread around crown and tilt down the shoulder.
 for i,a in enumerate([-pi/2,0,pi/2,pi]):
  pts=[];rr=[]
  for j in range(21):
   t=j/20;r=.06+.52*t;pts.append((r*cos(a),r*sin(a)*.78,.65-.22*t+.045*sin(pi*t)));w=.18*sin(pi*t)**.68;rr.append((w,.068*sin(pi*t)**.68))
  rounded_curve('Sculpted sepal '+str(i),pts,rr,green)
 stem=[(.02+.12*t*t,.01+.025*t,.62+.30*t) for t in [0,.1,.25,.5,.75,.9,1]]
 rounded_curve('Curved short stem',stem,[(0,0),(.086,.073),(.094,.084),(.09,.08),(.083,.076),(.066,.062),(0,0)],green)
 return body,mat('Coral cut fruit flesh',(1,.24,.25),.47,.0,.06),[( -.30,-.19,.24),(.35,-.17,.15),(-.19,-.18,-.35),(.25,.14,-.37),(0,.29,.32)]
def diamond():
 # Original brilliant-cut shape; actual crown, girdle and pointed pavilion facets.
 n=8;v=[]
 for z,r in [(.57,.47),(.16,.79),(.105,.80),(-.77,.0)]:
  if r==0:v.append((0,0,z));break
  for j in range(n):
   a=2*pi*j/n+pi/8;v.append((r*cos(a),r*sin(a)*.76,z))
 f=[tuple(range(n-1,-1,-1))]
 for j in range(n):
  k=(j+1)%n
  f.extend([(j,k,n+k),(j,n+k,n+j),(n+j,n+k,2*n+k,2*n+j),(2*n+j,2*n+k,3*n)])
 cyan=mat('Sky cyan table',(.22,.81,1),.19,.12,.09);o=mesh('Faceted brilliant diamond',v,f,cyan,False)
 for rgb,lab in [((.035,.66,.99),'Cyan crown'),((.15,.84,1),'Lit edges'),((.045,.58,1),'Azure pavilion'),((.025,.34,.86),'Deep cobalt pavilion'),((.24,.78,1),'Transparent-looking pavilion highlight')]:
  o.data.materials.append(mat(lab,rgb,.24,.1,.22))
 for p in o.data.polygons:
  if p.index:
   j=(p.index-1)//4;k=(p.index-1)%4
   p.material_index=([1,2,1,3+(j%3)] if j%2 else [2,1,2,3+(j%3)])[k]
 # Physical polished bevels catch the studio light without hiding distinct facets.
 for ma in o.data.materials:
  shader=ma.node_tree.nodes.get('Principled BSDF')
  shader.inputs['Specular IOR Level'].default_value=.58
  shader.inputs['Coat Weight'].default_value=.16
  shader.inputs['Coat Roughness'].default_value=.24
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 bevel=o.modifiers.new('Fine polished gemstone bevel','BEVEL');bevel.width=.022;bevel.segments=2;bevel.material=2
 bpy.ops.object.modifier_apply(modifier=bevel.name)
 for p in o.data.polygons:p.use_smooth=False
 return o,mat('Broken blue crystal interior',(.12,.63,1),.2,.10,.20),[(-.35,-.2,.25),(.34,-.15,.26),(-.19,-.17,-.29),(.20,.10,-.28),(0,.35,.24)]
def leaf():
 green=mat('Smooth fresh lime-green leaf',(.28,.71,.065),.34,.025,.025);rib=mat('Raised pale lime midrib',(.45,.79,.12),.42,.0,.025)
 n=64;sec=[]
 for i in range(41):
  t=i/40;z=-.78+1.58*t;w=.69*(sin(pi*t)**.74)*(1.10-.25*t);d=.23*sin(pi*t)**.80
  sec.append([(w*cos(2*pi*j/n)+.075*sin(pi*t),d*sin(2*pi*j/n)+.09*sin(pi*t)**2,z) for j in range(n)])
 body=rings('Leaf solid blade',sec,green,n)
 # Central embossed rib follows rounded front with a short shaped stem.
 pts=[];rr=[]
 for i in range(42):
  t=-.095+1.06*i/41;q=max(0,min(1,t));z=-.78+1.58*t;pts.append((.075*sin(pi*q),-.23*sin(pi*q)**.8+.09*sin(pi*q)**2-.015,z));r=(.052*(1-i/41)**.65+.009)*min(1,i/3,(41-i)/3);rr.append((r,r*.83))
 rounded_curve('Raised genuine midrib and stem',pts,rr,rib)
 vein=mat('Subtle sculpted secondary veins',(.38,.77,.085),.46,.01,.015)
 for t0 in [.29,.47,.65]:
  for sign in [-1,1]:
   ps=[];rs=[]
   for i in range(19):
    k=i/18;t=t0+.17*k;w=.69*sin(pi*t)**.74*(1.10-.25*t);x=sign*w*.72*k
    y=-.23*sin(pi*t)**.8*sqrt(max(.01,1-(x/w)**2))+.09*sin(pi*t)**2-.009
    ps.append((.075*sin(pi*t)+x,y,-.78+1.58*t));rrr=.022*sin(pi*k)**.65;rs.append((rrr,rrr*.45))
   rounded_curve('Subtle relief leaf vein',ps,rs,vein)
 # Rotate the physical blade upward-right, not a painted leaf decal.
 for o in list(root.children):
  o.rotation_euler.y=math.radians(35)
 return body,mat('Soft green cut tissue',(.55,.84,.13),.48,.0,.05),[(-.36,-.10,-.23),(.18,-.13,.04),(.43,-.05,.40),(-.18,.16,.19),(.11,.12,-.35)]
def banana():
 yellow=mat('Ripe saturated golden yellow', (1,.73,.055),.32,.015,.055);tip=mat('Warm natural stalk',(.63,.36,.075),.4,.02,.01)
 n=64;pts=[];rr=[]
 # Swept solid crescent, broader on inner body, tapered and rounded ends.
 a=Vector((-.77,0,-.20));b=Vector((-.32,0,-.74));c=Vector((.74,0,-.53));d=Vector((.62,0,.86))
 for i in range(57):
  t=i/56;q=1-t;p=q**3*a+3*q*q*t*b+3*q*t*t*c+t**3*d;pts.append(p)
  radius=(.18+.225*sin(pi*t)**.7)*sqrt(min(1,t/.105))
  if t>.84:
   u=(t-.84)/.16
   radius=(.30*(1-u)+.13*u)*sqrt(min(1,(1-t)/.038))
  rr.append((radius,radius*.90))
 body=rounded_curve('Solid golden crescent banana',pts,rr,yellow,n)
 body.data.materials.append(tip)
 for f in body.data.polygons:
  if f.center.z>.80:f.material_index=1
 # The rounded stem is part of the same continuous mesh, without a floating cap.
 return body,mat('Soft pale banana interior',(1,.88,.36),.47,.0,.04),[(-.54,-.03,-.32),(-.12,-.03,-.48),(.28,-.05,-.30),(.48,.05,.05),(.59,.04,.40)]
def target(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def studio():
 bpy.ops.object.camera_add(location=(0,-6,2.05));cam=bpy.context.object;target(cam,(0,0,.035));cam.data.type='ORTHO';cam.data.ortho_scale=1.98;scene.camera=cam
 for name,loc,power,size,color in [('Large warm key',(-3.5,-4.5,5.2),580,5,(1,.94,.86)),('Soft cool fill',(4,-2,2.4),200,5,(.82,.91,1)),('Gentle rim',(1.7,3,4),360,4,(1,.87,.65))]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=color;target(l,(0,0,0))
 scene.world=bpy.data.worlds.new('Soft studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.38,.38,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.51
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=72;scene.cycles.use_denoising=False;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_x=160;scene.render.resolution_y=160;scene.render.resolution_percentage=100;scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.view_settings.exposure=-.22;scene.render.threads_mode='FIXED';scene.render.threads=8
 return cam
def render(path,px=160):
 scene.render.resolution_x=scene.render.resolution_y=px;scene.render.filepath=path;bpy.ops.render.render(write_still=True)
def cut_body(body,inside,seeds,idx):
 # Voronoi solid: actual original mesh bisected by planes, closed material-specific caps.
 bm=bmesh.new();bm.from_mesh(body.data);bmesh.ops.transform(bm,matrix=body.matrix_local,verts=list(bm.verts))
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));mat_idx=len(body.data.materials)
 for j,b in enumerate(seeds):
  if j==idx:continue
  a=Vector(seeds[idx]);b=Vector(b);normal=(b-a).normalized();middle=(a+b)*.5
  if not bm.faces:break
  res=bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=middle,plane_no=normal,clear_outer=True,clear_inner=False)
  edges=[e for e in res['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_valid and e.is_boundary]
  if edges:
   fill=bmesh.ops.holes_fill(bm,edges=edges,sides=0)
   for f in fill['faces']:f.material_index=mat_idx;f.smooth=False
 if not bm.faces:raise RuntimeError('Empty fracture '+str(idx))
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));coords=[v.co.copy() for v in bm.verts]
 low=Vector(tuple(min(p[i] for p in coords) for i in range(3)));high=Vector(tuple(max(p[i] for p in coords) for i in range(3)));center=(low+high)*.5
 # Every cut has a real 3D volume and a centered independent pivot.
 for v in bm.verts:v.co-=center
 m=bpy.data.meshes.new('Original solid fragment '+str(idx));bm.to_mesh(m);bm.free()
 for ma in body.data.materials:m.materials.append(ma)
 m.materials.append(inside)
 o=bpy.data.objects.new('Fracture '+str(idx),m);scene.collection.objects.link(o)
 return o,center,(high-low).length
models=[('strawberry',strawberry),('diamond',diamond),('leaf',leaf),('banana',banana)]
for name,build in models:
 if selected and name not in selected:continue
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;root=bpy.data.objects.new('Rigid chip pivot',None);scene.collection.objects.link(root);body,inside,seeds=build();cam=studio();framing={'strawberry':1.98,'diamond':1.80,'leaf':1.73,'banana':2.05}[name];cam.data.ortho_scale=framing;framing_center=-.035 if name=='leaf' else .035;target(cam,(0,0,framing_center));directory=os.path.join(out,name);os.makedirs(directory,exist_ok=True)
 bpy.context.view_layer.update();root.rotation_euler=(0,0,0);bpy.context.view_layer.update()
 if mode=='preview':
  render(os.path.join(directory,'preview.png'),256);continue
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(directory,name+'.blend'),compress=True)
 for row in range(5):
  for col in range(7):
   # Camera-relative yaw and pitch; all 35 views from the same rigid geometry.
   root.rotation_euler=(math.radians((row-2)*6),0,math.radians((col-3)*6));bpy.context.view_layer.update()
   render(os.path.join(directory,f'pose-{row*7+col:02}.png'),144)
 root.rotation_euler=(0,0,0);bpy.context.view_layer.update()
 original=list(root.children);meta=[]
 # Preserve model file and use actual solid cuts as independent 3D objects.
 for idx in range(5):
  o,center,diagonal=cut_body(body,inside,seeds,idx)
  p=world_to_camera_view(scene,cam,center);meta.append([round(p.x,5),round(1-p.y,5),round(diagonal,5)])
  for a in original:a.hide_render=True
  cam.location=(0,-6,2.05);target(cam,(0,0,0));cam.data.ortho_scale=max(.45,diagonal*1.10)
  o.rotation_mode='QUATERNION'
  for step in range(8):
   o.rotation_quaternion=Quaternion(Vector((.38,.67,.64)).normalized(),step*2*pi/8);bpy.context.view_layer.update()
   render(os.path.join(directory,f'cut-{idx}-{step}.png'),96)
  bpy.data.objects.remove(o,do_unlink=True)
  # Restore camera for next projection metadata.
  target(cam,(0,0,framing_center));cam.data.ortho_scale=framing
 json.dump(meta,open(os.path.join(directory,'fragments.json'),'w'))
 print('CHIP COMPLETE',name,flush=True)
