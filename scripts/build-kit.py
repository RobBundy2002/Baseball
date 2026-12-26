"""Create the editable, rigged game jersey with Blender 4.5 (bpy).
Run with Blender Python. Optionally pass -- filename.blend to retain the
control cage, armature, weights and unwrap. No player data is read.
"""
from pathlib import Path
from math import sin, cos, exp, pi
import json
import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
verts, weights, faces, uv = [], [], [], []
names = ['Spine', 'Waist', 'Yoke.L', 'Sleeve.L', 'Yoke.R', 'Sleeve.R']

def vertex(x,y,z,groups):
    verts.append((x,-z,y))
    weights.append(groups)
    return len(verts)-1

def quad(ids,coords):
    faces.append(ids)
    uv.extend(coords)

# Width, depth and sagittal offset in the athlete's trunk frame.
pattern = [
    (.030,.157,.121,0),(.063,.168,.129,0),(.075,.173,.134,0),
    (.087,.178,.139,0),(.104,.171,.132,0),(.13,.164,.123,0),
    (.178,.158,.118,0),(.228,.164,.123,.002),(.278,.178,.134,.004),
    (.304,.183,.137,.004),(.332,.191,.14,.005),(.363,.199,.144,.003),
    (.394,.203,.137,0),(.418,.201,.122,-.004),(.444,.191,.107,-.006),
    (.461,.179,.104,-.008),(.474,.159,.095,-.009),(.484,.142,.092,-.008),
    (.497,.119,.089,-.008),(.509,.098,.084,-.008),(.513,.093,.083,-.008),
    (.515,.089,.081,-.008),(.513,.085,.079,-.008),(.512,.082,.078,-.007),
    (.517,.068,.066,-.006),(.524,.055,.052,-.005)]
N=48
def body_uv(i,j):
    v=pattern[j][0]
    py=(.51-v)*1020+11 if j<=18 else [16,12,9,6,4,2,1][j-19]
    return (i/N,1-py/768)

lookup={}
def body(i,j):
    key=(i%N,j)
    if key in lookup:
        return lookup[key]
    y,w,d,offset=pattern[j]
    a=(i/N-.25)*2*pi
    s,c=sin(a),cos(a)
    # The front dips into a bound V, the back rises over the nape.
    t=max(0,min(1,(j-12)/8))
    y-=max(c,0)**3*t*t*(.064 if j<=21 else [.059,.05,.032,.021][j-22])
    gathering=exp(-((y-.104)/.063)**2)
    tension=exp(-((y-.215)/.112)**2)
    fold=(.007*sin(85*y+3*sin(4*a)+1.4*c)+.002*sin(17*a))*gathering
    fold+=.004*sin(52*y+4*s+2*sin(5*a))*tension*(.15+.85*abs(s))
    fold+=.004*sin(12*a+.4)*exp(-((y-.352)/.10)**2)*abs(s)**4
    y+=.008*gathering*sin(4*a+.31)+.004*tension*sin(6*a)
    waist=max(0,min(1,(.29-y)/.209))
    waist=waist*waist*(3-2*waist)
    lift=.26*max(0,(abs(s)-.78)/.22)*exp(-((j-14)/4.3)**2)
    idx=vertex((w+fold)*s,y,(d+fold)*c+offset,{0:1-waist-lift,1:waist,2 if s<0 else 4:lift})
    lookup[key]=idx
    return idx

for j in range(len(pattern)-1):
    for i in range(N):
        if 8<=j<16 and (i+4)%24<8:
            continue
        coords=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
        quad([body(*p) for p in coords],[body_uv(*p) for p in coords])

