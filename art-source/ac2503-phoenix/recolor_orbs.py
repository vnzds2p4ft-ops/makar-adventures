"""Recolor the same existing approved solid board ornaments; no changes to silhouettes."""
import bpy,sys,os,math
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];src,out=map(Path,args[:2])
def linear(c):return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
for name,material,rgb in [('phoenix-coral','Coral enamel',(.99,.53,.37)),('phoenix-aqua','Aquamarine enamel',(.025,.66,.61))]:
 bpy.ops.wm.open_mainfile(filepath=str(src/name/(name+'.blend')))
 scene=bpy.context.scene;root=bpy.data.objects['Rigid model pivot']
 ma=bpy.data.materials[material];ma.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=tuple(linear(v) for v in rgb)+(1,)
 os.makedirs(out/name,exist_ok=True);root.rotation_euler.z=0;bpy.ops.wm.save_as_mainfile(filepath=str(out/name/(name+'.blend')),compress=True)
 scene.render.threads=3
 for idx in range(96):
  root.rotation_euler.z=idx*math.tau/96;bpy.context.view_layer.update()
  scene.render.filepath=str(out/name/f'{idx:03}.png');bpy.ops.render.render(write_still=True)
  print('DONE',name,idx,flush=True)
