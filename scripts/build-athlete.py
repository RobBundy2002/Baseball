"""Blender 4.5 | python scripts/build-athlete.py -- MH_DIRECTORY OUTPUT.blend
Uses the same CC0 MakeHuman base, rig and targets as athlete-rig.py. Only
neutral geometry is baked. No player records or portraits are inputs.
"""
import json, sys
from math import sin, cos, exp, atan2
from pathlib import Path
import bpy, bmesh
from mathutils import Vector

source, save = map(Path, sys.argv[sys.argv.index('--')+1:])
rig = json.loads((source/'default.mhskel').read_text())
weights = json.loads((source/'default_weights.mhw').read_text())['weights']
verts, faces = [], []
for row in (source/'base.obj').read_text().splitlines():
    if row.startswith('v '):
        verts.append(Vector(tuple(map(float,row.split()[1:])))*.1)
    elif row.startswith('g '):
        group=row.split()[1]
    elif row.startswith('f ') and group=='helper-tights':
        faces.append([int(x.split('/')[0])-1 for x in row.split()[1:]])
ids = sorted(set(sum(faces,[])))
index = {i:j for j,i in enumerate(ids)}
def mix(a,b,f): return a+(b-a)*f
def smooth(x,a,b):
    u=max(0,min(1,(x-a)/(b-a)))
    return u*u*(3-2*u)
