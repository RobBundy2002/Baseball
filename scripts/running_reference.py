"""Retarget a CMU run to State League's IK controls. Requires NumPy and SciPy.

Source: Carnegie Mellon Motion Capture Database, 09_01 (run), 07_01 (walk).
http://mocap.cs.cmu.edu/  (NSF EIA-0196217)
BVH conversion: https://github.com/adventuring/mocap/blob/master/CMU/9.run/09_01.run.bvh
Use the run and 7.walk/07_01.walk.bvh in that order. The game only uses
phase-normalized joint directions and torso offsets, never raw frames.
"""
from pathlib import Path
import sys
import json
import numpy as np
from scipy.spatial.transform import Rotation

def decode(path):
    lines=Path(path).read_text().splitlines()
    start=lines.index('MOTION')
    frames=np.array([np.fromstring(s,sep=' ') for s in lines[start+3:] if s.strip()])
    joints={}
    rotation={}
    tree=[]
    channel=0
    for row in lines[:start]:
        fields=row.split()
        if not fields:
            continue
        if fields[0] in ('ROOT','JOINT','End'):
            name=fields[1]
        if fields[0]=='{':
            tree.append(name)
        if fields[0]=='}':
            tree.pop()
        if fields[0]=='OFFSET':
            off=np.array(fields[1:],float)
        if fields[0]=='CHANNELS':
            count=int(fields[1])
            angles=frames[:,channel+count-3:channel+count]
            order=''.join(f[0] for f in fields[-3:])
            local=Rotation.from_euler(order,angles,degrees=True)
            if len(tree)==1:
                joints[name]=frames[:,:3]
                rotation[name]=local
            else:
                parent=tree[-2]
                joints[name]=joints[parent]+rotation[parent].apply(off)
                rotation[name]=rotation[parent]*local
            channel+=count
    for side in 'rl':
        joints[side+'Toe']=joints[side+'Foot']+rotation[side+'Foot'].apply([0,-3.70,12.10])
    return joints

def extract(path,start,cycle):
    p=decode(path)
    def unit(v):
        return v/np.linalg.norm(v,axis=1)[:,None]

    def arm(side):
        shoulder=p[side+'Shldr']
        elbow=p[side+'ForeArm']
        wrist=p[side+'Hand']
        a=unit(elbow-shoulder)
        b=unit(wrist-elbow)
        return np.column_stack([a,b])

    across=p['lShldr']-p['rShldr']
    yaw=-np.arctan2(across[:,2],across[:,0])
    roll=np.arctan2(across[:,1],across[:,0])
    pelvis=p['lThigh']-p['rThigh']
    hip=-np.arctan2(pelvis[:,2],pelvis[:,0])
    def leg(side):
        ankle=p[side+'Foot']
        toe=p[side+'Toe']-ankle
        pitch=np.arctan2(-toe[:,1],toe[:,2])-.297
        return np.column_stack([ankle[:,1],ankle[:,2]-p['hip'][:,2],pitch])

    # Mid-support on the right leg is phase zero. Detrend vertical drift
    # before averaging opposite steps and looping the first five harmonics.
    samples=np.column_stack([yaw,roll,hip,arm('r'),arm('l'),leg('r'),leg('l'),p['hip'][:,1]])[start:start+cycle]
    for k in [15,18,21]:
        samples[:,k]-=np.linspace(0,samples[-1,k]-samples[0,k],cycle)
        samples[:,k]-=samples[:,k].min() if k!=21 else samples[:,k].mean()
    coeff=np.fft.rfft(samples,axis=0)/cycle
    def sample(phase):
        return coeff[0].real+2*sum((coeff[n]*np.exp(2j*np.pi*n*phase)).real for n in range(1,6))
    result=[]
    for t in np.arange(48)/48:
        a,b=sample(t),sample(t+.5)
        upper=(a[3:9]+b[9:15]*[-1,1,1,-1,1,1])/2
        lower=(a[15:18]+b[18:21])*[.005,.005,.5]
        bounce=.005*(a[21]+b[21])
        result.append(np.rint(np.r_[(a[:3]-b[:3])/2,upper,lower,bounce]*10000).astype(int).tolist())
    return result

if __name__=='__main__':
    gait={'run':extract(sys.argv[1],49,89),'walk':extract(sys.argv[2],151,130)}
    dest=Path(__file__).resolve().parents[1]/'src/data/running.json'
    dest.write_text(json.dumps(gait,separators=(',',':'))+'\n')
