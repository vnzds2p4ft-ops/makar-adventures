"""Square Ice 2.2 — 100% cell-aligned thin matte ice cover, independent of live chip."""
import bpy, math, os, sys, random, argparse
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',required=True);out=os.path.abspath(p.parse_args(sys.argv[sys.argv.index('--')+1:]).out);os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
for c in list(bpy.data.collections):
 if not c.objects:bpy.data.collections.remove(c)
def make_material(name,lo,hi,noiseScale=4,grain=.15):
 m=bpy.data.materials.new(name);m.diffuse_color=(*lo,.45);m.use_nodes=True;n=m.node_tree.nodes;n.clear();l=m.node_tree.links
 def node(t):return n.new(t)
 def wire(inp,v):
  if isinstance(v,(tuple,float,int)):inp.default_value=v
  else:l.new(v,inp)
 def mathop(k,a,b):
  q=node('ShaderNodeMath');q.operation=k;wire(q.inputs[0],a);wire(q.inputs[1],b);return q.outputs[0]
 tc=node('ShaderNodeTexCoord');noise=node('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=noiseScale;noise.inputs['Detail'].default_value=2.4;noise.inputs['Roughness'].default_value=.58;l.new(tc.outputs['Object'],noise.inputs['Vector'])
 a=node('ShaderNodeAttribute');a.attribute_name='ice_alpha';b=node('ShaderNodeAttribute');b.attribute_name='ice_tone'
 mod=mathop('ADD',1-grain,mathop('MULTIPLY',noise.outputs['Fac'],grain*2))
 opacity=mathop('MINIMUM',.94,mathop('MULTIPLY',a.outputs['Fac'],mod))
 color=node('ShaderNodeMixRGB');color.inputs[1].default_value=(*lo,1);color.inputs[2].default_value=(*hi,1);l.new(b.outputs['Fac'],color.inputs[0])
 em=node('ShaderNodeEmission');l.new(color.outputs[0],em.inputs['Color']);em.inputs['Strength'].default_value=1
 tr=node('ShaderNodeBsdfTransparent');mix=node('ShaderNodeMixShader');l.new(opacity,mix.inputs[0]);l.new(tr.outputs[0],mix.inputs[1]);l.new(em.outputs[0],mix.inputs[2]);end=node('ShaderNodeOutputMaterial');l.new(mix.outputs[0],end.inputs[0])
 return m
palettes={
 'D':(make_material('D • matte translucent blue-grey ice',(.28,.45,.55),(.78,.88,.93),3.5,.17),make_material('D • soft crystal planes',(.41,.60,.72),(.88,.95,.98),4.8,.17),make_material('D • cool recessed fracture',(.05,.16,.24),(.27,.43,.53),8,.12))}
def mesh(c,name,vs,faces,mat,den,tone):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],faces);me.update()
 for an,vals in [('ice_alpha',den),('ice_tone',tone)]:
  at=me.attributes.new(an,'FLOAT','POINT')
  for i,v in enumerate(vals):at.data[i].value=max(0,min(1,v))
 ob=bpy.data.objects.new(name,me);c.objects.link(ob);me.materials.append(mat);return ob
def patch(c,v,name,pts,strength=.4,soft=.52,z=.018,t=.8,shade=False):
 mat=palettes[v][0 if shade else 1];cx=sum(x for x,y in pts)/len(pts);cy=sum(y for x,y in pts)/len(pts);N=len(pts)
 vs=[(cx,cy,z)]+[(cx+(x-cx)*soft,cy+(y-cy)*soft,z) for x,y in pts]+[(x,y,z) for x,y in pts]
 faces=[]
 for i in range(N):j=(i+1)%N;faces.extend([(0,1+i,1+j),(1+i,1+N+i,1+N+j,1+j)])
 mesh(c,name,vs,faces,mat,[strength]+[strength*.72]*N+[.0]*N,[t]+[t*.8]*N+[t*.7]*N)
