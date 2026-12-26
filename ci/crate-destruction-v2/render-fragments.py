"""Blender fragment render: run render-crate.py first, then:
blender -b Makar_Crate_3D_V1.blend -t 6 -P render-fragments.py -- --out /path
Uses the same original crate wood shaders, camera direction and lighting.
"""
import bpy, os, sys, argparse, math
from mathutils import Vector
p=argparse.ArgumentParser()
p.add_argument('--out', required=True)
out=os.path.abspath(p.parse_args(sys.argv[sys.argv.index('--')+1:]).out)
os.makedirs(out,exist_ok=True)
scene=bpy.context.scene
if 'Golden end grain' not in bpy.data.materials:
    m=bpy.data.materials['Amber edge timber'].copy();m.name='Golden end grain'
    for n in m.node_tree.nodes:
        if n.type=='VALTORGB':
            for e in n.color_ramp.elements:e.color=tuple(min(1,v*1.20) for v in e.color[:3])+(1,)
for c in bpy.data.collections:
    if c.name.startswith('Crate •'):
        c.hide_render=True;c.hide_viewport=True
collection=bpy.data.collections.new('Crate fracture geometry')
scene.collection.children.link(collection)
def frag(name,points,depth,mat,bevel,tilt):
    n=len(points);verts=[(x,y,z) for y in (-depth/2,depth/2) for x,z in points]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);collection.objects.link(o)
    o.data.materials.append(bpy.data.materials[mat]);o.data.materials.append(bpy.data.materials['Golden end grain'])
    for i,poly in enumerate(mesh.polygons):
        if i>=2 and abs(poly.normal.z)>.42:poly.material_index=1
    b=o.modifiers.new('Rounded fracture edges','BEVEL');b.width=bevel;b.segments=3;b.limit_method='ANGLE';o.modifiers.new('Weighted face normals','WEIGHTED_NORMAL')
    o.rotation_euler=tilt
    return o
# Long brace, wide rail, two broken planks, splinter and end chip.
specs=[
 ('brace',[(-.12,-.50),(.12,-.50),(.12,.44),(.05,.30),(-.015,.52),(-.07,.33),(-.12,.39)],.14,'Toasted amber beam',.028,(.18,-.43,.08),1.18),
 ('rail',[(-.19,-.37),(.18,-.37),(.20,.34),(.09,.22),(.015,.39),(-.10,.25),(-.19,.34)],.20,'Amber edge timber',.035,(.13,.44,-.12),1.04),
 ('plankA',[(-.21,-.57),(-.09,-.45),(.00,-.57),(.08,-.39),(.19,-.49),(.19,.54),(-.21,.54)],.14,'Honey cedar 1',.025,(.13,-.16,.11),1.25),
 ('plankB',[(-.19,-.48),(.18,-.48),(.18,.44),(.08,.29),(-.03,.51),(-.08,.25),(-.19,.35)],.17,'Honey cedar 2',.024,(-.11,.26,-.16),1.13),
 ('splinter',[(-.11,-.42),(.05,-.30),(.11,.19),(-.015,.46),(-.055,.08)],.075,'Honey cedar 3',.012,(.16,.30,.08),1.02),
 ('chip',[(-.21,-.18),(-.06,-.24),(.22,-.02),(.13,.20),(-.18,.12)],.125,'Golden end grain',.022,(-.18,-.48,.24),.68),
]
objects=[frag(n,pts,depth,mat,b,t) for n,pts,depth,mat,b,t,scale in specs]
scene.render.resolution_x=192;scene.render.resolution_y=192;scene.render.resolution_percentage=100
scene.cycles.samples=72;scene.cycles.use_denoising=False
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
cam=scene.camera
for o,spec in zip(objects,specs):
    for node in objects:node.hide_render=node!=o;node.hide_viewport=node!=o
    cam.data.ortho_scale=spec[-1]
    scene.render.filepath=os.path.join(out,spec[0]+'.png')
    bpy.ops.render.render(write_still=True)
for i,o in enumerate(objects):
    o.hide_render=False;o.hide_viewport=False;o.location.x=(i-2.5)*1.1
cam.data.ortho_scale=7.4
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Makar_Crate_Fragments_V2.blend'))
