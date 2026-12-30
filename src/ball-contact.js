import {Matrix4,Raycaster,Vector3} from 'three'
import {ballRadius} from './fielding.js'
import {boxOffset} from './batting.js'

// Use the posed body meshes, excluding equipment such as the bat and its planar shadow.
// Sample the ball's cross section normal to its path and keep the earliest surface hit.
// All five rays travel along +Z. Skin each vertex once, then reject
// projected triangles outside the ball before doing ray intersections.
const samples=[[0,0],[1,0],[-1,0],[0,1],[0,-1]]
const buffers=new WeakMap()
// Compose each posed bone once per trace. The player rig uses four raw
// influences per vertex. Keep Three's path for morphs and packed attributes.
const palettes=new WeakMap()
function poseVertices(mesh,world,point){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  if(!mesh.userData.sharedAthlete||mesh.morphTargetInfluences?.length||
     ![position,skinIndex,skinWeight].every(a=>a?.isBufferAttribute&&!a.normalized&&!a.isFloat16BufferAttribute)){
    for(let i=0;i<position.count;i++)mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).toArray(world,i*3)
    return
  }
  const {bones,boneInverses}=mesh.skeleton
  let palette=palettes.get(mesh.skeleton)
  if(!palette){
    palette=bones.map(()=>new Matrix4())
    palettes.set(mesh.skeleton,palette)
  }
  for(let i=0;i<bones.length;i++)
    palette[i].multiplyMatrices(bones[i].matrixWorld,boneInverses[i]).multiply(mesh.bindMatrix)
  const transform=new Matrix4().multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse)
  const vertices=position.array,weights=skinWeight.array,ids=skinIndex.array
  for(let i=0,k=0;i<position.count*3;i+=3,k+=4){
    const x=vertices[i],y=vertices[i+1],z=vertices[i+2]
    let px=0,py=0,pz=0
    for(let j=k;j<k+4;j++){
      const w=weights[j]
      if(!w)continue
      const m=palette[ids[j]].elements
      px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
      py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
      pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
    }
    point.set(px,py,pz).applyMatrix4(transform).toArray(world,i)
  }
}
function traceSkin(mesh,x,y,z,ray){
  const {index,attributes}=mesh.geometry
  const count=attributes.position.count
  let world=buffers.get(mesh.geometry)
  if(!world){
    world=new Float32Array(count*3)
    buffers.set(mesh.geometry,world)
  }
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
  poseVertices(mesh,world,a)
  const indices=index?.array
  for(let i=0;i<(indices?.length??count);i+=3){
    a.fromArray(world,3*(indices?indices[i]:i))
    b.fromArray(world,3*(indices?indices[i+1]:i+1))
    c.fromArray(world,3*(indices?indices[i+2]:i+2))
    if(Math.max(a.x,b.x,c.x)<x-ballRadius||Math.min(a.x,b.x,c.x)>x+ballRadius||
       Math.max(a.y,b.y,c.y)<y-ballRadius||Math.min(a.y,b.y,c.y)>y+ballRadius)continue
    for(const [dx,dy] of samples){
      ray.origin.set(x+dx*ballRadius,y+dy*ballRadius,-.7)
      if(ray.intersectTriangle(a,b,c,false,hit))z=Math.min(z,hit.z-(dx||dy?0:ballRadius))
    }
  }
  return z
}
export function intersectBatter(actor,pitch){
  const x=pitch.x*.284,y=1.027+pitch.y*.432
  if(Math.abs(x)<.36)return null
  actor.root.updateMatrixWorld(true)
  const meshes=[],ray=new Raycaster(),dir=new Vector3(0,0,1)
  ray.ray.direction.copy(dir)
  let z=.77
  actor.body.traverseVisible(o=>{
    if(!o.isMesh||o.parent===actor.bat||o===actor.bat||o.material.transparent||o.geometry.type==='CircleGeometry')return
    if(o.isSkinnedMesh)z=traceSkin(o,x,y,z,ray.ray)
    else meshes.push(o)
  })
  for(const [dx,dy] of samples){
    ray.set(new Vector3(x+dx*ballRadius,y+dy*ballRadius,-.7),dir)
    const hit=ray.intersectObjects(meshes,false)[0]
    if(hit)z=Math.min(z,hit.point.z-(dx||dy?0:ballRadius))
  }
  return z<.7?[x,y,z]:null
}
export function contactPoint(g){
  const p=g.pitch,x=p.x*.284,y=1.027+p.y*.432
  const side=g.hitter.bats==='L'?1:-1
  if(x*side<.38||Math.abs(x)>1.24||y<.03||y>2)return null
  if(g.bodyTrace)return g.bodyTrace(p)
  // Non-rendering league simulation has no mesh.
  return Math.abs(x-side*boxOffset)<(y<.72?.13:.185)&&y<1.82?[x,y,-.18]:null
}
export function deflection([x,y,z],age){
  const hit=(.94+Math.sqrt(.94**2+19.62*(y-ballRadius)))/9.81
  const t=Math.max(0,age-hit)
  return [x-Math.sign(x)*1.65*(1-Math.exp(-age*2.5)),
    age<hit?y+.94*age-4.905*age*age:ballRadius+Math.max(0,t*(1.58-4.905*t)),
    z-2.45*(1-Math.exp(-age*1.83))]
}

export function crowdLevel(g,clock,walkup=false){
  if(!g)return .21
  const close=Math.abs(g.runs[0]-g.runs[1])<=2
  const pressure=g.on.filter(Boolean).length*.074+(g.inning>=g.opts.innings&&close?.18:0)
  const wave=.04*Math.sin(clock*.81)+.033*Math.sin(clock*1.44)
  const home=g.half===1
  const late=close&&g.inning>=g.opts.innings-1
  const leverage=(late?.055:0)+(g.opts.postseason?.045:0)
  const full=g.strikes===2&&g.balls===3
  let level=.255+pressure+wave+leverage+(g.on.every(Boolean)?.045:0)+(full?.048:0)
  if(g.phase==='ready'&&g.strikes===2&&!home)
    level+=.036*(1+Math.sin(clock*7.2))
  if(g.phase==='delivery')level+=g.strikes===2?.11:-.088
  if(g.active){
    const throwHome=g.play.throw?.base===4
    const flight=Math.min(1,g.age/Math.max(.6,g.play.air||0))
    const deep=g.play.air>3&&g.play.rangeFeet>310
    level+=.15+(throwHome?.25:0)+(deep?.09+.21*flight:g.play.air>3?.12:0)
    if(late&&g.play.throw)level+=.085
    if(g.play.dive||g.play.jump)level+=.095
    if(g.play.wallHit||g.play.robbed)level+=.13
    if(g.play.homer&&!home)level*=.66
  }
  if(g.phase==='result'){
    const big=g.walkoff||g.play?.homer||g.play?.insideHomer
    const good=home?(g.play?.hit||g.play?.runs||g.walkRun):g.play?.outs||g.msg==='Strikeout'
    const dramatic=g.play?.robbed||g.play?.outs>=2||g.play?.ruling?.tag
    const tail=big?12:dramatic||late?3.4:1.6
    const cheer=big&&home?.75:good?dramatic?.65:.42:big?-.34:-.14
    level+=cheer*Math.exp(-g.age/tail)
    if(g.decision?.automatic)level*=.57
  }
  return Math.min(1,Math.max(.12,level))*(walkup?.58:1)
}
