"""Makar ice: head-on, almost planar frosted overlay and separate thin shards.
Blender 4.3: blender -b -t 6 -P render-ice.py -- --out /path
No chip is included in these meshes; alpha is a real transparent shader.
"""
import bpy, os, sys, argparse, math
p=argparse.ArgumentParser();p.add_argument('--out',required=True)
out=os.path.abspath(p.parse_args(sys.argv[sys.argv.index('--')+1:]).out);os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if not c.objects:bpy.data.collections.remove(c)
scene=bpy.context.scene
def mat(name,color,alpha):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,alpha);m.use_nodes=True
    n=m.node_tree.nodes;n.clear();l=m.node_tree.links
    transparent=n.new('ShaderNodeBsdfTransparent');transparent.inputs[0].default_value=(1,1,1,1)
    em=n.new('ShaderNodeEmission');em.inputs['Color'].default_value=(*color,1);em.inputs['Strength'].default_value=1
    mix=n.new('ShaderNodeMixShader');mix.inputs[0].default_value=alpha
    l.new(transparent.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);output=n.new('ShaderNodeOutputMaterial');l.new(mix.outputs[0],output.inputs[0])
    return m
mist2=mat('Intact clear blue film',(.28,.72,.90),.105)
mist1=mat('Cracked translucent film',(.31,.74,.91),.045)
edge=mat('Pale cyan rim',(.26,.76,.96),.73)
highlight=mat('Frost white',(.79,.97,1),.86)
dark=mat('Cold blue fracture depth',(.036,.30,.53),.58)
facet=mat('Translucent ice facet',(.47,.87,1),.36)
soft=mat('Soft frost scatter',(.65,.93,1),.23)
thin=mat('Fine frost glint',(.92,.99,1),.62)
current=None
def col(name):
    global current
    current=bpy.data.collections.new(name);scene.collection.children.link(current);return current
def polygon(name,pts,z,m):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata([(x,y,z) for x,y in pts],[],[list(range(len(pts)))]);mesh.update()
    o=bpy.data.objects.new(name,mesh);current.objects.link(o);o.data.materials.append(m);return o
def line(name,pts,z,r,m):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2
    s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for q,(x,y) in zip(s.points,pts):q.co=(x,y,z,1)
    o=bpy.data.objects.new(name,c);current.objects.link(o);o.data.materials.append(m);return o
def lerp(a,b,t):return (a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t)
def scale(pt,t):return (pt[0]*t,pt[1]*t)
outline=[(-.87,.59),(-.85,.79),(-.71,.90),(-.46,.93),(.25,.92),(.66,.93),(.85,.81),(.92,.62),(.92,-.24),(.90,-.66),(.77,-.86),(.53,-.92),(-.27,-.93),(-.69,-.91),(-.86,-.78),(-.93,-.56),(-.92,.18)]
def crack(pts,r=.012):
    # Dark-blue fissure beneath a narrow glint: readable without hiding the live chip.
    line('Recessed fissure',pts,.032,r*1.5,dark)
    line('Frost on fracture',[(x+.010,y+.009) for x,y in pts],.042,r*.72,highlight)
