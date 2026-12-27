// node scripts/bake-baseball.mjs /path/to/captures [--mixamo]
// Export animation-only quaternion tracks for the in-place player rig.
// Private Adobe exports always go to the loopback-only data directory.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,dirname} from 'node:path'
const source=process.argv[2],adobe=process.argv.includes('--mixamo')
const V=(...p)=>new T.Vector3(...p),up=V(0,1,0),down=V(0,-1,0)
const Q=()=>new T.Quaternion()
const rig=new T.Group(),animations=[]
function add(name,frames){
  const times=frames.map((_,i)=>i/60)
  const tracks=Object.keys(frames[0]).map(key=>{
    if(!rig.getObjectByName(key)){
      const bone=new T.Bone()
      bone.name=key
      rig.add(bone)
    }
    const data=frames.flatMap(r=>r[key].toArray())
    if(!data.every(Number.isFinite))throw Error('Invalid '+key)
    return new T.QuaternionKeyframeTrack(key+'.quaternion',times,data)
  })
  animations.push(new T.AnimationClip(name,-1,tracks))
}
function extract(file,bat=false){
  const bytes=readFileSync(join(source,file+'.fbx'))
  const actor=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const clip=actor.animations[0],mixer=new T.AnimationMixer(actor)
  const start=Math.min(...clip.tracks.map(t=>t.times[0]))
  for(const track of clip.tracks)track.shift(-start)
  clip.resetDuration()
  mixer.clipAction(clip).play()
  const keys=new Map()
  actor.traverse(b=>keys.set(b.name.replace(/^mixamorig\d*:?/,''),b))
  const get=key=>{
    const p=V().setFromMatrixPosition(keys.get(key).matrixWorld)
    return bat?p.applyAxisAngle(up,Math.PI/2):p
  }
  const dir=(a,b)=>get(b).sub(get(a)).normalize()
  const rows=[]
  const count=Math.round(clip.duration*60)
  for(let i=0;i<=count;i++){
    mixer.setTime(Math.min(i/60,clip.duration-.00001))
    actor.updateMatrixWorld(true)
    const [r,l,hip,shoulder,leg]=adobe?['Right','Left','Hips','Arm','UpLeg']:['r','l','hip','Shldr','Thigh']
    const x=dir(r+shoulder,l+shoulder),hips=dir(r+leg,l+leg)
    const y=get(r+shoulder).lerp(get(l+shoulder),.5).sub(get(hip))
    const z=x.clone().cross(y).normalize()
    const frame={Chest:Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z)),
      Pelvis:Q().setFromAxisAngle(up,Math.atan2(-hips.z,hips.x))}
    for(const [index,side] of [r,l].entries()){
      const prefix=index?'Lead':'Rear'
      const chain=[leg,adobe?'Leg':'Shin','Foot',shoulder,'ForeArm','Hand']
      for(const [j,part] of [[0,'Thigh'],[1,'Shin'],[3,'Arm'],[4,'Forearm']]){
        const axis=dir(side+chain[j],side+chain[j+1])
        const key=prefix+part
        // Transport the previous transverse axis across the antipode.
        const prev=rows.at(-1)?.[key]??Q()
        frame[key]=Q().setFromUnitVectors(down.clone().applyQuaternion(prev),axis).multiply(prev).normalize()
      }
      if(adobe){
        const f=dir(side+'Hand',side+'HandMiddle1')
        const g=dir(side+'HandPinky1',side+'HandIndex1').multiplyScalar(index?-1:1)
        const n=g.clone().cross(f).normalize()
        frame[prefix+'Palm']=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(g,n.clone().cross(g),n))
      }
    }
    rows.push(frame)
  }
  return rows
}
function loop(rows){
  for(const k in rows[0]){
    const delta=rows[0][k].clone().multiply(rows.at(-1)[k].clone().invert())
    rows.forEach((r,i)=>r[k].premultiply(Q().slerp(delta,i/(rows.length-1))))
  }
  return rows
}
const swing=extract(adobe?'Baseball Hit':'swing',true),pitch=extract(adobe?'Baseball Pitching':'pitch')
add('Swing',adobe?swing.slice(0,105):swing)
add('Idle_Stance',loop(adobe?extract('Baseball Idle',true):swing.slice(0,15).concat(swing.slice(0,14).reverse().map(r=>Object.fromEntries(Object.entries(r).map(([k,q])=>[k,q.clone()]))))))
add('Pitch_Windup',adobe?pitch.slice(0,131):pitch)
add('Throw',adobe?extract('Throw').slice(19,101):pitch.slice(32,94))
if(!adobe){
  add('Run',loop(extract('run')))
  add('Walk',loop(extract('walk')))
  add('Bunt',extract('bunt',true))
}
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const buffer=await new GLTFExporter().parseAsync(rig,{binary:true,animations})
const dest=adobe?join(homedir(),'.config/state-league-baseball/baseball-motion.glb'):'src/data/athletes/baseball-motion.glb'
mkdirSync(dirname(dest),{recursive:true})
writeFileSync(dest,new Uint8Array(buffer))
console.log(dest,buffer.byteLength)
