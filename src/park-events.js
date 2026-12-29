import * as T from 'three'
import {smooth} from './fielding.js'
import {bases} from './ground.js'

export const tarpFront=age=>-25+50*(smooth(age/4.7)-smooth((age-5.5)/2.4))
export const gateOpen=(t,i)=>smooth((t-i*.21)/2.2)

// Work one bag per changeover. The same drag line controls the rake heads
// and erases slide marks only where the crew has actually passed.
export function rakePass(g){
  if(g?.phase!=='change'||g.half||g.rainDelay)return null
  const [x,z]=bases[1+Math.max(0,(g.inning||2)-2)%3]
  return {x,z:z-3.24+Math.min(g.age,3.4)*1.92}
}

// The second crew works the opposite side with a slight delay. Keep the
// same path for the rake blades and the cleared strips of infield dirt.
export function rakeCrews(g){
  const first=rakePass(g)
  if(!first)return []
  const second=rakePass({...g,inning:(g.inning||2)+1,age:Math.max(0,g.age-.32)})
  return [first,second]
}

export function departures(g){
  if(!g?.runs||g.warming||g.opts?.championship||g.opts?.postseason||g.inning<Math.max(2,g.opts.innings-1))return 0
  return smooth((Math.abs(g.runs[0]-g.runs[1])-4)/6)*(g.inning>=g.opts.innings?.37:.19)
}

export function parkEvents(root,fans){
  const doors=new T.InstancedMesh(new T.BoxGeometry(1.42,3.19,.075),
    new T.MeshStandardMaterial({color:0x477184,metalness:.45,roughness:.32}),2*(root.userData.gates?.length||0))
  doors.frustumCulled=false
  const pose=new T.Object3D()
  const tarp=new T.Mesh(new T.PlaneGeometry(1,49,40,34),new T.MeshStandardMaterial({color:0x779bbe,roughness:.38,side:T.DoubleSide}))
  const cloth=tarp.geometry.attributes.position
  for(let i=0;i<cloth.count;i++){
    const x=cloth.getX(i),y=cloth.getY(i)
    cloth.setZ(i,.042*Math.sin(x*41+y*.48)+.014*Math.cos(y*8)+.32*Math.exp(-y*y*.083))
  }
  tarp.geometry.computeVertexNormals()
  tarp.rotation.x=-Math.PI/2
  const edge=new T.Mesh(new T.CylinderGeometry(.14,.14,49,10),new T.MeshStandardMaterial({color:0xd8e7ff}))
  edge.rotation.x=Math.PI/2
  root.add(doors,tarp,edge)
  const ball=new T.Group()
  for(let i=0;i<6;i++){
    const panel=new T.Mesh(new T.SphereGeometry(.32,6,12,i*Math.PI/3,Math.PI/3),new T.MeshLambertMaterial({color:[0xf73745,0xffffeb,0xffc334,0xffffeb,0x188fee,0xffffeb][i]}))
    ball.add(panel)
  }
  root.add(ball)
  const seats=fans.filter(([[x,y,z]])=>x>10&&y>3&&z<0)
  const seed=seats[Math.floor(seats.length*.35)]?.[0]
  const route=seed?seats.filter(([[x,y,z]])=>Math.abs(y-seed[1])<.64&&Math.hypot(x-seed[0],z-seed[2])<12)
    .map(([p])=>new T.Vector3(...p)).sort((a,b)=>a.z-b.z||a.x-b.x):[]
  return (t,g,low)=>{
    doors.visible=!g||!!g.warming
    if(doors.visible){
      let j=0
      for(const [i,x] of (root.userData.gates||[]).entries())for(const side of [-1,1]){
        const angle=gateOpen(g?.time??t,i)*1.54
        pose.position.set(x+side*(1.43-.71*Math.cos(angle)),2.51,45.01+.71*Math.sin(angle))
        pose.rotation.y=side*angle;pose.updateMatrix()
        doors.setMatrixAt(j++,pose.matrix)
      }
      doors.instanceMatrix.needsUpdate=true
    }
    tarp.visible=edge.visible=g?.phase==='change'&&!!g.rainDelay
    if(tarp.visible){
      const x=tarpFront(g.age)
      tarp.position.set((x-25)/2,.18,-19);tarp.scale.x=Math.max(.01,x+25)
      edge.position.set(x,.16,-19)
    }
    const beat=(g?.time??t)%52
    ball.visible=!low&&beat>13&&beat<31&&route.length>4&&!g?.rainDelay
    if(ball.visible){
      const u=(.5-.5*Math.cos((beat-13)*Math.PI/9))*(route.length-1)
      const jump=beat%1
      ball.position.copy(route[Math.floor(u)]).lerp(route[Math.ceil(u)],u%1)
      ball.position.y+=1.44+6.9*jump*(1-jump)
      ball.rotation.set(t*2.2,t*4,t)
    }
  }
}
