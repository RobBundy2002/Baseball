import * as T from 'three'
import {canvasTex} from './ground.js'

import {buildSuit} from './mascot-suits.js'

export function roofMascot(root,team,dugouts){
  const {P,len,rot}=dugouts.find(d=>d.side&&d.panel===5)
  const x=-.86*len,stage=new T.Group()
  stage.position.set(...P(x,2.58,1.43))
  stage.rotation.y=rot
  root.add(stage)
  const cream='#fff0d1',ink='#111d2c'
  const material=new T.MeshStandardMaterial({roughness:.68})
  const batches=[]
  const part=new T.Object3D(),pose=new T.Matrix4()
  function batch(geometry,limit){
    const mesh=new T.InstancedMesh(geometry,material,limit)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    stage.add(mesh)
    const parts=[]
    batches.push({mesh,parts})
    return (parent,color,x,y,z,w,h,d,angle=0,pitch=0)=>{
      part.position.set(x,y,z)
      part.rotation.set(pitch,0,angle)
      part.scale.set(w,h,d)
      part.updateMatrix()
      mesh.setColorAt(parts.length,new T.Color(color))
      parts.push([parent,part.matrix.clone()])
    }
  }
  const shape=batch(new T.SphereGeometry(1,16,12),112)
  const cone=batch(new T.ConeGeometry(1,2,12),32)
  const suit=new T.Group(),head=new T.Group(),arms=[],legs=[]
  stage.add(suit);suit.add(head)
  for(let j=0;j<2;j++){
    const arm=new T.Group(),leg=new T.Group()
    arms.push(arm);legs.push(leg);suit.add(arm);stage.add(leg)
  }
  const {bird,crab,sea,bull,depth,pace}=buildSuit(team,{shape,cone,head,suit,arms,legs})
  const logo=canvasTex(192,128,c=>{
    c.textAlign='center';c.font='italic 900 98px sans-serif'
    c.fillStyle=ink;c.fillText(team.id,94,104,176)
    c.fillStyle=cream;c.fillText(team.id,94,97,176)
  })
  const badge=new T.Mesh(new T.PlaneGeometry(.53,.35),new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}))
  badge.position.set(0,1.048,depth*(sea?1.1:1.02)+.016)
  suit.add(badge)
  root.userData.chant=()=>{
    const now=root.userData.clock??0
    if(now-(root.userData.chantAt??-10)<6.3)return
    root.userData.chantAt=now
    root.userData.rally()
    window.dispatchEvent(new Event('slb-chant'))
  }
  root.userData.rally=()=>{root.userData.rallyAt=root.userData.clock??0}
  root.userData.stretch=t=>[new T.Vector3(...P(x+Math.sin(t*.75)*1.28,4.1,-5.13)),new T.Vector3(...P(x,4.12,1.43)),40]
  return (time,g)=>{
    root.userData.clock=time
    const stretch=g?.inning===7&&g.half===1&&g.phase==='change'
    const intermission=g?.phase==='change'&&g.half===1
    const rally=g?.half===1&&(g?.play?.homer||g?.play?.runs||g?.walkoff)
    const solemn=['meeting','anthem'].includes(g?.pregame?.part)
    const quiet=g?.half===0&&g?.play?.homer
    const clap=!solemn&&!quiet&&!g?.warming&&!intermission&&!g?.play&&
      (g?.half===0?g.strikes===2:g?.on?.slice(1).some(Boolean))
    const boost=time-(root.userData.rallyAt??-100)
    const leading=boost>=0&&boost<5.4
    const entrance=g?.pregame?.part==='tour'&&g.pregame.source>=21.2&&g.pregame.source<24.6
    const flourish=entrance?Math.sin(Math.PI*(g.pregame.source-21.2)/3.4)**2:0
    const signature=team.index%5
    const dance=!solemn&&(leading||!g||intermission||g?.warming||rally||entrance)
    const faceFans=intermission&&!stretch&&g.inning%2===1
    const call=faceFans?Math.sin(Math.PI*Math.min(1,g.age/3.4))**2:0
    const t=intermission?g.age:time,beat=t*(dance?6.25:2.3)*pace,bounce=Math.abs(Math.sin(beat))
    suit.position.y=(dance?(bull?.064:sea?.085:.118):.029)*bounce
    suit.rotation.z=Math.cos(beat)*(dance?.154:.03)
    stage.rotation.y=rot+call*Math.PI*.82
    suit.rotation.y=Math.sin(beat*.5)*(g?.32:.135)
    suit.position.x=dance?.17*Math.sin(beat*.5):0
    head.rotation.y=Math.sin(beat*.5)*(g?(bird?.46:.32):.154)
    head.rotation.x=.114*Math.cos(beat*2)
    if(solemn||quiet){
      suit.position.set(0,0,0);suit.rotation.set(0,0,0)
      head.rotation.set(quiet?.45:-.155,0,0)
      const flag=root.userData.colors?.position
      if(solemn&&flag)stage.rotation.y=Math.atan2(flag.x-stage.position.x,flag.z-stage.position.z)
    }else if(clap){
      suit.position.y=.083*Math.abs(Math.cos(t*7.3))
      head.rotation.x=.14*Math.sin(t*14.6)
      suit.rotation.y=.56*Math.sin(t*2.2)
    }
    if(flourish){
      head.rotation.x+=flourish*(signature===0?.62:-.24)
      suit.rotation.y+=flourish*(signature===1?1.14:.27)*Math.sin(beat*.49)
      suit.position.y+=flourish*(signature===2?.26:.08)*bounce
    }
    for(let i=0;i<2;i++){
      const s=i*2-1
      arms[i].rotation.z=s*(dance?1.78+.74*Math.cos(beat*(rally?1.4:1)+s*(stretch?1.2:call)):i?.23:1.52+.47*Math.sin(beat))
      arms[i].rotation.x=-.31
      arms[i].rotation.y=0
      if(dance){
        if(bird)arms[i].rotation.z=s*(1.01+.72*Math.sin(beat*.78))
        if(sea)arms[i].rotation.z=s*(.91+.57*Math.cos(beat+s*.94))
        if(crab)arms[i].rotation.z=s*(1.73+.54*Math.sin(beat+s*1.56))
        if(bull)arms[i].rotation.z=s*(.55+.37*Math.sin(beat))
        if(leading)arms[i].rotation.z=s*(1.35+1.03*Math.cos(boost*5.6))
      }
      if(solemn||quiet)arms[i].rotation.set(0,0,-s*.49)
      else if(clap)arms[i].rotation.set(-.19,-s*1.43,-s*(.84+.343*Math.cos(t*14.6)))
      else if(rally||entrance){
        const pulse=Math.sin(beat*(1+.035*(team.index%7))+s*(signature===3?1.57:.12))
        const lift=bird?1.31:sea?1.78:bull?.98:2.04
        arms[i].rotation.set(-.25-.31*flourish,s*(signature===4?.32:0),s*(lift+.5*pulse))
      }
      const step=dance&&!sea?Math.max(0,s*Math.sin(beat)):0
      legs[i].position.set(s*(.23+.135*step),step*.302,.214*step)
      legs[i].rotation.x=step*.24
    }
    // Local part poses are baked together; stage supplies the world transform.
    suit.updateMatrix();head.updateMatrix()
    head.matrixWorld.multiplyMatrices(suit.matrix,head.matrix)
    suit.matrixWorld.copy(suit.matrix)
    for(const arm of arms){arm.updateMatrix();arm.matrixWorld.multiplyMatrices(suit.matrix,arm.matrix)}
    for(const leg of legs){leg.updateMatrix();leg.matrixWorld.copy(leg.matrix)}
    for(const {mesh,parts} of batches){
      mesh.count=parts.length
      for(let i=0;i<parts.length;i++){
        const [parent,local]=parts[i]
        mesh.setMatrixAt(i,pose.multiplyMatrices(parent.matrixWorld,local))
      }
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
