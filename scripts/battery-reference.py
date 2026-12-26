"""CMU Baseball-Swing 124_07, Baseball-Bunt 124_08 and Baseball-Pitch 124_01.
http://mocap.cs.cmu.edu/ (NSF EIA-0196217)
BVH source https://github.com/adventuring/mocap/tree/master/CMU/124.Sports-Related-Motions
Pass the swing, bunt and pitch files in order. Keep only normalized IK targets.
"""
from running_reference import decode
from pathlib import Path
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter1d
import sys, json
import numpy as np

def unit(a):
    return a/np.maximum(np.linalg.norm(a,axis=1)[:,None],1e-6)

def extract(path,frames,pitch=False):
    p=decode(path)
    for k,v in p.items():
        if not pitch:
            p[k]=v[:,[2,1,0]]*[1,1,-1]
    x=unit(p['lShldr']-p['rShldr'])
    up=(p['lShldr']+p['rShldr'])/2-p['hip']
    z=unit(np.cross(x,up))
    rot=Rotation.from_matrix(np.stack([x,np.cross(z,x),z],axis=2))
    angles=np.unwrap(rot.as_euler('YXZ'),axis=0)
    pelvis=p['lThigh']-p['rThigh']
    yaw=np.unwrap(np.arctan2(-pelvis[:,2],pelvis[:,0]))
    span=np.median(np.linalg.norm(up,axis=1))
    wrist=((p['rHand']+p['lHand'])*.5-p['hip'])*.49/span
    elbow=[unit(p[side+'ForeArm']-p[side+'Shldr']) for side in 'rl']
    # Preserve the observed relative rotation but remove the world heading.
    angles[:,0]-=2*np.pi*round(angles[frames[0],0]/(2*np.pi))
    yaw-=2*np.pi*round(yaw[frames[0]]/(2*np.pi))
    shift=(p['hip']-p['hip'][frames[0]])*.49/span
    track=np.column_stack([angles,yaw,wrist,*elbow,shift])
    smooth=gaussian_filter1d(track,1.25,axis=0)
    return np.rint(smooth[frames]*10000).astype(int).tolist()

data={'swing':extract(sys.argv[1],np.arange(266,385,2)),
      'bunt':extract(sys.argv[2],np.arange(136,265,4)),
      'pitch':extract(sys.argv[3],np.arange(300,509,4),True)}
out=Path(__file__).resolve().parents[1]/'src/data/battery-motion.json'
out.write_text(json.dumps(data,separators=(',',':'))+'\n')
