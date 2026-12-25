import * as T from 'three'
import {bases,random} from './ground.js'
import {smooth} from './fielding.js'
import {player} from './player.js'
import {celebrationStart,finishHero,plateTime,trot} from './finish.js'

const vec=(x,y,z)=>new T.Vector3(x,y,z)
const plate=i=>vec(bases[i][0],.012,bases[i][1])
const tangents=[vec(18,0,-18),vec(0,0,-25),vec(-25,0,0),vec(0,0,25),vec(17,0,17)]
// Cubic paths share tangents at the bags. Each footpath passes through all
// four bases, with no pivot or jump in speed at the corners.
export function roundBases(progress){
  if(progress>=4)return plate(4).addScaledVector(tangents[4],progress-4)
  const i=Math.max(0,Math.floor(progress)),u=progress-i
  return plate(i).lerp(plate(i+1),smooth(u))
    .addScaledVector(tangents[i],u*(1-u)**2)
    .addScaledVector(tangents[i+1],u*u*(u-1))
}

function cooler(){
  const root=new T.Group(),tub=new T.Group()
  root.add(tub)
  function band(radius,height,y,color){
    const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,height,36),
      new T.MeshStandardMaterial({color,roughness:.38}))
    mesh.position.y=y
    tub.add(mesh)
    mesh.castShadow=true
  }
  band(.315,.57,0,'#f3530b')
  band(.329,.058,.284,'#f8f8ec')
  band(.326,.042,-.275,'#fffbe9')
  band(.317,.016,.18,'#fef6e1')
  band(.317,.016,-.18,'#fef6e1')
  band(.289,.01,.314,'#12364c')
  const handle=new T.Mesh(new T.CylinderGeometry(.032,.032,1,14),new T.MeshStandardMaterial({color:'#e7edf5'}))
  handle.rotation.z=Math.PI/2
  tub.add(handle)
  // A continuous rippling sheet joins the rotating rim to the helmet.
  // Each row follows the water emitted at a particular instant in the pour.
  const sheet=new T.Mesh(new T.PlaneGeometry(1,1,28,20),new T.MeshPhysicalMaterial({
    color:'#a6e4ec',transparent:true,opacity:.54,roughness:.09,clearcoat:1,
    side:T.DoubleSide,depthWrite:false,vertexColors:true
  }))
  const flow=sheet.geometry.attributes.position
  flow.setUsage(T.DynamicDrawUsage)
  const gleam=new T.BufferAttribute(new Float32Array(flow.count*3),3)
  sheet.geometry.setAttribute('color',gleam)
  sheet.frustumCulled=false
  root.add(sheet)
  const tilt=t=>1.73*smooth((t+.46)/.55)*(1-smooth((t-1.05)/.58))
  const count=620,rng=random(9874)
  const splash=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({
    transparent:true,opacity:.69,roughness:.08,depthWrite:false}),count)
  const seeds=Array.from({length:count},(_,i)=>{
    splash.setColorAt(i,new T.Color(['#89cdd8','#d8faff','#bbdfe8','#ffffff'][i%4]))
    return [rng()*.94,(rng()-.5)*.42,rng(),rng()*Math.PI*2,.003+.010*rng()]
  })
  splash.frustumCulled=false
  const drop=new T.Object3D(),vertical=vec(0,1,0),velocity=vec(0,0,0)
  root.add(splash)
  return {root,show(age,lift,hit){
    tub.position.set(0,1.3+.90*lift,-.73+.15*lift)
    tub.rotation.x=tilt(age)
    const duration=.26
    sheet.visible=age>0&&age<.96+duration
    if(sheet.visible){
      for(let j=0;j<=20;j++){
        const t=Math.max(0,age-.96)+(Math.min(age,duration)-Math.max(0,age-.96))*j/20
        const emitted=age-t,angle=tilt(emitted),u=t/duration
        const volume=Math.sqrt(Math.max(0,Math.sin(Math.PI*emitted/.96)))
        for(let i=0;i<=28;i++){
          const k=j*29+i,f=i/14-1
          const x=f*(.11+.13*volume)
          const rim=Math.sqrt(.31**2-x*x)
          const top=2.2+.314*Math.cos(angle)-rim*Math.sin(angle)
          const start=-.58+.314*Math.sin(angle)+rim*Math.cos(angle)
          const ripple=Math.sin(f*19+emitted*21)+.46*Math.sin(f*39-emitted*36)
          const y=top+(hit.y-top)*u+4.905*t*(duration-t)
          flow.setXYZ(k,x*(1-.32*u)+u*hit.x+.011*ripple*u,y,
            start+(hit.z-start)*u+.017*ripple*u)
          const reflection=.79+.16*ripple+.7*Math.abs(f)**12
          gleam.setXYZ(k,reflection,reflection,reflection)
        }
      }
      flow.needsUpdate=gleam.needsUpdate=true
      sheet.geometry.computeVertexNormals()
    }
    splash.count=0
    for(const [start,x,f,angle,r] of seeds){
      const t=age-start
      if(t<duration||t>1.46)continue
      const h=t-duration,speed=.4+f*2.3,up=1.65*Math.sin(angle*7)-.1
      const y=hit.y+up*h-4.905*h*h
      if(y<.025)continue
      const vx=Math.cos(angle)*speed,vz=Math.sin(angle)*speed+.59
      drop.position.set(hit.x+x*.68+vx*h,y,hit.z+vz*h)
      drop.scale.set(r,r*(1.15+Math.abs(up-9.81*h)*.54),r)
      drop.quaternion.setFromUnitVectors(vertical,velocity.set(vx,up-9.81*h,vz).normalize())
      drop.updateMatrix()
      splash.setMatrixAt(splash.count++,drop.matrix)
    }
    splash.instanceMatrix.needsUpdate=true
  }}
}

