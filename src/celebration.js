import * as T from 'three'
import {bases,random} from './ground.js'
import {smooth} from './fielding.js'
import {signature} from './scouting.js'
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

export function showCooler(view,anchor,yaw,hitter,dump,lift){
  let bucket=view.models.get('cooler')
  if(!bucket){
    bucket=cooler()
    view.models.set('cooler',bucket)
    view.crew.add(bucket.root)
  }
  bucket.root.visible=true
  bucket.root.position.copy(anchor)
  bucket.root.rotation.y=yaw
  const crown=hitter.head.localToWorld(vec(0,.182,.015))
  bucket.show(dump,lift,bucket.root.worldToLocal(crown))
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
  // Let the last drops clear the hitter before the break. Each pursuit
  // follows a separate lane to a fixed landing mark on the grass.
  const chase=g.walkoff?dump-1.21:-10
  const style=seed%4
  const headingOut=sign*(1.10+.085*style)
  const away=forward(headingOut),across=vec(away.z,0,-away.x)
  const mark=(along,side)=>center.clone().addScaledVector(away,along).addScaledVector(across,-side*sign)
  const runOut=smooth((chase+.12)/1.68)
  const tumble=smooth((chase-.92)/.61)
  const cameraTrack=smooth((chase+.15)/1.95)
  // Stagger the first two dives across the sliding hitter. The second wave
  // braces alongside them, leaving the near side of the pile open to camera.
  const marks=[
    [.24,-.55,-1.27,1.94,'cross'],[-.31,.52,1.17,2.33,'top'],
    [.97,-.82,0,2.13,'knee'],[-1.07,-.48,0,2.61,'bend'],
    [.82,.89,0,2.54,'knee'],[-1.64,.51,0,2.31,'stand'],
    [-.53,-1.45,0,2.86,'stand'],[1.69,-.24,0,3.07,'stand']
  ]
  const landingPoint=mark(5.85,0)
  const duck=g.walkoff?smooth((dump+.1)/.28)*(1-smooth((dump-1)/.46)):0
  // Select a response per play. No prescribed pair of contacts or pauses.
  const pose=(person,position,turn,pace,celebrate=0,gesture=0,carrySide=0,duck=0,burst=null,pile=null)=>{
    const key='finish|'+person.id
    let actor=view.models.get(key)
    if(!actor){
      const onBase=person.id===hero.id||p?.runners.some(r=>r.player.id===person.id)
      actor=player(g.offense,g.half===1,onBase?'run':'lineup',person,true)
      view.models.set(key,actor);view.crew.add(actor.root)
    }
    actor.root.visible=true
    actor.root.position.copy(position)
    actor.root.rotation.y=turn
    actor.pose(t,{speed:dt*pace,celebrate,gesture,carrySide,lift,duck,burst,pile,
      sprint:pile?{pace,meters:pile.meters,top:6.4,scale:1}:null})
  }
  const lap=(person,f)=>{
    const pos=roundBases(f),ahead=roundBases(f+.007).sub(pos)
    const salute=(person.number+g.offense.index)%3
    const beat=Math.sin(Math.PI*sat((f-(salute===0?1.02:salute===1?1.84:2.73))/.46))
    const wave=smooth((f-3.25)/.23)*(1-smooth((f-3.65)/.31))
    const fist=Math.max(beat*.84,wave)
    const gesture=wave>0?7:({'Point skyward':1,'Fist pump':7,'Salute':5,'Bat toss':3})[person.celebration]||1
    const turn=angle(ahead)+.17*sign*wave
    pose(person,pos,turn,ahead.length()/(.007*4.5),fist*.9,gesture)
    return pos
  }
  const follow=homer&&arrival<0
  let subject
  if(follow)subject=lap(hero,progress)
  else{
    const sprint=atPlate?.42:Math.min(1.95,rally*.77)
    const f=sat((homer?arrival:age)/sprint)
    const pivot=smooth((arrival+.12)/.83)
    const opening=atPlate?.78:angle(lane)
    const turn=heading(opening,sign*(.26+.14*style),pivot)
    subject=origin.clone().lerp(center,smooth(f))
    if(!atPlate)subject.x+=sign*.6*Math.sin(f*Math.PI)
    const speed=6*f*(1-f)*origin.distanceTo(center)/sprint
    const cheer=smooth((arrival+.43)/.47)*(1-duck)
    // A running step through the plate becomes a plant and an arm drive.
    const step=homer?Math.min(.28,Math.max(0,arrival)):0
    const drift=2.9*step*(1-step/.56)*(1-smooth((arrival-.36)/.66))
    subject.x+=drift;subject.z+=drift
    const pulse=arrival-(style===2?.39:.15)
    const startTurn=turn*(1-smooth((arrival-.78)/.51))
    const plant=smooth((chase+.32)/.39)
    const out=heading(startTurn,headingOut,plant)
    const drive=sat((chase+.12)/1.68)
    subject.addScaledVector(away,5.85*runOut)
    pose(hero,subject,out,speed+(homer?5*(1-smooth(arrival/.33)):0)+20.89*drive*(1-drive)*(1-tumble),
      cheer*(1-plant),signature(hero),0,duck,{age:pulse,power:g.walkoff?1:.82,side:sign,hero:true},
      chase>-.32?{role:'slide',weight:tumble,meters:runOut*5.85,age:chase-1.53}:null)
  }

  const mates=g.offense.roster.filter(person=>person.id!==hero.id)
  // Different players lead the charge each time, stable across replay seeks.
  const order=random(seed^0x59a3df)
  for(let i=mates.length-1;i>0;i--){
    const j=Math.floor(order()*(i+1))
    const other=mates[j];mates[j]=mates[i];mates[i]=other
  }
  // Pick two bench players for the cooler. Players already on the bases
  // join the celebration from their own paths, including the winning runner.
  const runnerFor=person=>p?.runners.find(r=>r.player.id===person.id)
  const waiting=mates.filter(m=>!runnerFor(m)&&m.id!==g.winningRunner?.id)
  const carriers=g.walkoff?waiting.slice(0,2):[]
  if(carriers.length===2){
    const finish=arrival-.46
    const f=sat(1+finish/Math.max(1.15,distance/7.8))
    if(!homer||f>0){
      const yaw=heading(angle(center.clone().sub(dugout)),0,smooth((f-.65)/.35))
      const anchor=dugout.clone().lerp(center,f)
      anchor.x+=sign*Math.sin(Math.PI*f)*1.8
      anchor.addScaledVector(away,-1.8*smooth((dump-1.54)/1.25))
      showCooler(view,anchor,yaw,view.models.get('finish|'+hero.id),dump,lift)
      for(let i=0;i<2;i++){
        const side=i?1:-1
        const offset=vec(side*.66,0,-.85).applyAxisAngle(vec(0,1,0),yaw)
        pose(carriers[i],anchor.clone().add(offset),yaw,f>0&&f<1?7.8:1.8*Math.sin(Math.PI*sat((dump-1.54)/1.25)),0,0,side)
      }
    }
  }

  const crew=mates.filter(m=>!carriers.includes(m)).sort((a,b)=>Number(!!runnerFor(b))-Number(!!runnerFor(a)))
  const cheers=g.walkoff?crew:crew.slice(0,Math.max(4,Math.min(6,3+(p?.runners.length||1))))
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
    const closeMate=i<2
    const group=Math.floor((i-9)/2)
    const a=side*([0,0,1.39,1.47,.73,.84,.16,1.89,1.94][i]??(.28+group*.45))
    const radius=(i<4?1.58:i<9?2.16:3.18+.19*(group%2))+rng()*.34
    const goal=center.clone().add(closeMate?vec(side*(1.01+rng()*.15),0,.07+rng()*.29):vec(Math.sin(a)*radius,0,-Math.cos(a)*radius))
    const duration=Math.max(.42,start.distanceTo(goal)/(6.8+rng()*1.85))
    const wait=.04+rng()*.61
    const arrive=rally+(closeMate?-.32+wait*.94:-.48+wait*2.59)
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
    const recoil=g.walkoff?smooth((dump-.14)/.29)*(1-smooth((dump-.74)/.72)):0
    const gather=smooth((since-.09)/.58)
    const crowdIn=gather*((closeMate?.34:.25)+.075*Math.sin(phase*.75)-recoil*.39)
    spot.addScaledVector(forward(facing),crowdIn)
    const response=.52+.21*wait+.12*Math.sin(person.number*2.1)**2
    const shout=smooth((f-response)/(1-response))*(.84+.16*Math.sin(phase))*(1-.49*smooth((since-1.1-wait*2)/.64))
    const reaction=[7,1,2,10,5,8,2][(i+style+person.number)%7]
    const burst={age:since-wait*.74,power:.6+.4*rng(),side,hero:false}
    let yaw=facing+.12*settle*Math.sin(phase),speed=pace,cheer=shout,landing=null
    if(g.walkoff){
      const [dx,dz,rot,touch,role]=marks[i]||[-2.36+.09*i,(i%2?1:-1)*(1.26+.52*Math.floor((i-8)/2)),0,3.06+.09*(i-8),'stand']
      const dive=role==='cross'||role==='top'
      const end=touch+.14*wait
      const after=chase-end
      const target=mark(5.85+dx+(rng()-.5)*(dive?.065:.21),dz+(rng()-.5)*(dive?.08:.3))
      const launchTime=.035+.054*i+.15*wait+.079*Math.sin(i*1.89)**2
      const q=sat((chase-launchTime)/(end-launchTime))
      const stride=smooth(q)
      const chaseTurn=smooth((chase-launchTime+.21)/.43)
      const offset=target.clone().sub(spot)
      // Run on the same side as the landing spot; curve in only at the end.
      const curve=-Math.sign(dz)*(.64+.076*i+.18*wait)*sign
      const line=offset.clone().addScaledVector(across,curve*Math.PI*Math.cos(Math.PI*stride))
      yaw=heading(yaw,angle(line),chaseTurn)
      const faceIn=dive?headingOut+rot*sign:angle(landingPoint.clone().sub(target))
      yaw=heading(yaw,faceIn,smooth((q-.57)/.43))
      spot.lerp(target,stride).addScaledVector(across,curve*Math.sin(Math.PI*stride))
      const meters=offset.length()*stride
      speed+=line.length()*6*q*(1-q)/(end-launchTime)
      cheer*=1-chaseTurn
      if(chaseTurn>0){
        // The outer players keep clapping or punching the air. A fixed pile
        // weight would override those gestures and freeze every upper body.
        const pop=smooth((after+.32)/.37)
        const stand=role==='stand'
        const rise=role==='bend'?smooth((after-.41)/.62):0
        const weight=stand?0:smooth((after+(dive?.51:.38))/(dive?.55:.47))*(1-rise)
        const wave=stand?pop:rise
        if(wave>0){
          cheer=wave
          burst.age=after-(.07+wait*.37)
          yaw+=wave*(.19*Math.sin(phase*.91)+.11*Math.cos(phase*1.7))
        }
        if(!dive){
          const bounce=Math.sin(Math.PI*sat((after+.12)/.48))
          spot.addScaledVector(forward(faceIn),.105*bounce)
        }
        landing={role,weight,meters,age:after}
      }
    }else{
      // Meet a routine homer on the move, then peel off toward the dugout.
      const awayTime=sat((arrival-1.15-wait*.9)/1.94)
      const depart=smooth(awayTime)
      spot.addScaledVector(lane,depart*(3.8+i*.28))
      yaw=heading(yaw,angle(lane),smooth(awayTime*2.75))
      speed+=6*awayTime*(1-awayTime)*(3.8+i*.28)/1.94
      const welcome=smooth((arrival+.54-wait*.4)/.44)*(1-smooth((arrival-.45-wait*.48)/.58))
      spot.addScaledVector(forward(facing),.27*welcome)
      const bounce=sat((arrival+.31-.48*wait)/.43)
      if((person.number+style)%3===0)spot.y+=.115*4*bounce*(1-bounce)*settle
      yaw+=side*(.13+.09*wait)*welcome
      cheer*= (.68+.32*welcome)*(1-smooth(awayTime*3))
    }
    pose(person,spot,yaw,speed,cheer,reaction,0,recoil*(closeMate?.37:.11),burst,landing)
  }
  const aspect=view.camera.aspect
  if(homer&&arrival< -1.72){
    const next=roundBases(progress+.095)
    const inside=vec(0,0,-19.4).sub(subject).setY(0).normalize()
    const sight=next.clone().sub(subject).normalize()
    const sweep=Math.sin(Math.PI*Math.min(1,progress/4))
    const camera=subject.clone().addScaledVector(inside,7.6+1.65*sweep).addScaledVector(sight,4.3-.97*sweep)
    camera.y=2.05+3.65*smooth((progress-1.04)/.62)*(1-smooth((progress-2.21)/.65))
    view.shot(camera,subject.clone().lerp(next,.38).setY(.95),Math.max(31,44/aspect))
  }else{
    const close=smooth((arrival+1.48)/2.74)
    const focus=subject.clone().lerp(center,follow?.1:.24*(1-cameraTrack))
    const angle=sign*(-.5+.66*close+.075*Math.sin(age*1.8)-.37*cameraTrack+.18*Math.sin(seed)*close)
    const camera=focus.clone().addScaledVector(forward(angle),11.3-5.94*close+.61*smooth((arrival-1.1)/1.42))
    if(p?.caught)camera.x-=3.15*(1-cameraTrack)
    camera.y=3.06-1.59*close+.056*Math.sin(age*4.4)+1.39*cameraTrack+
      (g.opts?.championship?1.85*smooth((arrival-2.4)/2.7):0)
    view.shot(camera,focus.setY(1.12-.45*tumble),Math.max(36,55/aspect))
  }
}
