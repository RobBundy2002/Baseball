// Convert Blender's CMU takes into normalized, in-place IK controls.
// Never copy source skeletons, world coordinates or skin weights to a save.
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {AnimationMixer,Vector3,Matrix4,Euler} from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const source=process.argv[2]
const takes={}
for(const name of ['walk','run','pitch','swing','bunt']){
  const file=readFileSync(join(source,name+'.fbx'))
  const rig=new FBXLoader().parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
  const clip=rig.animations[0]
  const start=Math.min(...clip.tracks.map(t=>t.times[0]))
  for(const track of clip.tracks)track.shift(-start)
  clip.resetDuration()
  const mixer=new AnimationMixer(rig)
  mixer.clipAction(clip).play()
  const loop=name==='walk'||name==='run'
  const count=Math.round(clip.duration*60),rows=[]
  const joint=key=>{
    const p=rig.getObjectByName(key).getWorldPosition(new Vector3())
    return name==='swing'||name==='bunt'?new Vector3(p.z,p.y,-p.x):p
  }
  const direction=(a,b)=>joint(b).sub(joint(a)).normalize()
  for(let i=0;i<=count;i++){
    mixer.setTime(Math.min(clip.duration-1e-5,i*clip.duration/count))
    const x=direction('rShldr','lShldr'),hips=direction('rThigh','lThigh')
    const up=joint('lShldr').lerp(joint('rShldr'),.5).sub(joint('hip'))
    const z=x.clone().cross(up).normalize()
    const rot=new Euler().setFromRotationMatrix(new Matrix4().makeBasis(x,z.clone().cross(x),z),'YXZ')
    const row=[rot.x,rot.y,rot.z,Math.atan2(-hips.z,hips.x)]
    for(const s of ['r','l']){
      for(const [a,b] of [['Thigh','Shin'],['Shin','Foot'],['Shldr','ForeArm'],['ForeArm','Hand']])
        row.push(...direction(s+a,s+b).toArray())
    }
    if(i)for(const k of [1,3]){
      const prev=rows[i-1][k]
      row[k]-=2*Math.PI*Math.round((row[k]-prev)/(2*Math.PI))
    }
    rows.push(row)
  }
  // Spread residual loop drift across the cycle. Remove noise at 60 Hz.
  const result=rows.map((row,i)=>row.map((v,k)=>{
    const sample=j=>rows[Math.min(count,Math.max(0,j))][k]
    const smooth=(sample(i-1)+2*v+sample(i+1))*.25
    const drift=loop?(sample(count)-sample(0))*(i/count-.5):0
    return Math.round((smooth-drift)*10000)
  }))
  if(loop)result[count]=result[0].slice()
  takes[name]=result
}
writeFileSync('src/data/capture-rig.json',JSON.stringify(takes)+'\n')