def bell(x,c,w): return exp(-((x-c)/w)**2)
def xyz(p): return (p[0],-p[2],p[1])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
def bake(sex,shift):
    points=[p.copy() for p in verts]
    for name,f in [('caucasian-'+sex+'-young',1),('universal-'+sex+'-young-maxmuscle-averageweight',.45)]:
        for row in (source/(name+'.target')).read_text().splitlines():
            if not row or row.startswith('#'): continue
            i,*d=row.split()
            points[int(i)]+=Vector(tuple(map(float,d)))*(.1*f)
    def joint(name):
        idx=rig['joints'][rig['bones'][name+'.L']['head']]
        return sum((points[i] for i in idx),Vector())/len(idx)
    hip,knee,foot,shoulder,elbow,wrist=map(joint,('upperleg01','lowerleg01','foot','upperarm01','lowerarm01','wrist'))
    female=sex=='female'
    pivot=.167 if female else .186
    # Common bind lengths make the captured game poses interchangeable.
    down=Vector((0,-1,0))
    out=Vector((.60,-.80,0))
    h=Vector((.092,-.032,0))
    s=Vector((pivot,.401,0))
    def segment(p,a,b,to,axis,length):
        v=b-a
        t=(p-a).dot(v)/v.length_squared
        offset=v.normalized().rotation_difference(axis)@(p-a-t*v)
        return to+axis*(length*t)+offset,t
    bones=[('Pelvis',(0,-.032,0),(0,.10,0),None),('Chest',(0,.10,0),(0,.48,0),0)]
    for side,sign in [('.R',-1),('.L',1)]:
        def bone(label,start,end,parent):
            def flip(p):return (p.x*sign,p.y,p.z)
            bones.append((label+side,flip(start),flip(end),parent))
        first=len(bones)
        bone('Thigh',h,h+down*.451,0)
        bone('Shin',h+down*.451,h+down*.894,first)
        bone('Upper arm',s,s+out*.320,1)
        bone('Forearm',s+out*.320,s+out*.641,first+2)
    arm_weight={i:0 for i in ids}
    for name,group in weights.items():
        if name.startswith(('upperarm','lowerarm','wrist','metacarpal')):
            for i,w in group:
                if i in index:arm_weight[i]+=w
    coords,groups=[],[]
    for i in ids:
        p=points[i].copy()
        sign=1 if p.x>=0 else -1
        p.x=abs(p.x)
        n=6 if sign>0 else 2
        y=(p.y-hip.y)*(.433/(shoulder.y-hip.y))-.032
        # Fit fabric to the player's anatomy, then taper to a sewn waistband.
        torso=Vector((p.x*(.92 if female else .83),y,(p.z-hip.z)*.84))
        waist=1-smooth(y,.036,.178)
        a=atan2(p.x/(.16 if female else .19),(p.z-hip.z)/.123)
        top=Vector((.161*sin(a),y,.119*cos(a)))
        torso=torso.lerp(top,waist)
        if arm_weight[i]>.025 and p.x>pivot*.68:
            upper,t=segment(p,shoulder,elbow,s,out,.32)
            lower,u=segment(p,elbow,wrist,s+.32*out,out,.321)
            blend=smooth(.5*(t-1+u),-.24,.24)
            q=upper.lerp(lower,blend)
            length=(q-s).dot(out)
            center=s+length*out
            radius=q-center
            if radius.length:
                f=smooth(length,.486,.633)
                radius*=mix(1.095 if female else .995,1,f)
                radius=radius.lerp(radius.normalized()*.030,f*.72)
                q=center+radius
            # Leave the last row inside the cuff of the articulated hand.
            if length>.603:
                q+=out*(.05*smooth(length,.603,.65)-length+.603)
            strength=smooth(arm_weight[i],.045,.35)*smooth(p.x,pivot*.69,pivot*1.22)
            q=torso.lerp(q,strength)
            g={1:1-strength,n+2:strength*(1-blend),n+3:strength*blend}
        elif y<.08:
            thigh,t=segment(p,hip,knee,h,down,.451)
            calf,u=segment(p,knee,foot,h+.451*down,down,.443)
            blend=smooth(.5*(t-1+u),-.195,.195)
            q=thigh.lerp(calf,blend)
            t=(-q.y-.032)/.451
            # Ease over the quadriceps. Keep the inseam clear and slim the
            # lower leg, leaving a little loose fabric at the gathered cuff.
            dx=q.x-.092
            z=q.z
            angle=atan2(z,dx)
            loose=.007+.007*bell(t,1.23,.14)+.003*bell(t,.8,.22)
            loose=mix(loose,.0035,smooth(t,1.30,1.36))
            drape=.0025*bell(t,.8,.38)*sin(angle*4+7*t)
            r=max(.008,(dx*dx+z*z)**.5)
            q.x=.092+dx*((.982 if female else 1.025)+(loose+drape)/r)
            q.z=z*((1.04 if female else 1.09)+(loose+drape)/r)
            # The inner upper thighs share a saddle, including during hip flexion.
            q.x=mix(abs(p.x)*(.982 if female else .91),q.x,smooth(t,.105,.45))
            q.x=max(0,q.x)
            q.z-=.009*bell(t,.08,.29)*(1-smooth(z,-.09,0))
            root=smooth(y,-.126,.028)
            q=q.lerp(torso,root)
            if abs(p.x)<.0001:q.x=0
            anchor=1-smooth(y,-.205,.018)
            anchor*=.35+.65*smooth(p.x,0,.075)
            g={0:1-anchor,n:anchor*(1-blend),n+1:anchor*blend}
        else:
            q=torso
            f=smooth(y,.085,.247)
            g={0:1-f,1:f}
        q.x*=sign
        coords.append(xyz(q))
        groups.append(g)
    mesh=bpy.data.meshes.new('Continuous uniform | '+sex)
    mesh.from_pydata(coords,[],[[index[i] for i in face] for face in faces])
    obj=bpy.data.objects.new('Player | '+sex,mesh)
    scene.collection.objects.link(obj)
    for j,(name,*_) in enumerate(bones):
        group=obj.vertex_groups.new(name=name)
        for i,g in enumerate(groups):
            if g.get(j,0)>.00001:group.add([i],g[j],'REPLACE')
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
        plane_co=(0,0,-.935),plane_no=(0,0,1),clear_inner=True)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0:
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:poly.use_smooth=True
    sub=obj.modifiers.new('Garment subdivision','SUBSURF')
    sub.levels=1
    sub.render_levels=2
    bpy.context.view_layer.update()
    result=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    result.calc_loop_triangles()
    packed=[]
    for v in result.vertices:
        x,z,y=v.co
        skin=sorted([(g.weight,g.group) for g in v.groups if g.weight>.0001],reverse=True)[:4]
        total=sum(w for w,j in skin)
        assert total>.99
        packed.extend([round(10000*u) for u in [x,y,-z]])
        packed.extend([j*10001+round(w/total*10000) for w,j in skin]+[0]*(4-len(skin)))
    indices=[j for face in result.loop_triangles for j in face.vertices]
    print(sex,len(packed)//7,len(indices)//3)
    data=bpy.data.armatures.new('Diamond | '+sex)
    arm=bpy.data.objects.new('Game skeleton | '+sex,data)
    scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    for name,a,b,parent in bones:
        bone=data.edit_bones.new(name)
        bone.head=xyz(a)
        bone.tail=xyz(b)
        if parent is not None:bone.parent=data.edit_bones[bones[parent][0]]
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.show_in_front=True
    data.display_type='STICK'
    obj.parent=arm
    arm.location=(shift,0,1)
    obj.modifiers.new('Player pose','ARMATURE').object=arm
    return dict(verts=packed,triangles=indices,bones=[(name,list(a),list(b)) for name,a,b,_ in bones])

output={sex:bake(sex,i*1.55-.775) for i,sex in enumerate(['female','male'])}
Path('src/data/uniform-rig.json').write_text(json.dumps(output,separators=(',',':'))+'\n')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(save.resolve()),compress=True)
