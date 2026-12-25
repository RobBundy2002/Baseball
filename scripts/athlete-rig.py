"""Bake game-space anatomy from https://github.com/makehumancommunity/makehuman
CC0 mesh, rig and target data, revision
a8bc2d54ff0ac92e78ff71431b1023eda42bf482. Run from a directory containing
3dobjs/base.obj, rigs/default.mhskel, rigs/default_weights.mhw and the
four macrodetails targets below, all copied into that directory by basename.
Uses numpy and scipy. No user likeness data is an input.
"""
from pathlib import Path
import json
import numpy as np
from scipy.spatial.transform import Rotation

rig = json.loads(Path('default.mhskel').read_text())
weights = json.loads(Path('default_weights.mhw').read_text())['weights']
vertices, faces, garment = [], [], []
for row in Path('base.obj').read_text().splitlines():
    if row.startswith('v '):
        vertices.append([float(x) for x in row.split()[1:]])
    elif row.startswith('g '):
        group = row.split()[1]
    elif row.startswith('f ') and group in ('body','helper-tights'):
        (faces if group=='body' else garment).append([int(x.split('/')[0])-1 for x in row.split()[1:]])
faces = np.array(faces)
garment = np.array(garment)

def unit(v):
    return v / np.linalg.norm(v)

def pack(v, mask, **extra):
    ids, indices = np.unique(faces[mask], return_inverse=True)
    tri = indices.reshape(-1,4)[:,[0,1,2,0,2,3]]
    def encode(x):
        assert np.isfinite(x[ids]).all()
        return np.rint(x[ids]*10000).astype(int).flatten().tolist()
    return dict(pos=encode(v), tris=tri.flatten().tolist(),
                **{key:encode(value) for key,value in extra.items()})

def sections(v, quads, frames):
    """Intersect mesh edges with planes normal to each bone, then measure
    the nearest surface in 32 directions. This keeps anatomy asymmetric and
    separates a limb from nearby torso geometry without baking a fixed pose.
    """
    a,b,c = v[quads[:,[0,1,2,0,2,3]].reshape(-1,3)].transpose(1,0,2)
    tris = np.stack([a,b,c],axis=1)
    angles = np.arange(32)*np.pi/16
    rays = np.array([np.sin(angles),np.cos(angles)]).T
    rings=[]
    for origin,axis in frames:
        axis=unit(axis)
        right=unit(np.cross([0,0,1],axis))
        front=np.cross(axis,right)
        values=np.einsum('ijk,k->ij',tris-origin,axis)
        select=(values.min(1)<0)&(values.max(1)>=0)
        e=tris[select]-origin
        d=values[select]
        cross=(d>=0)!=(np.roll(d,1,axis=1)>=0)
        st=e[cross]
        end=np.roll(e,1,axis=1)[cross]
        h=d[cross]
        points=st+(end-st)*(h/(h-np.roll(d,1,axis=1)[cross]))[:,None]
        p,q=np.einsum('ij,kj->ik',points,[right,front]).reshape(-1,2,2).transpose(1,0,2)
        def area(x,y):
            return x[...,0]*y[...,1]-x[...,1]*y[...,0]
        den=area(rays[:,None],q-p)
        with np.errstate(divide='ignore',invalid='ignore'):
            r=area(p,q)/den
            t=area(p,rays[:,None])/den
        radii=np.min(np.where((r>0)&(t>=0)&(t<=1),r,np.inf),axis=1)
        if not np.isfinite(radii).all():
            raise ValueError(('Bad section',origin))
        rings.append(np.rint(radii*10000).astype(int).tolist())
    return rings