def path(c,v,name,pts,width,z,alpha,mat,tone=1,seed=1):
 rng=random.Random(seed);dense=[]
 for j in range(len(pts)-1):
  a,b=pts[j],pts[j+1];dx=b[0]-a[0];dy=b[1]-a[1];le=math.hypot(dx,dy);n=max(2,int(le/.037))
  for i in range(n):
   u=i/n;wig=rng.uniform(-.004,.004)*math.sin(math.pi*u)
   dense.append((a[0]+dx*u-dy/max(le,.001)*wig,a[1]+dy*u+dx/max(le,.001)*wig))
 dense.append(pts[-1]);vs=[];den=[];tn=[];faces=[]
 for i,(x,y) in enumerate(dense):
  pre=dense[max(0,i-1)];nxt=dense[min(i+1,len(dense)-1)];dx=nxt[0]-pre[0];dy=nxt[1]-pre[1];le=max(.001,math.hypot(dx,dy));t=i/(len(dense)-1)
  w=width*(.25+.75*math.sin(math.pi*t)**.5)*rng.uniform(.84,1.15)
  for k in [-1,-.35,.35,1]:
   vs.append((x-dy/le*w*k,y+dx/le*w*k,z));den.append(0 if abs(k)==1 else alpha*(.52+.48*math.sin(math.pi*t)**.35));tn.append(tone)
  if i:
   for k in range(3):j=(i-1)*4+k;faces.append((j,j+1,j+5,j+4))
 mesh(c,name,vs,faces,mat,den,tn)
# Exact tile alignment: the 2.08 frame gives ~97.1% visible width, 99.1% at runtime x1.02.
# A square crystalline sheet, not a round frame or a block. Corners stay geometric.
outline2=[(-1.008,.985),(-.80,1.012),(-.48,1.010),(-.14,1.010),(.32,1.010),(.74,1.008),(1.008,.988),(1.005,.70),(1.012,.31),(1.009,-.10),(1.008,-.62),(.997,-.995),(.68,-1.010),(.21,-1.010),(-.25,-1.010),(-.71,-1.009),(-1.007,-.991),(-1.009,-.72),(-1.011,-.36),(-1.009,.08),(-1.010,.56)]
# Damage removes a couple of thin chips, but most of the remaining layer still occupies the entire cell.
outline1=[(-1.008,.73),(-.79,1.011),(-.49,1.010),(-.14,1.010),(.32,1.010),(.74,1.008),(1.008,.988),(1.005,.70),(1.012,.31),(1.009,-.10),(1.008,-.54),(.79,-.69),(.74,-.88),(.51,-1.010),(-.25,-1.010),(-.71,-1.009),(-1.007,-.991),(-1.009,-.72),(-1.011,-.36),(-1.009,.08),(-1.010,.56)]
def body_square(c,hp):
 pts=outline2 if hp==2 else outline1;N=len(pts);vs=[(0,0,0)];f=[.170 if hp==2 else .100];tone=[.59];faces=[]
 # Most of the sheet is one gently tinted frozen plane. Only the last 10% has geometric edge relief.
 for j,r in enumerate([.35,.70,.86,.95,.99,1]):
  for i,(x,y) in enumerate(pts):
   ang=math.atan2(y,x)
   corner=(.5+.5*math.sin(ang*4-math.pi/2))**.65
   lit=.52+.37*max(0,math.sin(ang+.75))+.07*math.sin(ang*9)
   base=.165 if hp==2 else .088
   profile=[.015,.027,.048,.115,.25,.15][j]
   den=base+profile*(.62+.55*corner+.16*math.sin(ang*3))
   if hp==1:den=base+(den-base)*.65
   # Crisp silhouette, only a single antialiased texel at the extreme edge.
   if j==5:den=.075 if hp==2 else .05
   vs.append((x*r,y*r,.003*r));f.append(den);tone.append(lit)
 for i in range(N):faces.append((0,1+(i+1)%N,1+i))
 for j in range(5):
  a=1+j*N;b=a+N
  for i in range(N):k=(i+1)%N;faces.append((a+i,a+k,b+k,b+i))
 mesh(c,'Full rectangular transparent matte sheet',vs,faces,palettes['D'][0],f,tone)
