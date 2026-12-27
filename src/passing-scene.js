import * as T from 'three'
import {landmarkMotion} from './park-horizon.js'
import {streetZ,roadLevel} from './riverfront.js'

// A 30-second signal cycle sends one convoy in each direction. Smooth
// acceleration out of the queue leaves the crossing clear during the walk.
export const pedestrianLight=t=>t%30>=21
export function plazaVehicle(t,i){
  const phase=t%30
  if(phase>=21)return -9-14*i
  const u=phase/21
  const distance=(u*u*(3-2*u))*340
  return (161+distance-14*i)%340-170
}

// One draw for distant moving silhouettes. Keep their paths behind the bowl.
export function passingScene(root,water,seed,id,site,hue){
  const landmark=landmarkMotion(id,hue)
  const parts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),landmark?352:288)
  const colors=new Map()
  parts.name='Traffic and flyovers'
  parts.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const obj=new T.Object3D()
  parts.frustumCulled=false;root.add(parts)
  const writer=target=>(color,x,y,z,w,h,d,bank=0)=>{
    obj.position.set(x,y,z);obj.rotation.z=bank;obj.scale.set(w,h,d);obj.updateMatrix()
    if(!colors.has(color))colors.set(color,new T.Color(color))
    target.setColorAt(target.count,colors.get(color))
    target.setMatrixAt(target.count++,obj.matrix)
  }
  const piece=writer(parts)
  // Preserve a static silhouette when traffic animation is disabled.
  let fixed
  if(landmark){
    fixed=new T.InstancedMesh(parts.geometry,parts.material,64)
    fixed.name='Static landmark'
    fixed.count=0
    landmark(writer(fixed),0,false)
    fixed.visible=false
    root.add(fixed)
  }
  const rail=['CO','GA','IN','AL','WY','ID','ND','IA','NJ'].includes(id)
  const bridge=['OH','OR','PA','SC'].includes(id)
  const car=(x,y,z,side,i,grade=0)=>{
    piece(['#9d4430','#dae0da','#386584','#e6bd53'][i%4],x,y+.63,z,4.3,1.06,1.65,grade)
    piece('#304153',x,y+1.37,z,2.41,.56,1.53,grade)
    piece('#ffe6ad',x+side*2.1,y+.65+side*grade*2,z+.83,.4,.32,.23)
    piece('#d53123',x-side*2.1,y+.65-side*grade*2,z+.83,.35,.31,.22)
  }
  return (t,economy,celebrating)=>{
    if(root.userData.boats)root.userData.boats.value=economy?-1:t+seed%120
    parts.visible=!economy
    if(fixed)fixed.visible=!!economy
    if(!parts.visible)return
    const clock=t+seed%120
    parts.count=0
    landmark?.(piece,clock,celebrating)
    // Two lanes outside the main plaza serve every venue, including island
    // parks. Stagger arrivals and leave a gap at the zebra crossing.
    const walk=pedestrianLight(t)
    for(const s of [-1,1]){
      piece(walk?'#ef362a':'#203b3e',s*4.3,4.54,101+s*5.5,.62,.24,.24)
      piece(walk?'#193e33':'#62e781',s*4.3,3.98,101+s*5.5,.62,.24,.24)
      for(let i=0;i<4;i++){
        const pos=plazaVehicle(t,i),x=pos*s,z=101+s*2.36
        const bus=i===0,w=bus?9.2:4.36
        piece(bus?'#dba935':['#d6e1e3','#c94c3f','#326088'][i-1],x,bus?1.46:.77,z,w,bus?2.43:.91,bus?2.51:1.86)
        piece('#20415b',x-.14*s,bus?1.99:1.44,z,bus?8.83:2.65,bus?.87:.67,bus?2.55:1.69)
        if(bus)for(let k=-3;k<=3;k++)piece('#dcccb0',x+k*1.14,1.99,z,.1,.91,2.6)
        for(const d of [-1,1]){
          piece('#17202d',x+d*w*.307,.32,z,.69,.56,bus?2.58:1.98)
          piece('#fff1c4',x+s*w*.5,.72,z+d*.69,.13,.23,.34)
          piece('#ec3521',x-s*w*.5,.82,z+d*.72,.13,.32,.28)
        }
      }
    }
    // Stay in the corresponding lane between the two district junctions.
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const heading=j%2?1:-1
      const progress=((clock*8.3+j*27+side*11)%106+106)%106
      const x=side*70-heading*1.9,z=160+heading*(progress-53)
      piece(['#a6352c','#e7e0d5',hue,'#c6a34c'][j],x,.69,z,1.78,.91,4.3)
      piece('#233c50',x,1.31,z,1.64,.57,2.43)
      for(const s of [-1,1]){
        piece('#272937',x,.35,z+s*1.34,1.91,.62,.64)
        piece('#fff5bf',x+s*.57,.76,z+heading*2.14,.36,.23,.11)
        piece('#d43628',x+s*.57,.72,z-heading*2.14,.42,.21,.11)
      }
    }
    const x=clock*11%890-445
    piece('#dddfe4',x,98,-276,16,1.5,1.75)
    piece('#c3d1dc',x,98,-276,3,.35,17)
    piece('#b44828',x-7,99,-276,1.7,3.1,.63,-.32)
    for(let i=0;i<7;i++){
      const y=37+i*.42+1.1*Math.sin(clock*.72+i)
      const a=.46*Math.sin(clock*5.4+i)
      for(const side of [-1,1])piece('#343d45',((clock*4.3)%555-272)-i*2+side*.38,y,-198+(i%2)*i,.84,.105,.25,a*side)
    }
    if(water){
      for(let i=0;i<3;i++){
        const side=i%2?1:-1,x=side*((clock*2.2+i*129)%394-197),z=-197-i*10
        piece('#d9e7f1',x,.68,z,10,1.8,4)
        piece('#536575',x,1.98,z,4,1.44,3)
        if(i===1&&['LA','MO','OH','TN'].includes(id)){
          // White galleries, paired stacks and a red stern wheel.
          piece('#ac4430',x,1.3,z,20,1.5,5)
          for(let j=0;j<2;j++){
            piece('#fff1cc',x,j*2.72+2,z,19-j*2,.52,5)
            piece('#f5e6cd',x,j*2.72+3.36,z,16-j*2,2.36,4)
            for(let k=-3;k<=3;k++)piece('#344759',x+k*2,j*2.72+3.41,z+2.1,1.28,1.33,.2)
          }
          piece('#933731',x,6.92,z,16,.44,5)
          for(const k of [-1,1])piece('#263240',x+k*4,9.24,z,.87,5.4,1)
          for(let j=0;j<5;j++)piece('#c64227',x-side*10,2,z,.34,4.3,3,j*.628+t)
        }else if(i===1){
          piece('#f5efeb',x,5.54,z,.27,10,.23)
          piece('#eff1df',x+side*1.54,6.42,z,2.92,6,.23)
        }else{
          piece('#ecddc4',x,2.84,z,6,.43,3.2)
          piece('#fcba54',x,3.31,z,.35,.58,.32)
        }
        piece('#c1d8df',x-side*8,.31,z,6,.09,2)
      }
      if(bridge)for(let i=0;i<4;i++){
        const side=i%2?1:-1,u=side*((clock*7+i*23)%98-49)
        const slope=Math.abs(u)>30?-.31*Math.sign(u):0
        car(site.x+u,19.57-.31*Math.max(0,Math.abs(u)-30),site.z+side*.88,side,i,slope)
      }
    }else if(id!=='AK'){
      for(let i=0;i<8;i++){
        const side=i%2?1:-1,x=side*((clock*11+i*53)%394-197)
        car(x,(id==='VA'?4:roadLevel)+.26,streetZ+side*2,side,i)
      }
    }
    if(rail){
      piece('#364457',0,16,-202,422,1.2,5.6)
      for(let k=-8;k<=8;k++)piece('#526278',k*24,7.7,-202,1.43,16,3.74)
      for(let k=0;k<6;k++){
        const x=clock*10%548-208-16.6*k
        if(Math.abs(x)>201)continue
        piece(k?'#afbdc2':'#dc743b',x,18.47,-202,16,3.69,3.84)
        piece('#213345',x,18.97,-200,15,1.25,.16)
        piece('#ffce74',x,17.51,-200,15.9,.24,.18)
        for(let n=-2;n<=2;n++)piece('#ffeac2',x+n*2.7,18.97,-199.87,1.96,.83,.12)
      }
    }
    parts.instanceColor.needsUpdate=parts.instanceMatrix.needsUpdate=true
  }
}
