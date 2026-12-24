import * as T from 'three'
import {bases,random,canvasTex} from './ground.js'

// Stamp a small reusable map onto each patch of clay. Rebuild from the
// pitch count when scrubbing so replays never add wear to the live game.
function cleatMap(mound){
  return canvasTex(512,512,c=>{
    const rng=random(mound?244:130)
    c.translate(256,256);c.scale(128,128)
    for(let i=0;i<165;i++){
      c.save()
      const front=i%2
      const x=mound?(front?.12:0):(i%4<2?-.79:.79)
      const z=mound?(front?1.29:.13):front?-.48:.32
      c.translate(x+(rng()-.5)*.5,z+(rng()-.5)*.37)
      c.rotate((mound&&front?.26:Math.PI*.46)+(rng()-.5)*1.49)
      c.fillStyle=i%3?'#713d212f':'#ffc47c46'
      c.beginPath();c.ellipse(0,0,.071,.173,0,0,Math.PI*2);c.fill()
      c.fillStyle='#49251572'
      for(let j=0;j<6;j++)c.fillRect(j%2?.024:-.042,Math.floor(j/2)*.085-.087,.018,.032)
      c.restore()
    }
    if(!mound)for(let j=0;j<170;j++){
      c.fillStyle=j%3?'#bb7046e8':'#a26037bb'
      c.fillRect((j%2?.33:-.43)+rng()*.04,rng()*1.8-.98,.057+rng()*.1,.01+rng()*.063)
    }
  })
}

export function fieldEffects(park){
  const plane=park.getObjectByName('turf')
  const marks=[false,true].map(mound=>{
    const mat=new T.MeshBasicMaterial({map:cleatMap(mound),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
    const geo=new T.PlaneGeometry(4,4,32,32)
    const pos=geo.attributes.position
    if(mound)for(let i=0;i<pos.count;i++){
      const d=Math.hypot(pos.getX(i),pos.getY(i))
      const t=T.MathUtils.clamp((d-.63)/2.13,0,1)
      pos.setZ(i,.004+.212*(1-t*t*(3-2*t)))
    }
    const patch=new T.Mesh(geo,mat)
    patch.position.set(0,.011,mound?-18.44:0)
    patch.rotation.x=-Math.PI/2
    park.add(patch)
    return patch
  })
  const dirt=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),128)
  dirt.frustumCulled=false
  const obj=new T.Object3D()
  park.add(dirt)
  const rng=random(421)
  const clods=Array.from({length:32},()=>[rng(),rng(),rng(),rng(),rng()])
  const colors=['#8d462a','#d18755','#ac5b32','#e0a46c'].map(c=>new T.Color(c))
  return g=>{
    const wet=park.userData.wet||0
    plane.userData.moisture.value=wet
    const pitches=g?g.score[0].pitches+g.score[1].pitches:0
    for(const m of marks){
      m.visible=pitches>0
      m.material.opacity=Math.min(.95,.06+.052*Math.sqrt(pitches))
    }
    dirt.count=0
    const p=g?.play
    if(!p)return
    const t=g.active?g.age:p.elapsed+g.age
    function burst([x,z],age,dir,strength){
      if(age<0||age>.87)return
      for(const [r,a,h,delay,spin] of clods){
        const t=age-delay*.175
        const height=t*(1.13+2.21*h)*strength-4.905*t*t
        if(t<0||height<0||dirt.count>=128)continue
        const angle=dir+(a-.5)*2.86
        const d=t*(1.52+4.23*r)
        const size=(.023+spin*.047)*(1-.22*wet)*(1-t)
        obj.position.set(x+Math.sin(angle)*d,.078+height,z+Math.cos(angle)*d)
        obj.rotation.set(angle,t*11,spin+t*6)
        obj.scale.set(size,size*.57,size*1.8);obj.updateMatrix()
        dirt.setColorAt(dirt.count,colors[dirt.count%4])
        dirt.setMatrixAt(dirt.count++,obj.matrix)
      }
    }
    if(p.dive?.origin){
      const [x,z]=g.fielders[p.dive.index]
      if(Math.hypot(x,z+20)<29)burst([x,z],t-p.dive.start-.22,Math.atan2(x-p.dive.origin[0],z-p.dive.origin[1]),.87)
    }
    for(const r of p.runners){
      if(r.slide){
        const base=p.dash?.to||r.slide.base
        const [x,z]=bases[base],from=bases[p.dash?.pickoff?base+1:base-1]
        const angle=Math.atan2(x-from[0],z-from[1])
        burst([x-1.18*Math.sin(angle),z-1.18*Math.cos(angle)],t-r.slide.start-r.slide.duration*.42,angle,1)
      }
      if(r.turn)burst(bases[r.turn.base],t-r.turn.at,r.turn.base*Math.PI/2+.785,.72)
    }
    if(dirt.count){
      dirt.instanceColor.needsUpdate=true
      dirt.instanceMatrix.needsUpdate=true
    }
  }
}