def facet(c,name,pts,alpha,tone,z):
 # A flat faceted plane has a crisp outline but a softer matte interior. It blends into
 # the full square surface and never casts a separate block-shadow.
 n=len(pts);cx=sum(x for x,y in pts)/n;cy=sum(y for x,y in pts)/n
 vs=[(cx,cy,z)]+[(x,y,z) for x,y in pts]
 mesh(c,name,vs,[(0,i+1,(i+1)%n+1) for i in range(n)],palettes['D'][1],[alpha*.76]+[alpha*(.88 if i%2 else 1.0) for i in range(n)],[tone]+[tone*.89 if i%2 else tone for i in range(n)])
def build_square(hp):
 c=bpy.data.collections.new('Square matte ice • %d HP'%hp);scene.collection.children.link(c);body_square(c,hp)
 s=1 if hp==2 else .68
 # Interrupted angular material faces reach actual corners and stay flat. No heavy contour.
 fs=[
 ([(-1.008,.985),(-.80,1.012),(-.56,.94),(-.70,.78),(-.91,.69),(-1.010,.56)],.36,.96),
 ([(-.80,1.012),(-.48,1.010),(-.14,1.010),(-.34,.93),(-.56,.94)],.24,.84),
 ([(-.70,.78),(-.56,.94),(-.34,.93),(-.42,.73),(-.88,.42),(-.91,.69)],.18,.84),
 ([(-1.010,.56),(-.91,.69),(-.88,.42),(-1.009,.08)],.18,.66),
 ([(.32,1.010),(.74,1.008),(1.008,.988),(.86,.82),(.67,.75),(.58,.90)],.31,.84),
 ([(1.008,.988),(1.005,.70),(1.012,.31),(.91,.39),(.84,.65),(.86,.82)],.23,.70),
 ([(-1.009,-.72),(-1.007,-.991),(-.71,-1.009),(-.63,-.88),(-.82,-.68)],.26,.66),
 ([(-.71,-1.009),(-.25,-1.010),(.21,-1.010),(-.11,-.93),(-.63,-.88)],.17,.65),
 ([(.997,-.995),(.68,-1.010),(.21,-1.010),(.53,-.90),(.72,-.66),(.89,-.78)],.33,.87),
 ([(1.008,-.62),(.997,-.995),(.89,-.78),(.72,-.66),(.82,-.44),(.94,-.51)],.24,.80),
 ([(.86,.82),(.67,.75),(.47,.55),(.79,.42),(.84,.65)],.14,.73)]
 for i,(pts,alpha,t) in enumerate(fs):
  # Broken corners omit missing facets rather than drawing ice over their chipped silhouette.
  if hp==1 and i in (0,6,8,9):continue
  if hp==1 and i==4:alpha*=.74
  facet(c,'Matte angular edge plane '+str(i),pts,alpha*s,t,.013+.0007*i)
 # Gentle broad surface opacity and irregular but low-contrast crystalline patches,
 # enough to recognize the frozen chip without covering its color or making snowflakes.
 patch(c,'D','Diffused ice surface', [(-.96,.64),(-.59,.92),(-.20,.81),(.12,.57),(.37,.19),(.24,-.02),(-.20,.05),(-.61,.27)], .14*s,.61,z=.028,t=.95)
 patch(c,'D','Soft matte lower ice cloud',[(.91,-.34),(.57,-.76),(.22,-.83),(-.10,-.64),(.11,-.44),(.47,-.43)],.10*s,.60,z=.029,t=.82)
 patch(c,'D','Subtle polygonal ice density across centre',[(-.23,.70),(.21,.75),(.62,.43),(.40,.17),(.03,.19),(-.16,.43)],.09*s,.89,z=.027,t=.88)
 m,r,d=palettes['D']
 # Small broken highlights on *parts* of the upper edge, no full glowing outline.
 path(c,'D','Top-left diffused facet light',[(-.96,.97),(-.79,.985),(-.58,.97),(-.35,.987)],.026,.032,.49*s,r,.95,11)
 path(c,'D','Top-right corner facet light',[(.73,.985),(.95,.975),(.967,.82)],.027,.032,.42*s,r,.91,12)
 if hp==2:
  # Quiet first-stage stress detail; the complete cover is still unmistakable at 70 px.
  lines=[([(-.98,.57),(-.80,.48),(-.74,.31),(-.63,.36)],.009),([(.98,-.53),(.80,-.47),(.69,-.56)],.010),([(-.57,-.98),(-.51,-.84),(-.40,-.73)],.007)]
 else:
  # A branching fine fracture network with matte, low saturation highlights.
  lines=[
    ([(-.80,.85),(-.61,.66),(-.52,.41),(-.28,.35),(-.18,.14),(.01,-.03)],.016),
    ([(-.52,.41),(-.67,.24),(-.83,.30),(-.95,.16)],.009),
    ([(-.18,.14),(-.29,-.02),(-.20,-.16)],.007),
    ([(.86,-.67),(.64,-.51),(.51,-.31),(.30,-.28),(.22,-.11),(.01,-.03)],.017),
    ([(.51,-.31),(.64,-.12),(.82,-.04),(.95,.14)],.011),
    ([(-.69,-.95),(-.58,-.70),(-.39,-.58),(-.36,-.42),(-.19,-.25),(.01,-.03)],.013),
    ([(.59,.96),(.45,.73),(.51,.55),(.36,.40),(.28,.23)],.011),
    ([(.51,.55),(.70,.51),(.82,.32)],.008)]
 for j,(pts,w) in enumerate(lines):
  # thinner and less white than concept C; surface damage rather than fluorescent linework.
  path(c,'D','Crushed translucent ice',pts,w*2.4,.040,.20 if hp==2 else .29,r,.70,71+j)
  path(c,'D','Hairline fracture recess',pts,w*.75,.045,.62,d,.22,121+j)
  path(c,'D','Light on fracture',[(x-.006,y+.006) for x,y in pts],w*.63,.05,.68 if hp==1 else .56,r,.92,151+j)
 if hp==1:
  facet(c,'Exposed angled upper chipped face',[(-1.008,.73),(-.79,1.011),(-.59,.88),(-.75,.67)],.28,.9,.033)
  facet(c,'Angled lower-right fractured face',[(1.008,-.54),(.79,-.69),(.74,-.88),(.51,-1.010),(.65,-.64),(.90,-.38)],.23,.83,.033)
 return c
