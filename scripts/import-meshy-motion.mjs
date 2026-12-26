// Extract movement only. Strip materials, textures and geometry before parsing.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {AnimationMixer, Vector3, Matrix4, Euler, LoopOnce} from 'three'
import {readFileSync, writeFileSync} from 'node:fs'
const [file,output]=process.argv.slice(2)
const bytes=readFileSync(file)
async function load(){
  if(bytes.toString('ascii',0,4)!=='glTF'){
    const root=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
    return {scene:root,animations:root.animations}
  }
  const end=20+bytes.readUInt32LE(12)
  const json=JSON.parse(bytes.toString('utf8',20,end))
  for(const n of json.nodes){delete n.mesh;delete n.skin}
  for(const k of ['meshes','skins','materials','textures','images','samplers'])delete json[k]
  const header=Buffer.from(JSON.stringify(json).padEnd(Math.ceil(JSON.stringify(json).length/4)*4))
  const glb=Buffer.concat([bytes.subarray(0,20),header,bytes.subarray(end)])
  glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(header.length,12)
  return await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
}
const {scene,animations}=await load()
const joints=new Map()
scene.traverse(n=>joints.set(n.name.replace(/^.*mixamorig\d*:?/i,''),n))
if(!output){
 console.log(animations.map(c=>[c.name,c.duration,c.tracks.length]),[...joints.keys()].slice(0,75))
 process.exit()
}

const pos=k=>{
  const n=joints.get(k)
  if(!n)throw Error('Missing joint '+k)
  return new Vector3().setFromMatrixPosition(n.matrixWorld)
}
const direction=(a,b)=>pos(b).sub(pos(a)).normalize()
const clips={}
for(const clip of animations){
  const mixer=new AnimationMixer(scene),action=mixer.clipAction(clip)
  action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play()
  const rows=[]
  let origin,span
  for(let i=0;i<=Math.round(clip.duration*60);i++){
    mixer.setTime(Math.min(i/60,clip.duration-.00001))
    scene.updateMatrixWorld(true)
    const x=direction('RightArm','LeftArm'),hips=direction('RightUpLeg','LeftUpLeg')
    const up=pos('LeftArm').lerp(pos('RightArm'),.5).sub(pos('Hips'))
    const z=x.clone().cross(up).normalize()
    const rot=new Euler().setFromRotationMatrix(new Matrix4().makeBasis(x,z.clone().cross(x),z),'YXZ')
    const row=[rot.x,rot.y,rot.z,Math.atan2(-hips.z,hips.x)]
    for(const side of ['Right','Left']){
      for(const [a,b] of [['UpLeg','Leg'],['Leg','Foot'],['Arm','ForeArm'],['ForeArm','Hand']])
        row.push(...direction(side+a,side+b).toArray())
    }
    origin??=pos('Hips')
    span??=up.length()
    row.push(...pos('Hips').sub(origin).multiplyScalar(.43/span).toArray())
    if(i)for(const k of [1,3])row[k]-=2*Math.PI*Math.round((row[k]-rows[i-1][k])/(2*Math.PI))
    rows.push(row)
  }
  mixer.stopAllAction()
  clips[clip.name]=rows.map((r,i)=>r.map((x,k)=>Math.round(2500*((rows[i-1]??r)[k]+2*x+(rows[i+1]??r)[k]))))
}
writeFileSync(output,JSON.stringify(clips))
console.log(Object.keys(clips))
