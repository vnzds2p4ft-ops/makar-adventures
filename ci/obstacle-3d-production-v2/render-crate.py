"""Original Makar's Adventures crate, three durability states.
Blender 4.3: blender -b -t 4 -P render-crate.py -- --out /path/to/output
No external meshes or texture files required.
"""
import bpy, math, os, sys, argparse, random
from mathutils import Vector
p=argparse.ArgumentParser(); p.add_argument('--out', required=True)
out=os.path.abspath(p.parse_args(sys.argv[sys.argv.index('--')+1:]).out)
os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if not c.objects: bpy.data.collections.remove(c)
scene=bpy.context.scene
def material(name, rgb, grain=False, metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    n=m.node_tree.nodes;l=m.node_tree.links;b=n.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Roughness'].default_value=.58 if not metal else .48;b.inputs['Metallic'].default_value=metal
    if grain:
        coord=n.new('ShaderNodeTexCoord'); mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(5,5,0.55)
        l.new(coord.outputs['Generated'],mapping.inputs[0]); noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=3.3;noise.inputs['Detail'].default_value=1.5;noise.inputs['Roughness'].default_value=.52;l.new(mapping.outputs[0],noise.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.14;ramp.color_ramp.elements[0].color=(*(v*.68 for v in rgb),1);ramp.color_ramp.elements[1].position=.88;ramp.color_ramp.elements[1].color=(*(min(1,v*1.18) for v in rgb),1);l.new(noise.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],b.inputs['Base Color'])
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.11;bump.inputs['Distance'].default_value=.018;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],b.inputs['Normal'])
    return m
plank=[material('Honey cedar %d'%i, c,True) for i,c in enumerate([(0.48,.235,.076),(.60,.315,.116),(.53,.27,.09),(.64,.35,.13)])]
frame=material('Amber edge timber',(.68,.34,.103),True); brace=material('Toasted amber beam',(.75,.412,.145),True); end=material('Golden end grain',(.72,.39,.145),True)
dark=material('Deep wooden joints',(.13,.045,.015)); crack=material('Carved wood grain',(.27,.112,.035)); grainlight=material('Soft cut wood edge',(.80,.47,.19))
metal=material('Brushed antiqued bronze',(.38,.19,.075),False,.58); cap=material('Bronze highlight',(.71,.42,.151),False,.56)
current=None
def place(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    current.objects.link(o)
    return o
def finish(o,mat,bevel):
    o.data.materials.append(mat)
    if bevel:
        b=o.modifiers.new('Rounded hand-crafted edges','BEVEL');b.width=bevel;b.segments=4
        b.affect='EDGES';b.limit_method='ANGLE'
        o.modifiers.new('Weighted face normals','WEIGHTED_NORMAL')
    return place(o)
def box(name,loc,dims,mat,bevel=.035,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler[1]=angle
    return finish(o,mat,bevel)
def xz_prism(name,pts,yfront,yback,mat,bev=.014):
    n=len(pts);verts=[(x,y,z) for y in (yfront,yback) for x,z in pts]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);return finish(o,mat,bev)
def beam(name,a,b,width,depth,y,mat):
    dx=b[0]-a[0];dz=b[1]-a[1]
    return box(name,((a[0]+b[0])/2,y,(a[1]+b[1])/2),(width,depth,math.hypot(dx,dz)),mat,.043,math.atan2(dx,dz))
def pin(x,z,y=-.864):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.046,depth=.035,location=(x,y,z),rotation=(math.pi/2,0,0))
    o=bpy.context.object;o.name='Rounded bronze pin';finish(o,metal,.009)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=(x,y-.018,z))
    o=bpy.context.object;o.name='Bronze head';o.scale=(.034,.013,.034);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);finish(o,cap,0)
def curve(name,points,mat,r=.009):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=8;c.bevel_depth=r;c.bevel_resolution=2
    s=c.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
    for bp,pt in zip(s.bezier_points,points):
        bp.co=pt;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c);scene.collection.objects.link(o);o.data.materials.append(mat);place(o)