const groundPoint=([x,z])=>vec(x,.012,z)
const sat=x=>Math.min(1,Math.max(0,x))
const forward=a=>vec(Math.sin(a),0,Math.cos(a))
const angle=d=>Math.atan2(d.x,d.z)
const heading=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f

// Each play gets its own routes and reactions. Rebuild from the play clock
// so a resume or a replay interruption preserves the moment.
export function finishScene(view,g,t,dt){
  for(const actor of view.crew.children)actor.visible=false
  const hero=finishHero(g),p=g.play,homer=!!p?.homer
  const atPlate=homer||p?.insideHomer
  const age=g.age,progress=homer?trot(g):0
  const seed=(g.offense.seed^Math.round((g.time-age)*120)^hero.number*317)>>>0
  const rng=random(seed)
  const [ex,,ez]=view.park.userData.entries?.[g.half]||[g.half?12:-12,0,-3]
  const dugout=vec(ex,.012,ez)
  const origin=atPlate?plate(4):groundPoint(celebrationStart(g))
  const lane=dugout.clone().sub(origin).normalize()
  const sign=rng()>.5?1:-1
  // On a hit, the batter takes off toward the bench and the bench gives chase.
  // A sac fly starts where the retired batter actually stopped to watch the tag.
  const dash=p?.caught?2.3+rng()*2.1:2.5+rng()*3.2
  const center=atPlate?origin.clone():origin.clone()
    .addScaledVector(lane,Math.min(dash,origin.distanceTo(dugout)*.32))
    .add(vec(sign*(.45+rng()),0,.65+rng()))
  const distance=center.distanceTo(dugout)
  const rally=homer?plateTime(g):p?.insideHomer?1.1:Math.max(1.6,Math.min(5.06,distance/7.8+.38))
  const arrival=age-rally
  const dump=arrival-(homer?2.26:1.55)-rng()*.48
  const lift=smooth((dump+1.09)/.59)*(1-smooth((dump-1.56)/.6))
  const duck=g.walkoff?smooth((dump+.1)/.28)*(1-smooth((dump-1)/.46)):0
  // Contact windows use the same park-space target on both skeletons.
  const first=-sign
  const second=homer?1.4:1.11
  const exchange=(i)=>{
    const side=i===0?first:-first,high=i===hero.number%2
    const delta=arrival-(i===0?.44:second)
    const weight=smooth((delta+.35)/.3)*(1-smooth((delta-.066)/.29))
    return {side,high,weight,point:center.clone().add(vec(side*.45,high?1.716:1.26,.32))}
  }
  const pose=(person,position,turn,pace,celebrate=0,gesture=0,carrySide=0,duck=0,contact=null)=>{
    const key='finish|'+person.id
    let actor=view.models.get(key)
    if(!actor){
      actor=player(g.offense,g.half===1,'run',person,true)
      view.models.set(key,actor);view.crew.add(actor.root)
    }
    actor.root.visible=true
    actor.root.position.copy(position)
    actor.root.rotation.y=turn
    let greeting
    if(contact?.weight){
      const target=actor.body.worldToLocal(contact.point.clone())
      // Stop at the surface of the other palm or knuckles.
      target.z-=contact.high?.036:.05
      greeting={...contact,target,hand:person===hero?Number(contact.side>0):Number(contact.side<0)}
    }
    actor.pose(t,{speed:dt*pace,celebrate,gesture,carrySide,lift,duck,greeting})
  }
  const lap=(person,f)=>{
    const pos=roundBases(f),ahead=roundBases(f+.007).sub(pos)
    const salute=(person.number+g.offense.index)%3
    const beat=Math.sin(Math.PI*sat((f-(salute===0?1.02:salute===1?1.84:2.73))/.46))
    const fist=Math.max(beat*.8,smooth((f-2.99)/.52))
    pose(person,pos,angle(ahead),ahead.length()/(.007*4.5),fist*.91,({'Point skyward':1,'Fist pump':4,'Salute':5,'Bat toss':3})[person.celebration]||1)
    return pos
  }
  const follow=homer&&arrival<0
  let subject
  if(follow)subject=lap(hero,progress)
  else{
    const sprint=atPlate?.42:Math.min(1.95,rally*.77)
    const f=sat((homer?arrival:age)/sprint)
    const turnToSecond=smooth((arrival-.54)/(second-.55))
    const turn=heading(atPlate?.78:angle(lane),first*.88*(1-2*turnToSecond),smooth((arrival+.6)/.88))
    subject=origin.clone().lerp(center,smooth(f))
    if(!atPlate)subject.x+=sign*.6*Math.sin(f*Math.PI)
    const speed=6*f*(1-f)*origin.distanceTo(center)/sprint
    const cheer=smooth((arrival+.43)/.47)*(1-duck)
    pose(hero,subject,turn*(1-smooth((arrival-second-.12)/.49)),speed,cheer,
      dump>1.27?1+hero.number%3:4,0,duck,exchange(arrival<(second+.44)/2?0:1))
  }

  const mates=g.offense.roster.filter(person=>person.id!==hero.id)
  // Pick two bench players for the cooler. Players already on the bases
  // join the celebration from their own paths, including the winning runner.
  const runnerFor=person=>p?.runners.find(r=>r.player.id===person.id)
  const waiting=mates.filter(m=>!runnerFor(m)&&m.id!==g.winningRunner?.id)
  const carriers=g.walkoff?waiting.slice(0,2):[]
  if(carriers.length===2){
    const finish=arrival-.46
    const f=sat(1+finish/Math.max(1.15,distance/7.8))
    if(!homer||f>0){
      let bucket=view.models.get('cooler')
      if(!bucket){
        bucket=cooler()
        view.models.set('cooler',bucket)
        view.crew.add(bucket.root)
      }
      const yaw=heading(angle(center.clone().sub(dugout)),0,smooth((f-.65)/.35))
      const anchor=dugout.clone().lerp(center,f)
      anchor.x+=sign*Math.sin(Math.PI*f)*1.8
      bucket.root.visible=true;bucket.root.position.copy(anchor)
      bucket.root.rotation.y=yaw
      const hitter=view.models.get('finish|'+hero.id)
      const crown=hitter.head.localToWorld(vec(0,.182,.015))
      bucket.show(dump,lift,bucket.root.worldToLocal(crown))
      for(let i=0;i<2;i++){
        const side=i?1:-1
        const offset=vec(side*.66,0,-.85).applyAxisAngle(vec(0,1,0),yaw)
        pose(carriers[i],anchor.clone().add(offset),yaw,f>0&&f<1?7.8:0,0,0,side)
      }
    }
  }

  const crew=mates.filter(m=>!carriers.includes(m))
  const cheers=g.walkoff?crew:crew.slice(0,3)
  for(let i=0;i<crew.length;i++){
    const person=crew[i],r=runnerFor(person)
    const rng=random(seed+person.number*13867)
    const runIn=homer&&r&&r.start>0?progress+r.start:0
    if(runIn&&runIn<4){lap(person,runIn);continue}
    if(!cheers.includes(person))continue
    const winner=person.id===g.winningRunner?.id
    const base=r?.scored||winner?plate(4):r&&!r.out?roundBases(r.pos):null
    const start=base||dugout.clone().add(vec((rng()-.5)*5,0,(rng()-.5)*4))
    // Irregular fan, with a moving opening for the camera and the two carriers.
    const side=(i%2?1:-1)*sign
    const greeter=i<2
    const a=side*([0,0,1.39,1.47,.73,.84,.16,1.89,1.94][i]??.33)
    const radius=(i<4?1.58:2.16)+rng()*.23
    const goal=center.clone().add(greeter?vec(side*.9,0,.30):vec(Math.sin(a)*radius,0,-Math.cos(a)*radius))
    const duration=Math.max(.42,start.distanceTo(goal)/(6.8+rng()*1.85))
    const wait=.04+rng()*.61
    const arrive=greeter?rally-.07+i*.44:rally-.4+wait*2.6
    const launch=Math.max(runIn?rally-r.start*4.5:0,arrive-duration)
    const f=sat((age-launch)/Math.max(.35,arrive-launch))
    if(!f&&homer)continue
    // Ease out over the last step. Face along the curved path, then plant
    // and track the hitter instead of spinning at the end of the path.
    const u=f<.8?f*1.1:.88+.12*(1-(1-f)**2*25)
    const spot=start.clone().lerp(goal,u)
    const bend=Math.min(1.55,duration*.39)*side
    spot.x+=Math.sin(u*Math.PI)*bend*lane.z
    spot.z-=Math.sin(u*Math.PI)*bend*lane.x
    const tangent=goal.clone().sub(start).addScaledVector(vec(lane.z,0,-lane.x),Math.cos(u*Math.PI)*Math.PI*bend)
    const facing=heading(angle(tangent),angle(center.clone().sub(goal)),smooth((f-.67)/.33))
    const pace=f>0&&f<1?start.distanceTo(goal)/Math.max(.35,arrive-launch)*Math.min(1.1,(1-f)*6):0
    const since=age-arrive,phase=since*(3.1+rng()*2)+person.number
    const settle=smooth(since/.49)
    const recoil=smooth((dump-.14)/.29)*(1-smooth((dump-.74)/.72))
    const release=greeter?smooth((arrival-(i?second:.44)-.28)/.47):settle
    const crowdIn=release*(.23+.11*Math.sin(phase*.75)-recoil*.37)
    spot.addScaledVector(forward(facing),crowdIn)
    const shout=smooth((f-.62)/.38)*(.78+.22*Math.sin(phase))
    const greeting=greeter?exchange(i):null
    const reaction=greeter&&release<.5?4:[2,1,2,3][(person.number+i)%4]
    pose(person,spot,facing+.1*release*Math.sin(phase),pace,shout,reaction,0,
      recoil*(greeter?.37:.11),greeting)
  }
  const aspect=view.camera.aspect
  if(homer&&arrival< -1.72){
    const next=roundBases(progress+.095)
    const inside=vec(0,0,-19.4).sub(subject).setY(0).normalize()
    const sight=next.clone().sub(subject).normalize()
    const camera=subject.clone().addScaledVector(inside,7.6).addScaledVector(sight,4.3)
    camera.y=2.05+3.65*smooth((progress-1.04)/.62)*(1-smooth((progress-2.21)/.65))
    view.shot(camera,subject.clone().lerp(next,.38).setY(.95),Math.max(31,44/aspect))
  }else{
    const close=smooth((arrival+1.48)/2.74)
    const focus=subject.clone().lerp(center,follow?.1:.24)
    const angle=sign*(-.5+.66*close+.075*Math.sin(age*1.8))
    const camera=focus.clone().addScaledVector(forward(angle),11.3-4.4*close)
    if(p?.caught)camera.x-=3.15
    camera.y=3.06-1.35*close+.056*Math.sin(age*4.4)
    view.shot(camera,focus.setY(1.12),Math.max(36,55/aspect))
  }
}