stages={hp:build_square(hp) for hp in (2,1)}
# Four flat material shards matching the matte surface. Reusable for existing timed fracture motion.
shards=[]
for k,pts in enumerate([[(-.25,-.46),(.25,-.30),(.35,.15),(-.10,.48),(-.32,.19)],[(-.47,-.08),(.37,-.24),(.45,.19),(.06,.38),(-.35,.22)],[(-.29,-.44),(.13,-.50),(.37,.35),(-.04,.45)],[(-.37,-.24),(.24,-.35),(.40,.20),(-.04,.43),(-.31,.08)]]):
 c=bpy.data.collections.new('Matte ice shard '+str(k));scene.collection.children.link(c);shards.append(c)
 facet(c,'Pale frosted thin shard',pts,.61,.83,0)
 for i,a in enumerate(pts):
  if i%2==k%2:facet(c,'Angular shard reflection',[a,pts[(i+1)%len(pts)],(.02,.01)],.28,.93,.008)
 path(c,'D','Matte fractured edge',[pts[0],(.02,.01),pts[2]],.018,.015,.58,palettes['D'][1],.91,21+k)
bpy.ops.object.camera_add(location=(0,0,5));cam=bpy.context.object;cam.name='Exact tile frame';cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=2.08;scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=120;scene.cycles.use_denoising=False;scene.cycles.transparent_max_bounces=16
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.world.color=(0,0,0)
allc=list(stages.values())+shards
def show(c):
 for d in allc:d.hide_render=d!=c;d.hide_viewport=d!=c
scene.render.resolution_percentage=100
for hp,c in stages.items():
 show(c);cam.data.ortho_scale=2.08;scene.render.resolution_x=scene.render.resolution_y=512;scene.render.filepath=os.path.join(out,f'iceV2-{hp}.png');bpy.ops.render.render(write_still=True)
for i,c in enumerate(shards):
 show(c);cam.data.ortho_scale=1.20;scene.render.resolution_x=scene.render.resolution_y=160;scene.render.filepath=os.path.join(out,f'shard-{i}.png');bpy.ops.render.render(write_still=True)
show(stages[2]);cam.data.ortho_scale=2.08;scene.render.resolution_x=scene.render.resolution_y=512
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Makar_Square_Ice_V22.blend'))
