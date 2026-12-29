import * as T from 'three'

import {airframe} from './aircraft.js'

const v=(...xyz)=>new T.Vector3(...xyz)
function aircraft(){
  const jet=new T.Group()
  jet.add(airframe(true))
  const vapor=new T.CylinderGeometry(.105,1.53,180,14,22,true)
  const p=vapor.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const u=(90-p.getY(i))/180
    p.setX(i,p.getX(i)+.43*u*Math.sin(27*u))
    p.setZ(i,p.getZ(i)+.34*u*Math.cos(36*u))
    colors.push(.91,.955,1,.48*(1-u)**1.4)
  }
  vapor.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const trail=new T.Mesh(vapor,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,fog:false}))
  trail.position.z=-97;trail.rotation.x=Math.PI/2;jet.add(trail)
  return jet
}

export function flyover(view,t){
  const key='finish|flyover'
  if(!view.models.has(key)){
    const root=new T.Group(),lead=aircraft()
    for(const i of [0,-1,1,-2,2]){
      const jet=i?lead.clone():lead
      jet.position.set(16*i,-1.6*Math.abs(i),-14*Math.abs(i))
      root.add(jet)
    }
    view.models.set(key,{root});view.crew.add(root)
  }
  const {root}=view.models.get(key)
  root.visible=true
  // Bank around the direction of travel, keeping every wingtip in its lane.
  for(const jet of root.children){
    const u=T.MathUtils.smoothstep(t-.007*Math.abs(jet.position.x),4.65,8.82)
    jet.children[0].rotation.z=-.06+.56*u
  }
  root.rotation.y=1.24
  root.position.set(0,137,-48)
  root.translateZ((t-4.5)*57+14)
  const focus=root.localToWorld(v(0,-4,-14))
  const eye=v(0,20,-16)
  const fov=2*Math.atan(Math.max(52,54/view.camera.aspect)/eye.distanceTo(focus))*180/Math.PI
  view.shot(eye,focus,Math.max(21,fov))
}
