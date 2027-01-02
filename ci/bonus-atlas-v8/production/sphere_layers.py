import bpy,bmesh,sys,os
s=bpy.context.scene;out=os.path.abspath(sys.argv[sys.argv.index('--')+1]);os.makedirs(out,exist_ok=True)
s.render.resolution_x=s.render.resolution_y=256;s.render.resolution_percentage=100;s.cycles.samples=24;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.13;s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
upper=bpy.data.objects['Upper celestial hemisphere'];lower=bpy.data.objects['Lower celestial hemisphere'];ring=bpy.data.objects['Separate stationary gold orbit']
def half(negative):
 ob=ring.copy();ob.data=ring.data.copy();s.collection.objects.link(ob);bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.000001,plane_co=(0,0,0),plane_no=(0,1,0),clear_inner=not negative,clear_outer=negative);bm.to_mesh(ob.data);bm.free();ob.data.update();return ob
front=half(True);back=half(False);objs=[upper,lower,ring,front,back]
def render(name,visible):
 for o in objs:o.hide_render=o not in visible
 s.render.filepath=os.path.join(out,name+'.png');bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
render('full',[upper,lower,ring]);render('core',[upper,lower]);render('upper',[upper]);render('lower',[lower]);render('ring',[front]);render('ring-back',[back])
