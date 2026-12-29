import {Raycaster,Vector3} from 'three'
import {ballRadius} from './fielding.js'
import {boxOffset} from './batting.js'

// Use the posed body meshes, excluding equipment such as the bat and its planar shadow.
// Sample the ball's cross section normal to its path and keep the earliest surface hit.
// All five rays travel along +Z. Skin each vertex once, then reject
// projected triangles outside the ball before doing ray intersections.
const samples=[[0,0],[1,0],[-1,0],[0,1],[0,-1]]
const buffers=new WeakMap()
function traceSkin(mesh,x,y,z,ray){
  const {index,attributes}=mesh.geometry
  const count=attributes.position.count
  let world=buffers.get(mesh.geometry)
  if(!world){
    world=new Float32Array(count*3)
    buffers.set(mesh.geometry,world)
  }
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
  for(let i=0;i<count;i++)mesh.getVertexPosition(i,a).applyMatrix4(mesh.matrixWorld).toArray(world,i*3)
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
  let level=.28+pressure+wave
  if(g.phase==='delivery')level+=g.strikes===2?.11:-.088
  if(g.active){
    const throwHome=g.play.throw?.base===4
    const flight=Math.min(1,g.age/Math.max(.6,g.play.air||0))
    const deep=g.play.air>3&&g.play.rangeFeet>310
    level+=.15+(throwHome?.25:0)+(deep?.09+.21*flight:g.play.air>3?.12:0)
    if(close&&g.inning>=g.opts.innings-1&&g.play.throw)level+=.085
  }
  if(g.phase==='result'){
    const big=g.walkoff||g.play?.homer||g.play?.insideHomer
    const good=home?(g.play?.hit||g.play?.runs||g.walkRun):g.play?.outs||g.msg==='Strikeout'
    level+=((big&&home?.75:good?.42:-.14)*Math.exp(-g.age/(big?12:1.6)))
  }
  return Math.min(1,Math.max(.12,level))*(walkup?.58:1)
}