def build(hp):
    global current
    current=bpy.data.collections.new('Crate • %d HP'%hp);scene.collection.children.link(current)
    # The sealed box is assembled from separate thick bevelled boards, not a flat plane.
    box('Inner wooden body',(0,0,0),(1.39,1.13,1.28),dark,.065)
    for i,x in enumerate([-.525,-.175,.175,.525]):
        if hp==1 and i==2:
            xz_prism('Fractured front slat',[(x-.163,-.60),(x+.163,-.60),(x+.163,.67),(x+.05,.67),(x+.01,.43),(x-.065,.52),(x-.115,.19),(x-.163,.34)],-.678,-.49,plank[i])
            # Visible puncture and end-grain splinter, polygon carved in silhouette.
        else:
            box('Front vertical slat %d'%i,(x,-.605,0),(.327,.155,1.37),plank[i],.027)
        box('Back slat %d'%i,(x,.605,0),(.327,.155,1.37),plank[(i+2)%4],.026)
        box('Top longitudinal slat %d'%i,(x,0,.685),(.328,1.24,.14),plank[(i+1)%4],.027)
    for j,y in enumerate([-.425,-.14,.14,.425]):
        for s in (-1,1):
            box('Side vertical slat',(s*.676,y,0),(.16,.265,1.36),plank[(j+(s==1))%4],.027)
    # Strong silhouette: corner beams and rails surround the wood.
    for sx in (-1,1):
        for sy in (-1,1):
            box('Structural corner post',(sx*.687,sy*.605,0),(.175,.19,1.43),frame,.043)
    for z in (-.632,.632):
        for sy in (-1,1):
            if hp==1 and z>0 and sy==-1:
                xz_prism('Chipped top rail L',[(-.82,z-.104),(-.03,z-.104),(.035,z-.035),(-.025,z+.10),(-.82,z+.10)],-.789,-.62,frame,.025)
                xz_prism('Chipped top rail R',[(.19,z-.104),(.82,z-.104),(.82,z+.10),(.13,z+.10),(.24,z+.02)],-.789,-.62,frame,.025)
            else:
                box('Wide front/back rail',(0,sy*.706,z),(1.65,.196,.214),frame,.043)
        for sx in (-1,1):
            box('Side rail',(sx*.755,0,z),(.18,1.38,.214),frame,.042)
    if hp>=2:
        beam('Primary diagonal reinforcement',(-.60,-.50),(.60,.50),.235,.135,-.765,brace)
    if hp==3:
        beam('Secondary crossing reinforcement',(-.60,.50),(.60,-.50),.235,.13,-.813,brace)
        for x in (-.605,.605):
            for z in (-.50,.50): pin(x,z,-.882 if x*z<0 else -.835)
    elif hp==2:
        # Small broken end of the missing reinforcement, not a painted crack.
        beam('Broken strap remnant',(-.60,.50),(-.30,.25),.22,.128,-.782,brace)
        for x,z in [(-.59,-.50),(.59,.50),(-.59,.50)]:pin(x,z,-.839)
    else:
        # Broad break in a plank + missing upper rail section communicates final durability.
        beam('Remaining broken brace',(-.60,-.50),(-.35,-.30),.215,.126,-.765,brace)
        pin(-.59,-.50,-.835);pin(.59,-.63,-.804)
        curve('Splinter highlight',[(.11,-.691,.38),(.11,-.688,.22),(.095,-.689,.07)],grainlight,.010)
        curve('Crack on weakened slat',[(-.225,-.687,.39),(-.265,-.687,.13),(-.23,-.687,-.05),(-.285,-.687,-.25)],crack,.012)
    # Few hand-placed simplified wood details, designed to remain matte at tile size.
    for x,z in [(-.51,.25),(-.18,-.29),(.50,-.23)]:
        curve('Sweeping carved grain',[(x-.042,-.687,z-.13),(x-.058,-.687,z-.02),(x-.020,-.687,z+.096)],crack,.007)
        curve('Soft grain highlight',[(x+.04,-.687,z-.11),(x+.018,-.687,z+.04),(x+.04,-.687,z+.14)],grainlight,.006)
    return current
stages={i:build(i) for i in (1,2,3)}
# Orthographic shot: matching cell silhouette, small top and side reveal.
bpy.ops.object.camera_add(location=(2.75,-9.0,3.65));cam=bpy.context.object;cam.name='Tile orthographic camera';cam.rotation_euler=(Vector((0,0,.0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.19;scene.camera=cam
def light(name,loc,energy,color,size):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
light('Warm key',(-3.5,-4.8,6.5),580,(1,.88,.72),4.3)
light('Cool soft fill',(4,-3,3.2),230,(.80,.92,1),4)
light('Golden rim',(-2,3.1,5),300,(1,.80,.58),3.5)
scene.world.color=(.23,.23,.23)
scene.render.engine='CYCLES';scene.cycles.samples=96;scene.cycles.use_denoising=False
scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
try: scene.view_settings.look='AgX - Medium High Contrast'
except ValueError: pass
def show(hp):
    for k,c in stages.items():c.hide_render=(k!=hp);c.hide_viewport=(k!=hp)
for hp in (3,2,1):
    show(hp);scene.render.filepath=os.path.join(out,'crate-%d.png'%hp);bpy.ops.render.render(write_still=True)
show(3)
bpy.ops.object.select_all(action='DESELECT')
# Open with crate preview camera; all three named collections remain editable.
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Makar_Crate_3D_V1.blend'))
