"""Makar original ice cover 2.1: shallow heterogeneous frozen surface.
Blender 4.x: blender -b -t 6 -P render-ice.py -- --out /path
Primary coverage and fractures are transparent independent of the live chip.
"""
import bpy, math, random, sys, argparse, os
p=argparse.ArgumentParser();p.add_argument('--out',required=True)
out=os.path.abspath(p.parse_args(sys.argv[sys.argv.index('--')+1:]).out);os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if not c.objects:bpy.data.collections.remove(c)
scene=bpy.context.scene
def mat(name,rgba,base,edge,grain,patch=1):
    # Attribute describes the distance and feathering of the irregular frost on the mesh.
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgba,base);m.use_nodes=True
    n=m.node_tree.nodes;n.clear();l=m.node_tree.links
    def node(t):return n.new(t)
    def setinput(inp,v):
        if isinstance(v,(int,float,tuple)):inp.default_value=v
        else:l.new(v,inp)
    def op(kind,a,b):
        q=node('ShaderNodeMath');q.operation=kind;setinput(q.inputs[0],a);setinput(q.inputs[1],b);return q.outputs[0]
    def remap(src,a,b,c,d):
        q=node('ShaderNodeMapRange');q.clamp=True
        for inp,v in zip(q.inputs[:5],[src,a,b,c,d]):setinput(inp,v)
        return q.outputs[0]
    def noise(scale,detail,rough):
        q=node('ShaderNodeTexNoise');q.inputs['Scale'].default_value=scale;q.inputs['Detail'].default_value=detail;q.inputs['Roughness'].default_value=rough
        l.new(tex.outputs['Object'],q.inputs['Vector']);return q.outputs['Fac']
    tex=node('ShaderNodeTexCoord');frost=node('ShaderNodeAttribute');frost.attribute_name='frost'
    clouds=noise(4.3,4,.65);fine=noise(29,3,.68);micro=noise(96,2,.57)
    # Broad cloudy islands, dense frost granules, transparent gaps. No emissive contour.
    cloudy=remap(clouds,.28,.75,.015,.25*patch)
    granules=remap(fine,.39,.74,.0,grain)
    coarse=remap(clouds,.18,.82,.36,1.03)
    border=op('MULTIPLY',op('MULTIPLY',frost.outputs['Fac'],coarse),edge)
    density=op('MINIMUM',op('ADD',op('ADD',op('ADD',base,cloudy),granules),border),.94)
    # The edge feather goes to zero beyond the deliberately ragged sheet.
    mask=node('ShaderNodeAttribute');mask.attribute_name='coverage'
    density=op('MULTIPLY',density,mask.outputs['Fac'])
    # Color from grey glass to neutral-white rime, with very subtle sky blue variation.
    tint=node('ShaderNodeMixRGB');tint.blend_type='MIX';l.new(remap(op('ADD',op('MULTIPLY',clouds,.55),op('MULTIPLY',fine,.45)),.22,.82,0,1),tint.inputs[0])
    tint.inputs[1].default_value=(*rgba,1);tint.inputs[2].default_value=(.91,.96,.98,1)
    em=node('ShaderNodeEmission');l.new(tint.outputs[0],em.inputs['Color']);em.inputs['Strength'].default_value=.78
    diffuse=node('ShaderNodeBsdfPrincipled');l.new(tint.outputs[0],diffuse.inputs['Base Color'])
    diffuse.inputs['Roughness'].default_value=.46;diffuse.inputs['IOR'].default_value=1.31
    bump=node('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.018;l.new(micro,bump.inputs['Height']);l.new(bump.outputs[0],diffuse.inputs['Normal'])
    lit=node('ShaderNodeMixShader');lit.inputs[0].default_value=.40;l.new(em.outputs[0],lit.inputs[1]);l.new(diffuse.outputs[0],lit.inputs[2])
    transparent=node('ShaderNodeBsdfTransparent');mix=node('ShaderNodeMixShader');l.new(density,mix.inputs[0]);l.new(transparent.outputs[0],mix.inputs[1]);l.new(lit.outputs[0],mix.inputs[2])
    output=node('ShaderNodeOutputMaterial');l.new(mix.outputs[0],output.inputs[0])
    return m
film2=mat('Frozen glass • heterogeneous rime',(.36,.49,.54),.055,.80,.095,.66)
film1=mat('Single fractured frozen layer',(.34,.46,.50),.020,.65,.07,.48)
fissure=mat('Frosted fracture sides',(.57,.69,.73),.08,.74,.10,.37)
shadow=mat('Grey-blue depth of microfracture',(.065,.13,.17),.015,.71,.02,.03)
facet=mat('Thin cloudy splinter',(.43,.57,.62),.035,.55,.06,.31)
white=mat('Snow-white rime deposits',(.78,.86,.88),.12,.77,.11,.25)
def collection(name):
    c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
def mesh(c,name,vs,faces,material,frost,coverage=None):
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],faces);me.update()
    for an,vals in [('frost',frost),('coverage',coverage if coverage is not None else [1]*len(vs))]:
        at=me.attributes.new(an,'FLOAT','POINT')
        for i,v in enumerate(vals):at.data[i].value=v
    ob=bpy.data.objects.new(name,me);c.objects.link(ob);me.materials.append(material);return ob