def build(hp):
    c=col('Ice overlay • %d HP'%hp)
    points=outline.copy()
    if hp==1:
        points[1]=(-.74,.70);points[2]=(-.60,.73);points[3]=(-.45,.90)
        points[8]=(.78,-.31);points[9]=(.83,-.61);points[10]=(.67,-.74)
        points[13]=(-.58,-.75);points[14]=(-.76,-.65)
    polygon('Thin transparent film',points,0,mist2 if hp==2 else mist1)
    t=.865 if hp==2 else .925
    for i,a in enumerate(points):
        b=points[(i+1)%len(points)]
        ai,bi=scale(a,t),scale(b,t)
        if hp==1 and i in (1,8,9,13):continue
        polygon('Frosted edge', [a,b,bi,ai],.012,edge if i%4!=1 else facet)
        polygon('Angular bevel highlight', [a,b,lerp(b,bi,.28),lerp(a,ai,.36)],.018,highlight if i in (0,1,2,3,4,5,6,15,16) else facet)
        polygon('Refracting inner edge', [ai,bi,lerp(b,bi,.70),lerp(a,ai,.68)],.020,dark if i%3==1 else facet)
        if i in (0,2,5,7,11,14,16):
            mid=lerp(a,b,.48); inner=lerp(scale(a,t),scale(b,t),.68)
            polygon('Corner ice facet',[a,mid,inner,ai],.024,soft)
    if hp==2:
        # Only edge stress, two shallow highlight facets and transparent centre.
        crack([(-.69,.78),(-.56,.62),(-.61,.47),(-.45,.31)],.010)
        crack([(.85,-.45),(.68,-.32),(.56,-.35)],.010)
        crack([(-.37,-.83),(-.28,-.68),(-.33,-.57)],.009)
        polygon('Reflective shoulder', [(-.72,.57),(-.39,.86),(-.20,.86),(-.65,.42)],.025,soft)
        polygon('Bottom translucent frost',[(-.59,-.78),(-.27,-.73),(-.45,-.57),(-.72,-.65)],.024,soft)
    else:
        crack([(-.74,.70),(-.48,.59),(-.44,.32),(-.22,.19),(-.10,-.06)],.018)
        crack([(-.44,.32),(-.62,.20),(-.71,.03)],.013)
        crack([(.83,-.61),(.57,-.48),(.54,-.19),(.31,-.06),(.14,.15)],.017)
        crack([(.54,-.19),(.73,.01),(.76,.20)],.012)
        crack([(-.58,-.75),(-.36,-.50),(-.18,-.49),(-.10,-.24)],.014)
        crack([(.66,.79),(.50,.55),(.55,.38),(.36,.24)],.012)
        polygon('Lifted splinter facet',[(-.74,.70),(-.48,.59),(-.44,.32),(-.60,.49)],.025,facet)
        polygon('Split corner facet',[(.83,-.61),(.57,-.48),(.54,-.19),(.66,-.42)],.024,facet)
    return c
stages={hp:build(hp) for hp in (1,2)}
shards=[]
shapes=[
 [(-.22,-.51),(.24,-.34),(.28,.15),(-.10,.50),(-.29,.22)],
 [(-.48,-.09),(.38,-.25),(.47,.19),(.06,.39),(-.36,.22)],
 [(-.28,-.44),(.12,-.52),(.37,.35),(-.05,.46)],
 [(-.38,-.25),(.25,-.36),(.40,.22),(-.04,.45),(-.31,.08)]
]
for k,pts in enumerate(shapes):
    c=col('Ice shard %d'%k);shards.append(c)
    polygon('Frozen piece',pts,0,facet)
    center=(.04,.01)
    for j,a in enumerate(pts):
        b=pts[(j+1)%len(pts)]
        polygon('Flat ice facet',[a,b,center],.015,[edge,soft,facet,highlight][(j+k)%4])
    line('Sharp outer fracture',pts+[pts[0]],.025,.018,highlight)
    line('Glint ridge',[pts[0],center,pts[2]],.03,.013,thin)
bpy.ops.object.camera_add(location=(0,0,5));cam=bpy.context.object;cam.name='Front-facing flat cell camera';cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=2.15;scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=96;scene.cycles.use_denoising=False
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.world.color=(0,0,0)
allc=list(stages.values())+shards
def show(c):
    for d in allc:d.hide_render=d!=c;d.hide_viewport=d!=c
for hp,c in stages.items():
    show(c);cam.data.ortho_scale=2.15;scene.render.resolution_x=scene.render.resolution_y=512;scene.render.resolution_percentage=100
    scene.render.filepath=os.path.join(out,'iceV2-%d.png'%hp);bpy.ops.render.render(write_still=True)
for i,c in enumerate(shards):
    show(c);cam.data.ortho_scale=1.23;scene.render.resolution_x=scene.render.resolution_y=160
    scene.render.filepath=os.path.join(out,'shard-%d.png'%i);bpy.ops.render.render(write_still=True)
show(stages[2]);cam.data.ortho_scale=2.15;scene.render.resolution_x=scene.render.resolution_y=512
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Makar_Ice_Overlay_V2.blend'))
