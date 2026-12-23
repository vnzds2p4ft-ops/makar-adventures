"""AC.25.06 — preserve the original game jewel and render physically layered charge art.
Run with Blender: -b <AC25.01B sphere.blend> -t 8 -P render_sphere.py -- <output>.
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1];os.makedirs(out,exist_ok=True)
s=bpy.context.scene
root=bpy.data.objects['Rigid model pivot']
globe=bpy.data.objects['Solid rotating galaxy globe']
# Preserve the gilded orbit silhouette and the original UV spiral. Give the
# globe physical clearance to swell to the rim instead of stretching poles.
globe.scale=(.625,)*3
root.rotation_euler.z=0
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.render.resolution_x=s.render.resolution_y=256
s.cycles.samples=96
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'sphere-2506.blend'),compress=True)
def render(name,size):
 s.render.resolution_x=s.render.resolution_y=size
 s.render.filepath=os.path.join(out,name+'.png')
 bpy.ops.render.render(write_still=True)
 print('DONE',name,flush=True)
render('idle',256)
rings=[o for o in root.children if o.name.startswith(('Thick golden orbit','Raised gold ring','Ring underside'))]
assert len(rings)==3,[o.name for o in root.children]
# Render isolated front/back orbit meshes from the same original geometry.
# A semicircle behind the globe must be able to be occluded by the growing core.
def bisected(obj, keep_positive):
 clone=obj.copy();clone.data=obj.data.copy();s.collection.objects.link(clone)
 bm=bmesh.new();bm.from_mesh(clone.data)
 bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.000001,
    plane_co=(0,0,0),plane_no=(0,1,0),clear_inner=keep_positive,clear_outer=not keep_positive)
 bm.to_mesh(clone.data);bm.free();clone.data.update()
 clone.name=obj.name+(' back' if keep_positive else ' front')
 return clone
front=[bisected(o,False) for o in rings]
back=[bisected(o,True) for o in rings]
for o in rings+front+back:o.hide_render=True
render('core',256)
globe.hide_render=True
for o in back:o.hide_render=False
render('ring-back',256)
for o in back:o.hide_render=True
for o in front:o.hide_render=False
render('ring-front',256)
for o in front:o.hide_render=True
for o in rings:o.hide_render=False
globe.hide_render=False
# Full rigid model at idle and all 96 orientations, exact same silhouette.
s.cycles.samples=64
for idx in range(96):
 root.rotation_euler.z=idx/96*math.tau
 bpy.context.view_layer.update()
 render(f'{idx:03}',128)