def boundary(hp,N=96):
    rng=random.Random(672)
    out=[]
    for i in range(N):
        t=i*math.tau/N;ct,st=math.cos(t),math.sin(t)
        # rounded-square, lightly irregular perimeter; damaged ice loses asymmetrical pieces
        x=.915*math.copysign(abs(ct)**.45,ct);y=.915*math.copysign(abs(st)**.45,st)
        swell=1+.017*math.sin(11*t)+.009*math.sin(23*t+1)+rng.uniform(-.013,.013)
        if hp==1:
            for a,depth,width in [(2.32,.28,.20),(-.70,.32,.22),(-2.48,.19,.15),(.84,.11,.12)]:
                delta=math.atan2(math.sin(t-a),math.cos(t-a))
                swell-=depth*max(0,1-abs(delta)/width)**.72
        out.append((x*swell,y*swell))
    return out
def sheet(c,hp):
    pts=boundary(hp);N=len(pts);vs=[(0,0,0)];frost=[0];coverage=[1];faces=[]
    rings=(.38,.62,.76,.86,.94,.985,1)
    for ri,r in enumerate(rings):
        for i,(x,y) in enumerate(pts):
            a=i*math.tau/N
            # organic uneven frosted margins with an upper-left cold patch.
            enrich=.57+.21*math.sin(a*2+1.3)+.17*math.sin(a*5-.9)+.10*math.sin(a*13)
            enrich=max(.16,min(1,enrich))
            strength=[.0,.04,.25,.68,1,.78,.10][ri]
            # Diffuse snow/powder across the inner surface, not a rim outline.
            if hp==2 and ri in (1,2):strength+=.14*max(0,math.sin(a+1.1))
            if hp==1:strength*=.83
            vs.append((x*r,y*r,.002*math.sin(a*5)*r))
            frost.append(max(0,min(1,strength*enrich*1.65)))
            coverage.append(0 if ri==len(rings)-1 else 1)
    for i in range(N):faces.append((0,1+i,1+(i+1)%N))
    for j in range(len(rings)-1):
        a=1+j*N;b=a+N
        for i in range(N):k=(i+1)%N;faces.append((a+i,b+i,b+k,a+k))
    mesh(c,'Feathered irregular thin ice sheet',vs,faces,film2 if hp==2 else film1,frost,coverage)
def ribbon(c,name,pts,z,width,material,seed=1,strength=1):
    rng=random.Random(seed);dense=[]
    for j in range(len(pts)-1):
        a,b=pts[j],pts[j+1];dx=b[0]-a[0];dy=b[1]-a[1];ll=math.hypot(dx,dy);n=max(2,int(ll/.032))
        for i in range(n):
            u=i/n;wig=rng.uniform(-.007,.007)*math.sin(math.pi*u)
            dense.append((a[0]+dx*u-dy/max(ll,.001)*wig,a[1]+dy*u+dx/max(ll,.001)*wig))
    dense.append(pts[-1]);vs=[];f=[];cov=[];faces=[]
    for i,(x,y) in enumerate(dense):
        pre=dense[max(0,i-1)];nxt=dense[min(i+1,len(dense)-1)];dx=nxt[0]-pre[0];dy=nxt[1]-pre[1];ll=max(.00001,math.hypot(dx,dy))
        t=i/(len(dense)-1);w=width*(.40+.60*max(0,math.sin(math.pi*t))**.48)*rng.uniform(.65,1.30)
        for k in [-1,-.38,.20,1]:
            vs.append((x-dy/ll*w*k,y+dx/ll*w*k,z));f.append(strength*rng.uniform(.72,1) if abs(k)<.5 else .05);cov.append(0 if abs(k)>.9 else 1)
        if i:
            for k in range(3):j=(i-1)*4+k;faces.append((j,j+1,j+5,j+4))
    mesh(c,name,vs,faces,material,f,cov)
def crack(c,pts,w,seed,major=True):
    # Soft granular damage halo, dark recessed seam and a very fine intermittent mineral glint.
    ribbon(c,'Feathered crushed ice',pts,.012,w*3.2,facet,seed,.64 if major else .42)
    ribbon(c,'Recessed microfracture',pts,.018,w*.63,shadow,seed+30,.76)
    ribbon(c,'Broken mineral edge',[(x+.008,y+.005) for x,y in pts],.023,w*.88,fissure,seed+90,.92)
def patch(c,name,pts,material,strength,seed):
    # A low-opacity, mostly feathered facet rather than a hard white polygon.
    cx=sum(x for x,y in pts)/len(pts);cy=sum(y for x,y in pts)/len(pts);N=len(pts)
    vs=[(cx,cy,.008)]+[(cx+(x-cx)*.65,cy+(y-cy)*.65,.008) for x,y in pts]+[(x,y,.008) for x,y in pts]
    fs=[]
    for i in range(N):j=(i+1)%N;fs.append((0,1+i,1+j));fs.append((1+i,1+N+i,1+N+j,1+j))
    mesh(c,name,vs,fs,material,[strength]+[strength*.65]*N+[0]*N,[1]*(N+1)+[0]*N)
