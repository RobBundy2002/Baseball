import * as T from 'three'
import {bases,random,canvasTex} from './ground.js'
import {rakeCrews} from './park-events.js'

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

function fieldDetail(park){
  function batch(geometry,material,count){
    const m=new T.InstancedMesh(geometry,material,count)
    m.frustumCulled=false;m.count=0;park.add(m);return m
  }
  const wood=batch(new T.CylinderGeometry(.058,.027,1,8),new T.MeshLambertMaterial({color:'#d0a070'}),14)
  const grass=batch(new T.CircleGeometry(1,8),new T.MeshBasicMaterial({color:'#34401d',transparent:true,opacity:.32}),56)
  const pools=batch(new T.CircleGeometry(1,19),new T.MeshPhongMaterial({color:'#87969a',specular:'#ffffff',shininess:55,transparent:true,depthWrite:false}),14)
  const obj=new T.Object3D()
  function patch(mesh,index,x,y,z,w,h,angle){
    obj.rotation.set(-Math.PI/2,0,angle)
    obj.position.set(x,y,z);obj.scale.set(w,h,1);obj.updateMatrix()
    mesh.setMatrixAt(index,obj.matrix)
    mesh.count=Math.max(mesh.count,index+1)
    mesh.instanceMatrix.needsUpdate=true
  }
  const rng=random(934)
  for(let i=0;i<14;i++){
    const d=6+rng()*28
    patch(pools,i,(i%2?1:-1)*(d+5+rng()*4),.012,-d,.34+rng()*.93,.143+rng()*.23,rng()*2)
  }
  const clay=batch(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:'#703920',transparent:true,depthWrite:false,opacity:.29}),48)
  clay.name='Infield scuffs'
  const ridges=batch(new T.SphereGeometry(1,7,4),new T.MeshLambertMaterial({color:'#a85b36'}),24)
  ridges.name='Slide furrows'
  let furrow=0
  const footprint=new WeakMap()
  const scraped=new T.Matrix4().makeScale(0,0,0)
  let track=0,frame=-1,match,feet,scuffs=0,slides=new WeakMap()
  return (g,wet)=>{
    pools.visible=wet>.06
    pools.material.opacity=wet*(.31+.048*Math.sin((g?.time||0)*4))
    wood.count=0
    if(!g){ridges.count=grass.count=clay.count=0;return}
    const p=g.play,t=g.active?g.age:(p?.elapsed||0)+g.age
    if(!g.replay){
      if(match!==g.cameraId){furrow=ridges.count=track=grass.count=0;match=g.cameraId;frame=-1;feet=null;scuffs=clay.count=0;slides=new WeakMap()}
      if(g.phase==='change')for(const rake of rakeCrews(g))for(const mesh of [clay,ridges])for(let i=0;i<mesh.count;i++){
        const data=mesh.instanceMatrix.array,offset=i*16
        if(data[offset+15]&&Math.abs(data[offset+12]-rake.x)<3.22&&data[offset+14]<=rake.z&&data[offset+14]>rake.z-6.6){
          mesh.setMatrixAt(i,scraped)
          mesh.instanceMatrix.needsUpdate=true
        }
      }
      for(const runner of p?.runners||[]){
        // Space alternating cleats by distance run, independent of frame rate.
        if(!runner.slide&&g.active&&runner.pos>=0&&runner.pos<4){
          const step=Math.floor(runner.pos*24)
          if(step!==footprint.get(runner)&&Math.abs(runner.pos-Math.round(runner.pos))<.102){
            const i=Math.floor(runner.pos),[x,z]=bases[i],[X,Z]=bases[i+1]
            const angle=Math.atan2(Z-z,X-x),u=runner.pos-i,d=step%2?.105:-.105
            patch(clay,scuffs++%48,x+(X-x)*u-d*Math.sin(angle),.013,z+(Z-z)*u+d*Math.cos(angle),.139,.05,-angle)
            footprint.set(runner,step)
          }
        }
        const slide=runner.slide
        if(!slide||slides.get(runner)===slide.start||t<slide.start+slide.duration*.68)continue
        slides.set(runner,slide.start)
        const base=p.dash?.to||slide.base
        const [x,z]=bases[base],from=bases[p.dash?.pickoff?base+1:base-1]
        const a=Math.atan2(from[1]-z,from[0]-x)
        for(const side of [-1,1]){
          const d=.89,offset=.238*side
          obj.rotation.set(0,-a,0)
          obj.position.set(x+d*Math.cos(a)-offset*Math.sin(a),.008,z+d*Math.sin(a)+offset*Math.cos(a))
          obj.scale.set(.55,.024,.055);obj.updateMatrix()
          ridges.setMatrixAt(furrow++%24,obj.matrix)
          ridges.count=Math.min(24,furrow);ridges.instanceMatrix.needsUpdate=true
        }
        for(let k=0;k<6;k++){
          const d=.58+.44*rng(),offset=.49*(rng()-.5)
          patch(clay,scuffs++%48,x+d*Math.cos(a)-offset*Math.sin(a),.014,
            z+d*Math.sin(a)+offset*Math.cos(a),d-.13,.025+.064*rng(),-a+.06*rng())
        }
      }
      if(!g.active)feet=null
      else if(g.time-frame>.161){
        frame=g.time
        g.fielders.forEach(([x,z],i)=>{
          if(!feet||i<6||Math.hypot(x-feet[i][0],z-feet[i][1])<.62)return
          const angle=Math.atan2(z-feet[i][1],x-feet[i][0])
          patch(grass,track++%56,x,.012,z,.189+(p.dive?.index===i?.45:0),.054,-angle)
        })
        feet=g.fielders.map(a=>a.slice())
      }
    }
    ridges.visible=grass.visible=clay.visible=!g.replay
    if(!p||p.dash||g.cage||t>2.2)return
    if(!p.broken)return
    const side=g.hitter.bats==='L'?1:-1
    const split=(g.hitter.number+Math.round(p.speed))%3
    for(let i=0;i<8+3*split;i++){
      const speed=i?2.6+i*.38:4.63
      const dir=i?i*2.35+split*.96:side*(.54+split*.23)
      const vy=i?1.72*Math.sin(i):2.03
      const impact=(vy+Math.sqrt(vy*vy+19.62*Math.max(0,p.initial-.066)))/9.81
      const bounce=Math.max(0,t-impact)
      const f=Math.min(t,impact)+.31*(1-Math.exp(-bounce*3))
      const h=t<impact?p.initial+vy*t-4.905*t*t:.066+Math.max(0,bounce*((9.81*impact-vy)*.24-4.905*bounce))
      obj.position.set(p.sourceX+Math.sin(dir)*speed*f,Math.max(.066,h),-Math.cos(dir)*speed*f)
      obj.scale.set(i?.123:.76,i?.075:.36+.086*split,i?.124:.79)
      obj.rotation.set(h<.11?Math.PI/2:1.114+f*9,dir,0)
      obj.updateMatrix();wood.setMatrixAt(wood.count++,obj.matrix)
    }
    wood.instanceMatrix.needsUpdate=true
  }
}