def skull(v,eye,female):
    """Keep the facial topology and extend its single open edge into the collar."""
    q = v - np.array([0,eye[1],eye[2]])
    mask = q[faces].mean(1)[:,1] > (-.124 if female else -.136)
    x,y,z = q.T
    h = (y+(.001 if female else .0023))*(1.38 if female else 1.25)
    depth = .097+z*(1.17 if female else 1.11)
    side = x*(1.36 if female else 1.33)
    # Recenter the nape over the spine while preserving the jaw contour.
    t = np.clip((-h-.067)/.086,0,1)*np.clip((.080-depth)/.056,0,1)
    side *= 1-t*(.08 if female else .30)
    depth -= t*(.023 if female else .012)
    result = pack(np.stack([side,h,depth],axis=1),mask)
    edges = set()
    for a,b,c in np.array(result['tris']).reshape(-1,3):
        for pair in [(a,b),(b,c),(c,a)]:
            if pair[::-1] in edges:
                edges.remove(pair[::-1])
            else:
                edges.add(pair)
    # Walk the loop in winding order, evening out the cut between rows.
    path = dict(edges)
    loop = [max(path,key=lambda i:result['pos'][3*i+2])]
    while path[loop[-1]] != loop[0]:
        loop.append(path[loop[-1]])
    assert len(loop)==len(edges) and min(result['pos'][i*3+1] for i in loop)<-1500
    direction = np.sign(result['pos'][loop[1]*3]-result['pos'][loop[-1]*3])
    for ring,(height,width,radius,center) in enumerate([
            (-.163,.059,.061,-.023),(-.18,.063,.062,-.025),
            (-.20,.073,.067,-.029),(-.222,.083,.074,-.030),
            (-.243,.085,.075,-.031),(-.27,.065,.061,-.032)]):
        next_loop=[]
        for j,k in enumerate(loop):
            angle = direction*j*2*np.pi/len(loop)
            pos = np.array([width*np.sin(angle),height,center+radius*np.cos(angle)])
            if not ring:
                assert result['pos'][k*3+1]<-1400
                result['pos'][k*3:k*3+3]=np.rint(pos*10000).astype(int).tolist()
                next_loop.append(k)
            else:
                next_loop.append(len(result['pos'])//3)
                result['pos'].extend(np.rint(pos*10000).astype(int).tolist())
        if ring:
            for j,k in enumerate(loop):
                a,b,c,d = k,loop[j-1],next_loop[j-1],next_loop[j]
                result['tris'].extend(map(int,(a,b,c,a,c,d)))
        loop = next_loop
    # Relax the transition from the irregular cut to the even collar.
    points=np.array(result['pos'],dtype=float).reshape(-1,3)
    tri=np.array(result['tris']).reshape(-1,3)
    a,b=tri.flatten(),np.roll(tri,1,axis=1).flatten()
    blend=np.clip((-points[:,1]-990)/380,0,1)*np.clip((830-points[:,2])/435,0,1)
    blend*=np.clip((2000+points[:,1])/300,0,1)
    for _ in range(5):
        avg=np.zeros_like(points)
        np.add.at(avg,a,points[b])
        points+=(avg/np.bincount(a)[:,None]-points)*blend[:,None]*.65
    result['pos']=np.rint(points).astype(int).flatten().tolist()
    return result

def bake(sex):
    v = np.array(vertices)
    for name, scale in [('caucasian-'+sex+'-young',1),
                        ('universal-'+sex+'-young-maxmuscle-averageweight',.37)]:
        d = np.loadtxt(name+'.target')
        v[d[:,0].astype(int)] += d[:,1:]*scale
    v *= .1
    def joint(name):
        return v[rig['joints'][rig['bones'][name]['head']]].mean(0)

    wrist = joint('wrist.L')
    middle = joint('finger3-1.L')
    y = unit(middle-wrist)
    z = unit(np.cross(joint('finger5-1.L')-joint('finger2-1.L'),y))
    x = np.cross(y,z)
    frame = np.array([x,y,z]).T
    palm = np.einsum('ij,jk->ik',v-wrist,frame)
    assert np.isfinite(palm).all()
    closed = palm.copy()
    for finger in range(1,6):
        # Accumulate the rotations of all proximal joints for each fingertip.
        for n in (3,2,1):
            name = 'finger%d-%d.L'%(finger,n)
            pivot = (joint(name)-wrist)@frame
            combined = np.zeros(len(v))
            for i in range(n,4):
                pairs = np.array(weights['finger%d-%d.L'%(finger,i)])
                combined[pairs[:,0].astype(int)] += pairs[:,1]
            angles = [.19,.38,-.09] if finger==1 else [.95 if n==1 else .73,0,0]
            rotation = Rotation.from_rotvec(angles)
            closed += (rotation.apply(closed-pivot)+pivot-closed)*combined[:,None]
    center = v[faces].mean(1)
    local = palm[faces].mean(1)
    hand = (center[:,0] > wrist[0]-.07)&(local[:,1] > -.022)&(np.linalg.norm(local,axis=1)<.218)
    def chain(names):
        start,mid,end=[joint(name+'.L') for name in names]
        result=[]
        for t in np.arange(41)/20:
            origin=start+(mid-start)*t if t<1 else mid+(end-mid)*(t-1)
            u=np.clip((t-.8)/.4,0,1)
            result.append((origin,(1-u)*unit(mid-start)+u*unit(end-mid)))
        return result
    arm=sections(v,faces,chain(['upperarm01','lowerarm01','wrist']))
    leg=sections(v,faces,chain(['upperleg01','lowerleg01','foot']))
    hip=joint('upperleg01.L')
    neck=joint('neck01')
    torso=sections(v,garment,[([0,hip[1]+u*(neck[1]-hip[1]),np.interp(u,
       [.1,.36,.6,.9,1],[.022,.057,.052,.022,.012])],[0,-1,0]) for u in np.linspace(.1,1,37)])
    throat=sections(v,faces,[([0,neck[1]+t*(joint('head')[1]-neck[1]),.019+.025*t],[0,-1,0])
        for t in np.linspace(-.1,.85,16)])
    # Horizontal slices across the garment, sampled every centimetre.
    # Keep the envelope rather than the center seam between the legs.
    shell=v[garment]-hip
    shell=shell[np.min(np.abs(shell[:,:,0]+hip[0]),axis=1)<.19]
    start=shell.reshape(-1,3)
    end=np.roll(shell,1,axis=1).reshape(-1,3)
    seat=[]
    for y in np.linspace(.1,-.2,31):
        crossing=(start[:,1]<y)!=(end[:,1]<y)
        a,b=start[crossing],end[crossing]
        z=a[:,2]+(b[:,2]-a[:,2])*(y-a[:,1])/(b[:,1]-a[:,1])
        seat.append(round(-z.min()*10000))
    return dict(head=skull(v,joint("eye.L"),sex=="female"),hand=pack(palm,hand,grip=closed),arm=arm,leg=leg,torso=torso,neck=throat,seat=seat)

out = Path(__file__).resolve().parents[1]/'src/data/athlete-rig.json'
out.write_text(json.dumps([bake('female'),bake('male')],separators=(',',':'))+'\n')