def build(hp):
    c=collection('Ice overlay • %d HP'%hp);sheet(c,hp)
    # Mottled frost embedded across the surface; broad shapes fade into clear live chip.
    patch(c,'Upper corner rime', [(-.88,.78),(-.52,.91),(-.18,.86),(-.31,.64),(-.58,.58),(-.80,.40)],white,.65 if hp==2 else .38,1)
    patch(c,'Frozen lower edge',[(.12,-.91),(.72,-.88),(.87,-.68),(.61,-.63),(.42,-.76)],white,.52 if hp==2 else .27,2)
    patch(c,'Faint internal frozen swirls',[(-.63,.40),(-.37,.61),(.01,.49),(.32,.20),(.16,-.06),(-.25,-.05),(-.48,.16)],facet,.17 if hp==2 else .10,3)
    if hp==2:
        crack(c,[(-.88,.53),(-.77,.52),(-.72,.40),(-.59,.36),(-.57,.25)],.009,11,False)
        crack(c,[(.86,-.52),(.74,-.56),(.62,-.45),(.50,-.48)],.008,12,False)
        crack(c,[(-.48,-.87),(-.44,-.77),(-.51,-.69)],.006,13,False)
    else:
        lines=[
          ([(-.75,.68),(-.57,.61),(-.49,.46),(-.35,.41),(-.28,.24),(-.08,.12),(.03,-.07)],.018),
          ([(-.49,.46),(-.58,.36),(-.65,.19),(-.81,.14),(-.87,.03)],.011),
          ([(-.28,.24),(-.39,.11),(-.36,-.05)],.007),
          ([(.74,-.58),(.58,-.46),(.53,-.27),(.38,-.24),(.31,-.10),(.12,.03),(.03,-.07)],.017),
          ([(.53,-.27),(.68,-.14),(.67,.01),(.81,.10)],.011),
          ([(.38,-.24),(.33,-.40),(.20,-.45)],.008),
          ([(-.68,-.65),(-.52,-.55),(-.39,-.61),(-.30,-.46),(-.11,-.34),(.03,-.07)],.013),
          ([(.67,.82),(.53,.68),(.56,.52),(.40,.38),(.35,.26)],.010),
          ([(.56,.52),(.75,.45),(.82,.30)],.007),
          ([(.03,-.07),(.03,.12),(.14,.28)],.006)
        ]
        for i,(pts,w) in enumerate(lines):crack(c,pts,w,35+i,i in (0,3,6))
        patch(c,'Fractured cloudy corner',[(-.75,.68),(-.57,.61),(-.49,.46),(-.58,.36),(-.77,.45)],white,.55,4)
        patch(c,'Crushed lower corner',[(.73,-.59),(.58,-.46),(.53,-.27),(.68,-.14),(.82,-.33)],facet,.45,5)
    return c
stages={hp:build(hp) for hp in (1,2)}
shards=[]
shapes=[[(-.22,-.51),(.24,-.34),(.28,.15),(-.10,.50),(-.29,.22)],[(-.48,-.09),(.38,-.25),(.47,.19),(.06,.39),(-.36,.22)],[(-.28,-.44),(.12,-.52),(.37,.35),(-.05,.46)],[(-.38,-.25),(.25,-.36),(.40,.22),(-.04,.45),(-.31,.08)]]
for k,pts in enumerate(shapes):
    c=collection('Ice shard %d'%k);shards.append(c)
    N=len(pts);vs=[(0,0,0)]+[(x*.72,y*.72,0) for x,y in pts]+[(x,y,0) for x,y in pts];faces=[]
    for i in range(N):j=(i+1)%N;faces.extend([(0,1+i,1+j),(1+i,1+N+i,1+N+j,1+j)])
    mesh(c,'Snow-grain shard',vs,faces,facet,[.28]+[.85]*N+[.15]*N,[1]*(N+1)+[0]*N)
    patch(c,'Cloudy chipped facet',[pts[0],pts[1],(0,.04)],white,.80,3)
    crack(c,[pts[0],(.03,.04),pts[2]],.014,55+k,False)
bpy.ops.object.camera_add(location=(0,0,5));cam=bpy.context.object;cam.name='Orthographic cell camera';cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=2.15;scene.camera=cam
def area(name,pos,power,size):
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size
    from mathutils import Vector
    o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
area('Soft daylight reflection',(-2.5,3.7,5),260,4.5);area('Cool ambient softbox',(2,-2,4),110,5)
scene.render.engine='CYCLES';scene.cycles.samples=120;scene.cycles.use_denoising=False;scene.cycles.transparent_max_bounces=12
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.world.color=(.18,.18,.18)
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
    for a in screen.areas:
        if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Makar_Ice_Overlay_V21.blend'))