export function fieldEffects(park){
  const detail=fieldDetail(park)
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
    detail(g,wet)
    plane.userData.moisture.value=wet
    plane.userData.rainTime.value=g?.time||0
    const pitches=g?g.score[0].pitches+g.score[1].pitches:0
    const record=g?.opts?.records?.[1]
    const angle=((record?record.w+record.l:0)+(park.userData.tour?.team?.index||0))%6*Math.PI/6
    plane.userData.cut.value.set(Math.cos(angle),Math.sin(angle))
    const traffic=g?.score?.reduce((sum,line)=>sum+(line.hits||0)+(line.walks||0),0)||0
    plane.userData.wear.value=Math.min(1,Math.sqrt((pitches+traffic*2)/215)*(1+wet*.19))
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
        burst([x-1.18*Math.sin(angle),z-1.18*Math.cos(angle)],t-r.slide.start-r.slide.duration*.42,angle,Math.max(.48,Math.min(1.32,(r.slide.pace||8)/7.8))*(1-(g.wet||0)*.58))
        burst([x-.42*Math.sin(angle),z-.42*Math.cos(angle)],t-r.slide.start-r.slide.duration*.84,angle+.12,.42*(1-(g.wet||0)*.72))
      }
      if(r.turn)burst(bases[r.turn.base],t-r.turn.at,r.turn.base*Math.PI/2+.785,.72)
    }
    if(dirt.count){
      dirt.instanceColor.needsUpdate=true
      dirt.instanceMatrix.needsUpdate=true
    }
  }
}

// Release the actual turned bat about its balance point. Keep both ends
// above the clay through the skid and use the same arc when seeking a replay.
export function looseBat(mesh,start,axis,side,time,toss){
  const vy=toss?1.8:.16
  const flight=(vy+Math.sqrt(vy*vy+19.62*Math.max(.01,start.y-.04)))/9.81
  const t=Math.min(time,flight),bounce=time-t
  const travel=t+.12*(1-Math.exp(-bounce*6))
  const spin=(toss?5.5:2.1)*side*travel
  const direction=axis.clone().applyAxisAngle(new T.Vector3(0,0,1),spin)
  const settle=T.MathUtils.smoothstep(t,flight*.55,flight)
  direction.z+=side*.28*settle
  direction.y*=1-settle
  direction.normalize()
  const low=.035+Math.max(.5*direction.y,-.358*direction.y)
  const h=start.y+vy*t-4.905*t*t
  const y=Math.max(low,h)+Math.max(0,bounce*(.79-4.905*bounce))
  mesh.position.set(start.x-side*travel*(toss?1.72:1.02),y,start.z+travel*.64).addScaledVector(direction,-.5)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction)
}
