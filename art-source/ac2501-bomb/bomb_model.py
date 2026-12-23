"""Makar's Adventures: AC.25.01 original bomb model & orbit.
Model coordinates are Z-up; camera and studio lighting are fixed throughout one revolution.
The gold band, jewel and curved braided wick are modeled geometry, not painted angle variants.
Run with blender -b -t 8 -P bomb_model.py -- preview|orbit OUT_DIR
"""
import bpy, math, os, sys, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import pi, sin, cos
argv=sys.argv[sys.argv.index('--')+1:]
mode, out=argv
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def linear(c): return c/12.92 if c < .04045 else ((c+.055)/1.055)**2.4
def mat(name, rgba, metallic=0., roughness=.35, emission=0.):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');color=tuple(linear(v) for v in rgba[:3])+(1,)
    p.inputs['Base Color'].default_value=color;p.inputs['Metallic'].default_value=metallic;p.inputs['Roughness'].default_value=roughness
    if emission: p.inputs['Emission Color'].default_value=color;p.inputs['Emission Strength'].default_value=emission
    return m
black=mat('Warm charcoal lacquer',(.24,.205,.24),.11,.43)
gold=mat('Brushed warm gold',(.98,.61,.125),.37,.34)
goldlight=mat('Chamfered gold edges',(1.,.75,.24),.47,.35)
deepgold=mat('Inset amber gold',(.69,.33,.055),.42,.36)
gemmat=mat('Ruby red glass',(.94,.07,.035),.16,.28)
gem_dark=mat('Ruby facets',(.7,.025,.025),.19,.29)
gem_light=mat('Ruby bright facets',(1,.20,.065),.12,.27)
rope=mat('Honey hemp wick',(.77,.54,.29),.02,.6)
rope_light=mat('Wick braid',(.94,.75,.43),.03,.55)
ember=mat('Glowing wick tip',(1.,.39,.045),.0,.38,.8)
root=bpy.data.objects.new('BOMB • rigid turntable pivot',None);scene.collection.objects.link(root)
def finish(o,name,ma,parent=root,smooth=True):
    o.name=name;o.parent=parent
    if ma:o.data.materials.append(ma)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def sphere(name,loc,scale,ma):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=40,location=loc)
    o=bpy.context.object;o.scale=scale;return finish(o,name,ma)
def lathe(name,profile,ma,n=96):
    verts=[(r*cos(2*pi*j/n),r*sin(2*pi*j/n),z) for z,r in profile for j in range(n)]
    faces=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(profile)-1) for j in range(n)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);return finish(o,name,ma)
def torus(name,z,r,t,ma):
    bpy.ops.mesh.primitive_torus_add(location=(0,0,z),major_radius=r,minor_radius=t,major_segments=96,minor_segments=16)
    return finish(bpy.context.object,name,ma)
# Solid, slightly flattened hand-polished bomb.
sphere('Main spherical charcoal shell',(0,0,-.085),(.77,.77,.74),black)
# Closed gold girdle follows the sphere; modeled chamfers and thin shadow grooves.
lathe('Heavy forged equator band', [(-.225,.742),(-.22,.776),(-.195,.796),(-.17,.8),(-.01,.804),(.028,.796),(.05,.776),(.05,.749),(-.225,.742)],gold).location.z=.095
torus('Lower gilded rolled edge',-.193+.095,.784,.018,goldlight)
torus('Upper gilded rolled edge',.021+.095,.785,.019,goldlight)
# Cap is visible from every angle.
lathe('Rounded top brass socket',[(.54,.0),(.54,.275),(.57,.306),(.62,.315),(.675,.306),(.702,.268),(.702,.154),(.66,.131),(.58,.131),(.58,0)],gold)
torus('Socket lip',.676,.266,.030,goldlight)
lathe('Recessed fuse housing',[(.655,0),(.655,.17),(.678,.17),(.678,0)],deepgold)
# Beveled diamond bezel, follows the front of the belt.
cx,cy,cz=0,-.8,.01
def jewel_ring(name, sections, material):
    # each section: (distance outward, radius) ; 8 points form chamfered corners.
    xy=[(0,1),(.12,.94),(.94,.12),(1,0),(.94,-.12),(.12,-.94),(0,-1),(-.12,-.94),(-.94,-.12),(-1,0),(-.94,.12),(-.12,.94)]
    v=[(cx+x*r*1.17,cy-d,cz+z*r*1.17) for d,r in sections for x,z in xy]
    n=len(xy);f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(sections)-1) for j in range(n)]
    f.append(tuple((len(sections)-1)*n+j for j in range(n-1,-1,-1)))
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return finish(o,name,material,smooth=False)
jewel_ring('Gold diamond setting',[(-.075,.235),(-.008,.25),(.05,.21),(.067,.178)],goldlight)
ruby=jewel_ring('Cut red ruby',[(.065,.179),(.102,.142),(.147,.085)],gemmat)
ruby.data.materials.append(gem_dark);ruby.data.materials.append(gem_light)
for p in ruby.data.polygons:
    if p.index < 24:p.material_index=1 if p.index%4==2 else 2 if p.index%5==1 else 0