# Grow the sleeves from the two open armholes. A single continuous surface
# preserves a shared normal through the shoulder, even with separate UVs.
for side in [-1,1]:
    col=0 if side==-1 else 24
    ring=[(k,8) for k in range(4)]+[(4,j) for j in range(8,16)]
    ring+=[(k,16) for k in range(4,-4,-1)]+[(-4,j) for j in range(16,8,-1)]
    ring+=[(k,8) for k in range(-4,0)]
    old=[body(col+i,j) for i,j in ring]
    yoke=2 if side<0 else 4
    def sleeve_uv(i,y):
        return (.5*(i/32)+(.5 if side>0 else 0),1-y/768)
    prev=515
    for distance,radius,flex,py in [
            (.028,.092,.07,537),(.058,.090,.25,573),(.083,.086,.54,606),
            (.120,.078,.88,667),(.133,.076,.98,690),(.147,.076,1,709),
            (.157,.077,1,725),(.168,.076,1,742),(.173,.076,1,752),
            (.173,.071,1,757),(.163,.053,1,763),(.152,.041,1,766)]:
        new=[]
        for i in range(32):
            a=i*pi/16
            fold=.0038*sin(7*a+distance*13)*exp(-((distance-.088)/.053)**2)
            r=radius+fold
            x=.188+.6*distance-.8*r*cos(a)
            y=.401-.8*distance-.6*r*cos(a)
            z=-side*r*sin(a)
            w_spine=(1-flex)*(.46+.36*cos(a))*max(0,1-distance/.12)
            new.append(vertex(side*x,y,z,{0:w_spine,yoke:1-flex-w_spine,yoke+1:flex}))
        for i in range(32):
            k=(i+1)%32
            quad([old[i],old[k],new[k],new[i]],[sleeve_uv(i,prev),sleeve_uv(i+1,prev),
                sleeve_uv(i+1,py),sleeve_uv(i,py)])
        old,prev=new,py

mesh=bpy.data.meshes.new('Raglan pattern')
mesh.from_pydata(verts,[],faces)
mesh.update()
assert not mesh.validate()
layer=mesh.uv_layers.new(name='Uniform')
for loop,coord in zip(layer.data,uv):
    loop.uv=coord
kit=bpy.data.objects.new('State League jersey',mesh)
scene.collection.objects.link(kit)
for i,name in enumerate(names):
    group=kit.vertex_groups.new(name=name)
    for j,values in enumerate(weights):
        if values.get(i,0)>0:
            group.add([j],values[i],'REPLACE')
for poly in mesh.polygons:
    poly.use_smooth=True
sub=kit.modifiers.new('Tailored cloth','SUBSURF')
sub.levels=sub.render_levels=1
sub.uv_smooth='NONE'
# Bake Catmull-Clark geometry while retaining UV seams and skin weights.
evaluated=kit.evaluated_get(bpy.context.evaluated_depsgraph_get())
baked=evaluated.to_mesh()
baked.calc_loop_triangles()
points,indices=[],[]
cache={}
def mm(a):
    return round(a*10000)
for tri in baked.loop_triangles:
    for corner in tri.loops:
        i=baked.loops[corner].vertex_index
        v=baked.vertices[i]
        u,t=map(mm,baked.uv_layers.active.data[corner].uv)
        key=(i,u,t)
        if key not in cache:
            cache[key]=len(cache)
            x,z,y=v.co
            a,b,c=v.normal
            w=[0]*6
            for g in v.groups:
                w[g.group]=round(g.weight*1000)
            assert sum(k>0 for k in w)<=4 and 997<=sum(w)<=1003
            points.extend([mm(x),mm(y),mm(-z),mm(a),mm(c),mm(-b),u,t,*w])
        indices.append(cache[key])
evaluated.to_mesh_clear()
out=Path(__file__).resolve().parents[1]/'src/data/jersey.json'
out.write_text(json.dumps(dict(bones=names,vertices=points,indices=indices),separators=(',',':'))+'\n')
print(len(cache),'vertices',len(indices)//3,'triangles')
if '--' in sys.argv:
    data=bpy.data.armatures.new('Kit armature')
    rig=bpy.data.objects.new('Player',data)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.show_in_front=True
    bpy.ops.object.mode_set(mode='EDIT')
    for i,name in enumerate(names):
        bone=data.edit_bones.new(name)
        side=-1 if i<4 else 1
        bone.head=(0,0,.04) if i<2 else (side*.188,0,.401)
        bone.tail=(0,0,.45 if i==0 else .145) if i<2 else (side*(.188+.6*(.09 if i%2==0 else .32)),0,.401-.8*(.09 if i%2==0 else .32))
        if i>=2:
            bone.parent=data.edit_bones[names[0]]
    bpy.ops.object.mode_set(mode='OBJECT')
    kit.modifiers.new('Follow the athlete','ARMATURE').object=rig
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()))
