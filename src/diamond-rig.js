import * as T from 'three'
import data from './data/uniform-rig.json' with {type:'json'}
import {canvasTex} from './ground.js'

const {smoothstep}=T.MathUtils
const {sin,cos,PI,abs}=Math
const bell=(t,c,w)=>Math.exp(-(((t-c)/w)**2))
const down=new T.Vector3(0,-1,0)
const cache=new Map()

// Keep the torso vertices and the original continuous seam normals. Omit
// hidden triangles under the jersey when submitting the two fabric passes.
function cut(woman){
  if(cache.has(woman))return cache.get(woman)
  const {verts,triangles,bones}=woman?data.female:data.male
  const pos=[],skin=[],weights=[],uv=[],rgb=[],limb=[]
  for(let k=0;k<verts.length;k+=7){
    let x=verts[k]/10000,y=verts[k+1]/10000,z=verts[k+2]/10000
    const side=x<0?-1:1
    let total=0
    for(let i=k+3;i<k+7;i++)total+=verts[i]%10001
    const main=Math.floor(verts[k+3]/10001)
    const arm=[4,5,8,9].includes(main)
    for(let i=k+3;i<k+7;i++){
      skin.push(Math.floor(verts[i]/10001))
      weights.push((verts[i]%10001)/total)
    }
    // A corrective joint carries volume through a deep bend. A linear
    // blend on its own pinches the elbow and kneecap at high flexion.
    const offset=skin.length-4
    const parent=(side<0?2:6)+(arm?2:0)
    const a=skin.indexOf(parent,offset),b=skin.indexOf(parent+1,offset)
    if(a>=0&&b>=0&&weights[offset+2]===0){
      const share=Math.min(weights[a],weights[b])*.79
      weights[a]-=share
      weights[b]-=share
      skin[offset+2]=10+(parent-2)/2
      weights[offset+2]=2*share
    }
    let u,v,shade
    if(arm){
      const dx=abs(x)-bones[8][1][0],dy=y-.401
      const t=.6*dx-.8*dy
      const d=.8*dx+.6*dy
      const a=Math.atan2(z,d)
      const press=.0015*bell(t,.32,.053)*sin(t*218+3*cos(a))
      const wrist=smoothstep(t,.53,.6)
      const delta=press+wrist*(.032-Math.hypot(d,z))*.6
      x+=side*.8*delta*cos(a)
      y+=.6*delta*cos(a)
      z+=delta*sin(a)
      u=.5+a/(2*PI)
      v=1-t/.652
      shade=.95-.28*bell(t,.174,.035)-.13*bell(t,.315,.027)+press*34-.14*bell(t,.58,.01)
      limb.push(side*2)
    }else{
      const t=(.025-y)/.953
      const shift=smoothstep(t,.07,.275)
      const dx=abs(x)-.092*shift
      const a=Math.atan2(z,dx)
      const cuff=bell(t,.654,.027)
      const tension=bell(t,.45,.088)+.77*bell(t,.61,.06)+.45*bell(t,.2,.082)
      const folds=.0031*tension*sin(t*125+2*sin(a*2)+4*cos(a))+
        .0018*bell(t,.31,.22)*sin(6*a+9*t)+.002*cuff*cos(230*t+sin(a))
      const delta=folds+.004*cuff-.005*bell(t,.694,.017)
      x+=side*delta*cos(a)*smoothstep(abs(x),0,.022)
      z+=delta*sin(a)
      u=.5-a/(2*PI)
      v=1-t
      shade=.975+folds*35-.24*bell(t,.02,.034)-.22*bell(t,.681,.019)
        -.34*(1-smoothstep(abs(x),0,.082))*bell(t,.224,.158)
      limb.push(side)
    }
    pos.push(x,y,z)
    uv.push(u,v)
    rgb.push(shade,shade,shade)
  }
  const bottom=[],sleeves=[],hidden=[]
  const normalGeo=new T.BufferGeometry()
  normalGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  normalGeo.setIndex(triangles)
  normalGeo.computeVertexNormals()
  const normals=Array.from(normalGeo.attributes.normal.array)
  const seam=new Map()
  function unwrap(i){
    if(uv[2*i]>.5)return i
    if(!seam.has(i)){
      seam.set(i,pos.length/3)
      for(const [array,n] of [[pos,3],[normals,3],[skin,4],[weights,4],[rgb,3],[limb,1]])array.push(...array.slice(i*n,i*n+n))
      uv.push(uv[2*i]+1,uv[2*i+1])
    }
    return seam.get(i)
  }
  for(let k=0;k<triangles.length;k+=3){
    let a=triangles[k],b=triangles[k+1],c=triangles[k+2]
    const arm=[a,b,c].every(i=>abs(limb[i])===2)
    const v=(uv[2*a+1]+uv[2*b+1]+uv[2*c+1])/3
    if(arm?v>.85:v>1.023||[a,b,c].some(i=>abs(limb[i])===2)){
      hidden.push(a,b,c)
      continue
    }
    const u=[uv[2*a],uv[2*b],uv[2*c]]
    if(Math.max(...u)-Math.min(...u)>.5){
      a=unwrap(a);b=unwrap(b);c=unwrap(c)
    }
    const pass=arm?sleeves:bottom
    pass.push(a,b,c)
  }
  const geo=new T.BufferGeometry()
  for(const [key,array,n] of [['position',pos,3],['normal',normals,3],['color',rgb,3],['skinWeight',weights,4],['uv',uv,2]]){
    geo.setAttribute(key,new T.Float32BufferAttribute(array,n))
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
  geo.setIndex([...bottom,...sleeves,...hidden])
  geo.addGroup(0,bottom.length,0)
  geo.addGroup(bottom.length,sleeves.length,1)
  const hinges=[3,5,7,9].map(i=>['Bend '+bones[i][0],...bones[i].slice(1)])
  const pattern={geo,bones:[...bones,...hinges],limb:Int8Array.from(limb)}
  cache.set(woman,pattern)
  return pattern
}

function sleeveMap(color,compression,leather,ink,trim,guard){
  const map=canvasTex(256,1024,c=>{
    c.fillStyle=color
    c.fillRect(0,0,256,1024)
    if(compression){
      c.fillStyle='#0c152622'
      for(let i=0;i<256;i+=3)c.fillRect(i,0,1,1024)
      c.fillStyle='#0b1a3833'
      c.fillRect(6,0,32,1024)
      c.fillStyle='#16223570'
      for(const i of [6,36])c.fillRect(i,0,2,1024)
    }
    if(guard){
      c.fillStyle=ink;c.fillRect(0,538,256,186)
      c.fillStyle=trim;c.fillRect(0,548,256,9)
      c.fillStyle='#ffffff3c';c.fillRect(0,708,256,2)
    }
    c.fillStyle=ink;c.fillRect(0,884,256,53)
    c.fillStyle=leather;c.fillRect(0,937,256,87)
    c.fillStyle='#ffffff23'
    for(let y=889;y<934;y+=4)c.fillRect(0,y,256,1)
    c.fillStyle='#00000032'
    c.fillRect(0,937,256,5)
  })
  map.wrapS=T.RepeatWrapping
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:compression?.84:.7})
}