# Genuinely curved, braided fuse. Build the centerline, plus three spiral strands.
def wickp(t): return Vector((.08+.53*t*t, .015+.025*t, .70+.17*sin(t*pi/2)+.075*t))
def curve_tube(name,pts,r,ma):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=r;c.bevel_resolution=3
    sp=c.splines.new('POLY');sp.points.add(len(pts)-1)
    for p,v in zip(sp.points,pts):p.co=(*v,1)
    o=bpy.data.objects.new(name,c);scene.collection.objects.link(o);o.parent=root;o.data.materials.append(ma);return o
curve_tube('Wick central cord',[wickp(i/48) for i in range(49)],.049,rope)
for k in range(3):
    pts=[]
    for i in range(97):
        t=i/96;p=wickp(t);tangent=(wickp(min(1,t+.001))-wickp(max(0,t-.001))).normalized()
        right=Vector((0,1,0));other=tangent.cross(right).normalized();theta=2*pi*(4.7*t+k/3)
        pts.append(p+.034*(cos(theta)*right+sin(theta)*other))
    curve_tube('Twisted hemp strand '+str(k),pts,.018,rope_light)
tip=wickp(1)
sphere('Hot wick end',tip,(.047,.047,.047),ember)
# Fixed orthographic camera (not a camera orbit, so the model's real lighting changes).
def target(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-6,2.32));cam=bpy.context.object;target(cam,(0,0,.17))
cam.data.type='ORTHO';cam.data.ortho_scale=2.19;scene.camera=cam
def area(name,loc,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=color;target(l,(0,0,0))
area('Large soft upper-left key',(-3.5,-4.5,5.2),560,5.0,(1,.90,.76))
area('Cool gentle fill',(4,-2,2.4),140,5.0,(.78,.88,1))
area('Gold edge rim',(1.7,3,4.0),410,4.0,(1,.79,.46))
scene.world=bpy.data.worlds.new('Studio ambient');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.38,.38,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=110;scene.cycles.use_denoising=False
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_x=160;scene.render.resolution_y=160;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.threads_mode='FIXED';scene.render.threads=8
steps=96
metadata=[]
def coordinates():
    p=world_to_camera_view(scene,cam,root.matrix_world @ tip)
    return [round(p.x-.5,6),round(.5-p.y,6)]
if mode=='preview':
    scene.render.resolution_x=scene.render.resolution_y=384;scene.cycles.samples=80
    for idx in (0,24,48,72):
        root.rotation_euler.z=idx/steps*2*pi;bpy.context.view_layer.update()
        scene.render.filepath=os.path.join(out,f'{idx:03}.png');bpy.ops.render.render(write_still=True)
        print('TIP',idx,coordinates(),flush=True)
else:
    root.rotation_euler.z=0;bpy.context.view_layer.update()
    # Store real rig with a linear turntable timeline (two full revolutions available for editing).
    root.keyframe_insert(data_path='rotation_euler',frame=1)
    root.rotation_euler.z=4*pi;root.keyframe_insert(data_path='rotation_euler',frame=97)
    for fc in root.animation_data.action.fcurves:
        for k in fc.keyframe_points:k.interpolation='LINEAR'
    scene.frame_start=1;scene.frame_end=97;scene.render.fps=60
    scene.frame_set(1);bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'bomb-model.blend'))
    root.animation_data_clear()
    for idx in range(steps):
        root.rotation_euler.z=idx/steps*2*pi;bpy.context.view_layer.update()
        metadata.append(coordinates());scene.render.filepath=os.path.join(out,f'{idx:03}.png')
        bpy.ops.render.render(write_still=True)
    with open(os.path.join(out,'orbit.json'),'w') as f:json.dump({'steps':steps,'wick':metadata},f)