export function diamondRig({body,trunk,pelvis,woman,frame,trousers,arms,wear,pants,seatDepth=0,fitProfile}){
  const {geo,bones,limb}=cut(woman)
  const fit=geo.clone()
  // Keep the bind pose immutable across teammates. The belt and ankle
  // openings stay fixed when varying the player's trouser cut.
  const p=fit.attributes.position
  for(let i=0;i<p.count;i++){
    if(abs(limb[i])!==1)continue
    const z=p.getZ(i),y=p.getY(i)
    if(z<0)p.setZ(i,z-seatDepth*.54*bell(y,-.076,.097)*smoothstep(-z,.012,.105))
    if(fitProfile){
      const t=smoothstep(-y,.15,.26)
      const w=smoothstep(-y,.008,.1)*(1-smoothstep(-y,.31,.455))
      const x=p.getX(i)
      const dx=T.MathUtils.lerp(fitProfile[2][0],fitProfile[3][0],t)
      const dz=T.MathUtils.lerp(fitProfile[2][1],fitProfile[3][1],t)
      p.setX(i,x+w*dx*(x-Math.sign(x)*.092*t)*smoothstep(abs(x),0,.046))
      p.setZ(i,p.getZ(i)*(1+w*dz))
    }
  }
  fit.userData.limb=limb
  const mesh=new T.SkinnedMesh(fit,[trousers,...arms])
  mesh.name='Baseball trousers'
  mesh.castShadow=true
  mesh.frustumCulled=false
  body.add(mesh)
  wear.add(fit,'uniform',1,pants)
  const joints=bones.map(([name])=>{
    const bone=new T.Bone()
    bone.name=name
    mesh.add(bone)
    return bone
  })
  const inverses=bones.map(([,a,b],i)=>{
    if(i<2)return new T.Matrix4()
    const start=new T.Vector3(...a)
    const axis=new T.Vector3(...b).sub(start).normalize()
    const rot=new T.Quaternion().setFromUnitVectors(down,axis)
    return new T.Matrix4().compose(start,rot,new T.Vector3(1,1,1)).invert()
  })
  mesh.bind(new T.Skeleton(joints,inverses),new T.Matrix4())
  const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),axis=new T.Vector3()
  function place(j,base,a,b,c,upper,lower,radius){
    const prox=joints[j],dist=joints[j+1]
    prox.position.copy(a);dist.position.copy(b)
    v.subVectors(b,a);w.subVectors(c,b)
    prox.scale.set(radius,v.length()/upper,radius)
    dist.scale.set(radius,w.length()/lower,radius)
    v.normalize();w.normalize()
    prox.quaternion.setFromUnitVectors(axis.copy(down).applyQuaternion(base),v).multiply(base)
    q.setFromUnitVectors(v,w)
    dist.quaternion.copy(q).multiply(prox.quaternion)
    const bend=joints[10+(j-2)/2]
    bend.position.copy(b)
    bend.scale.lerpVectors(prox.scale,dist.scale,.5)
    bend.quaternion.slerpQuaternions(prox.quaternion,dist.quaternion,.5)
  }
  function side(sign){
    const start=sign<0?2:6
    return {
      leg(hip,knee,foot){
        if(sign<0){
          for(const [i,root] of [pelvis,trunk].entries()){
            joints[i].position.copy(root.position)
            joints[i].quaternion.copy(root.quaternion)
            joints[i].scale.copy(root.scale)
          }
          joints[0].scale.set(1+frame*.65,1,1+frame*.8)
        }
        place(start,pelvis.quaternion,hip,knee,foot,.451,.443,1+frame*.72)
      },
      arm(shoulder,elbow,wrist){
        place(start+2,trunk.quaternion,shoulder,elbow,wrist,.32,.321,1+frame*.62)
      }
    }
  }
  return {mesh,side}
}

export function uniformRig(options){
  const {sleeve,compression,leather,ink,trim,brace}=options
  const fabric=sleeveMap(sleeve,compression,leather,ink,trim,false)
  const arms=[fabric]
  const rig=diamondRig({...options,arms})
  if(brace){
    const geo=rig.mesh.geometry
    const {start,count}=geo.groups[1],idx=geo.index.array
    const left=[],right=[]
    for(let i=start;i<start+count;i+=3){
      const group=geo.userData.limb[idx[i]]>0?right:left
      group.push(idx[i],idx[i+1],idx[i+2])
    }
    idx.set(left,start)
    idx.set(right,start+left.length)
    geo.groups[1].count=left.length
    geo.addGroup(start+left.length,right.length,2)
    rig.mesh.material.push(sleeveMap(sleeve,compression,leather,ink,trim,true))
  }
  return rig
}
