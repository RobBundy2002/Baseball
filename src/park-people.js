import {pedestrianLight} from './passing-scene.js'
import {departures,gateOpen,tarpFront,rakePass} from './park-events.js'
import {coachAt} from './plays.js'
import {hasFinish,cutAt} from './finish.js'
import * as T from 'three'
import {bases} from './ground.js'
import {skinTones} from './appearance.js'
import {benchSpot,laneDepth,moundHeight} from './park-sidelines.js'

const pi=Math.PI,clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{const n=clamp(x);return n*n*(3-2*n)}
const poseWindow=(age,length=1.2)=>ease(age/.17)*(1-ease((age-length+.32)/.32))

// Resolve calls from the scorer rather than the animation clock. A replay can
// seek directly to the tag frame without storing a second set of decisions.
export function signals(game){
  const calls=[null,null,null,null,null]
  if(!game)return calls
  const {phase,age,play,msg='',pitch,swing}=game
  const result=phase==='result'
  const t=result?(play?.elapsed||0)+age:age
  const signal=(base,action,t)=>{calls[base]={action,weight:poseWindow(t,1.42)}}
  if(result&&game.appeal)signal(game.hitter?.bats==='L'?3:1,game.appeal==='Held up'?'safe':'out',age)
  if(result&&!play){
    if(msg.includes('Foul'))signal(4,'foul',age)
    else if(swing||/strike|too early|too late/i.test(msg)||pitch&&Math.max(Math.abs(pitch.x),Math.abs(pitch.y))<=1)signal(4,'out',age)
    if(game.steal&&game.stealResult)signal(game.steal+1,game.stealResult.startsWith('Stole')?'safe':'out',age)
  }
  if(!play)return calls
  // On a steal/pickoff the receiving glove begins its tag before the
  // runner arrives. Wait for the scorer's settled decision in that case.
  if(play.dash){
    const r=play.runners.find(runner=>runner.start===play.dash.from)
    if(result&&r)signal(play.dash.to,r.out?'out':'safe',age)
    return calls
  }
  if(play.ruling)signal(play.ruling.base,'out',t-play.ruling.at)
  if(play.caught&&play.pickup&&!play.ruling){
    signal(play.pos[0]<-12?3:play.pos[0]>12?1:2,'out',t-play.pickup.at)
  }
  if(result&&play.homer)signal(4,'homer',age)
  else if(result)for(const r of play.runners||[]){
    if(!r.out&&r.pos>r.start&&r.pos===Math.round(r.pos)&&!calls[r.pos])signal(r.pos,'safe',age)
  }
  return calls
}

// One reusable geometry per shape. Every athlete off the active roster is
// batched here, including the two warmup lanes on each side.
export function parkPeople(root,home,dugouts,pens,aisles=[]){
  const mat=new T.MeshLambertMaterial()
  const ball=new T.InstancedMesh(new T.SphereGeometry(1,8,5),mat,2700)
  const rod=new T.InstancedMesh(new T.CylinderGeometry(.87,1,1,7),mat,2200)
  for(const mesh of [ball,rod]){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    root.add(mesh)
  }
  const positions=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
  const palette=new Map()
  const black='#101b2b',glove='#814324',white='#fff9ed'
  const ump={jersey:'#192736',trim:'#f7f3db',cap:'#0a1321',pants:'#79818a'}
  const attendants={jersey:'#5d886b',trim:'#d0e1c7',cap:'#e2c393',pants:'#bb9c75'}
  const concessions={jersey:'#d74129',trim:'#fff0be',cap:'#e8462e',pants:'#1b2b48'}
  const arrivals=[home.primary,home.secondary,'#597dae','#f1ede3','#425453','#9b3748'].map((jersey,i)=>({jersey,trim:white,cap:i%2?home.primary:black,pants:i%3?'#273c54':'#9c774a'}))
  const uniforms=[{jersey:'#19314c',trim:'#ec6137',cap:'#ec6137',pants:'#bcc6d1'},
                  {jersey:white,trim:home.primary,cap:'#132337',pants:white}]
  let origin,cs,sn,scale
  const local=(x,y,z)=>new T.Vector3(origin[0]+(cs*x+sn*z)*scale,origin[1]+y*scale,origin[2]+(cs*z-sn*x)*scale)
  function stamp(mesh,color){
    if(!palette.has(color))palette.set(color,new T.Color(color))
    positions.updateMatrix()
    mesh.setMatrixAt(mesh.count,positions.matrix)
    mesh.setColorAt(mesh.count++,palette.get(color))
  }
  function dot(x,y,z,w,h,d,color){
    positions.position.copy(local(x,y,z))
    positions.rotation.y=Math.atan2(sn,cs)
    positions.rotation.x=positions.rotation.z=0
    positions.scale.set(w*scale,h*scale,d*scale)
    stamp(ball,color)
  }
  function link(a,b,width,color){
    axis.subVectors(b,a)
    positions.position.copy(a).lerp(b,.5)
    positions.scale.set(width*scale,axis.length()+.012,width*scale)
    positions.quaternion.setFromUnitVectors(up,axis.normalize())
    stamp(rod,color)
  }
  function actor(xyz,yaw,kit,n,{crouch=0,signal,wind=0,kick=0,receive=0,runner=false,coach=false,step=0,rake=false,camera=false,vendor=false,sale=0,pull=false,rest=0,clock=0,live=false,mask=false,signing=false,waiting=false}={}){
    origin=xyz;cs=Math.cos(yaw);sn=Math.sin(yaw);scale=live?1.26:1
    const skin=skinTones[n%skinTones.length],action=signal?.action,amt=signal?.weight||0
    const rock=Math.sin(clock*2.37+n)*.018
    const h=.98-.42*crouch+rock,lean=.15*crouch+.36*wind+.19*rest*amt
    const {pants,jersey,trim,cap}=kit
    link(local(0,h-.04,0),local(0,h+.42,lean),.214,jersey)
    dot(0,h+.39,lean,.256,.112,.168,jersey)
    dot(0,h-.044,0,.19,.13,.161,pants)
    dot(0,h+.01,0,.195,.05,.18,black)
    dot(0,h+.53,lean,.086,.114,.108,skin)
    dot(0,h+.675,lean+.03,.131,.17,.131,skin)
    dot(0,h+.766,lean,.143,.121,.155,cap)
    dot(0,h+.719,lean+.131,.14,.019,.117,cap)
    if(vendor){
      const drinks=n%4===0
      dot(0,h-.04,.47,.43,.067,.28,drinks?'#478abb':'#cb4833')
      for(const i of [-1,0,1]){
        const y=h+.086+(i===1?sale*.34:0),x=.186*i+(i===1?sale*.19:0)
        dot(x,y,.47,.068,.098,.068,drinks?'#fdf9ee':'#ef3933')
        dot(x,y+.093,.47,.077,.035,.078,drinks?'#aac2dd':'#ffdf99')
      }
    }
    // The shaft clears the right thigh even on a long stride. Both
    // hands use the same line as the handle so the grip never floats.
    const shaft=rake?f=>local(.78-.63*f,.066+1.24*f,-1.48+2.04*f):null
    if(rake){
      link(shaft(0),shaft(1),.031,'#c69560')
      link(local(-.025,.066,-1.48),local(1.585,.066,-1.48),.059,'#61747a')
      for(let i=-5;i<=5;i++)link(local(.78+i*.152,.067,-1.48),local(.78+i*.152,.015,-1.59),.017,'#a9aeb1')
    }
    if(camera){
      dot(0,h+.64,lean+.26,.175,.118,.107,'#212b38')
      link(local(0,h+.64,lean+.29),local(0,h+.64,lean+.67),.095,'#ddd9cd')
      dot(0,h+.64,lean+.69,.112,.112,.061,black)
      if(crouch<.5){
        const hub=local(0,1.27,.43)
        for(const [x,z] of [[-.38,.13],[.38,.13],[0,.93]]){
          link(hub,local(x,.04,z),.028,black)
          link(hub,local(x*.61,.53,.43+(z-.43)*.61),.042,'#616c72')
        }
        link(hub,local(0,h+.61,.43),.072,black)
        link(local(0,h+.65,.25),local(0,h+.65,.63),.163,black)
        dot(0,h+.65,.74,.109,.109,.03,'#415980')
        dot(0,h+.85,.34,.159,.103,.049,black)
        dot(.138,h+.77,.53,.036,.027,.026,'#ff3d1a')
      }
    }
    if(mask){
      dot(0,h+.64,lean+.145,.131,.146,.04,black)
      for(const dy of [.59,.65,.71])link(local(-.122,h+dy,lean+.185),local(.122,h+dy,lean+.185),.01,'#969da1')
    }else{
      dot(0,h+.66,lean+.154,.028,.04,.025,skin)
      for(const s of [-1,1])dot(s*.055,h+.683,lean+.151,.014,.009,.01,black)
    }
    for(const s of [-1,1]){
      const up=(s>0?kick:0)+Math.max(0,-s*step)*.22
      const foot=local(s*(.18+crouch*.09),.08+up*.49,crouch*.38+wind*s*.33+s*step*.26)
      const knee=local(s*(.137+crouch*.11),.49+up*.48,crouch*.48+wind*s*.2+up*.39)
      link(local(s*.1,h-.05,0),knee,.098,pants)
      link(knee,foot,.075,pants)
      dot(s*(.18+crouch*.09),.072+up*.49,.045+crouch*.38+wind*s*.33+s*step*.26,.083,.065,.156,black)
      const shoulder=local(s*.185,h+.395,lean)
      let lift=-1.3+crouch*.64+rest*.43,reach=.17+crouch*.22+rest*.18
      if(action==='safe'||action==='foul'||s<0&&action==='out')lift+=amt*(action==='safe'?1.32:2.39)
      if(s<0&&action==='homer')lift+=amt*(2.54+.5*Math.sin(clock*10))
      if(vendor){lift=-.91+(s>0?1.42*sale:0);reach=.49}
      if(coach){
        lift+=runner==='Hold'?1.84:runner==='Tag up'?1.19:s<0&&runner?1.69+Math.sin(clock*6)*.94:.37*Math.sin(clock*2.3+s)
        reach+=runner?.13:0
      }
      if(wind){lift+=s<0?2.2*wind:.9*wind;reach+=s<0?.45*wind:.16*wind}
      if(receive&&s>0){lift+=.47*receive;reach+=.11*receive}
      const elbow=local(s*(.2+.285*Math.cos(lift)),h+.386+.31*Math.sin(lift),lean+.038+.22*wind)
      const hand=local(s*(.188+.51*Math.cos(lift)),h+.405+.555*Math.sin(lift),lean+reach)
      if(rest&&crouch===1){
        elbow.copy(local(s*.254,h+.147,.22))
        hand.copy(local(s*.162,h+.09,.46))
      }
      if(signing||waiting){
        const stroke=signing&&s===1?.036*Math.sin(clock*15):0
        elbow.copy(local(.23*s,h+.18,.22))
        hand.copy(local((waiting?.23:.09)*s+stroke,1.18+(s===1?.075:0),waiting?.51:.62))
        if(signing&&s===1){
          link(hand,local(.035+stroke,1.133,.71),.018,black)
          dot(0,1.086,.71,.063,.063,.063,white)
        }
      }
      if(rake){
        hand.copy(shaft(s>0?.72:.895))
        elbow.copy(local(s>0?.425:-.188,h+.03,s>0?.044:.231))
      }
      if(pull)hand.copy(local(s*.23,h-.23,.51))
      if(sale&&s>0)dot(.62,h+.63,.5,.081,.12,.08,'#ffcc64')
      if(camera)hand.copy(local(s*.106,h+.57,lean+(s>0?.27:.456)))
      if(!rake&&!coach&&!mask&&!signal&&step)hand.addScaledVector(local(0,0,1).sub(local(0,0,0)),-s*step*.26)
      if(s<0&&action==='out'){hand.y+=.156*amt*scale;hand.x+=cs*.22*amt*scale;hand.z-=sn*.22*amt*scale}
      if(s<0&&action==='homer'){hand.x+=cs*.25*Math.cos(clock*10)*amt;hand.z-=sn*.25*Math.cos(clock*10)*amt}
      link(shoulder,elbow,.079,jersey)
      link(elbow.clone().lerp(shoulder,.11),elbow,.081,trim)
      link(elbow,hand,.054,skin)
      positions.position.copy(hand);positions.scale.setScalar((mask&&kit!==ump&&s>0?.149:.067)*scale)
      stamp(ball,mask&&kit!==ump&&s>0?glove:skin)
    }
  }
  let previous=-1,priorPhase='',lastSide
  return function update(t,g,economy){
    const play=g?.play,live=!!play
    const phase=(g?.phase||'menu')+g?.half+g?.replay+play?.ruling?.at
    // Update distant decoration less often than the close-up calls.
    if(priorPhase===phase&&lastSide===g?.cameraId&&t>=previous&&t-previous<1/(economy?16:30))return
    previous=t;priorPhase=phase;lastSide=g?.cameraId
    ball.count=rod.count=0
    const time=g?.time??t
    if(!g||g.warming){
      if(!economy){
        // Reserve the street crossing for the walk signal. Feet follow the
        // curb ramps, including the moments before and after the crossing.
        const walk=pedestrianLight(time)
        for(let j=0;j<4;j++){
          const s=(j+Math.floor(time/30))%2?1:-1,u=walk?clamp((time%30-21-j*.2)/8):0
          const z=101+s*(5.84-11.68*u)
          actor([j*.8-1.2,Math.abs(z-101)>5?.143:.03,z],s>0?pi:0,arrivals[j],j,
            {step:u>0&&u<1?.82*Math.sin(time*6+j):0,clock:time})
        }
        actor([-26.72,.06,73],pi/2,uniforms[1],5,{signing:true,crouch:.22,clock:time})
        actor([-25.34,.06,73],-pi/2,arrivals[2],8,{waiting:true,clock:time})
        for(let j=0;j<3;j++)actor([-24.38+j*.87,.06,73.2],-pi/2,arrivals[j],j+3,{clock:time})
      }
      for(const [i,x] of (root.userData.gates||[]).entries()){
        const open=gateOpen(time,i)
        actor([x+1.53,.93,45.59+open*.72],-1.6,attendants,i,{clock:time,signal:{action:'safe',weight:1-open*.78}})
        for(let j=0;j<(economy?3:5);j++){
          const id=i*5+j
          const f=((time*.054+id*.417)%1+1)%1,z=Math.max(47.2-open*4.5,70.5-27.7*f)
          const height=.06+.84*ease((49-z)/2.86)
          const offset=(j%2?.64:-.64)+.18*Math.sin(i+time*.5)
          actor([x+offset,height,z],pi,arrivals[(id+i)%6],id,{step:.88*Math.sin(time*6.8+id),clock:time})
        }
      }
    }
    if(g?.phase==='change'&&g.rainDelay){
      const x=tarpFront(g.age)
      for(let j=0;j<13;j++){
        const z=3-j*3.65
        actor([x+.74,.012,z],-pi/2,attendants,j,{pull:true,crouch:.62,step:.88*Math.sin(time*10+j),clock:time})
        link(new T.Vector3(x,.23,z),new T.Vector3(x+.23,.51,z),.031,white)
      }
    }else if(g?.phase==='change'&&!g.half){
      const rake=rakePass(g)
      for(let j=0;j<4;j++){
        const x=rake.x+(j-1.5)*1.61-.78,z=rake.z+1.48
        actor([x,.012,z],0,attendants,j,{step:.81*Math.sin(g.age*6.3+j),rake:true,clock:time})
      }
    }
    if(g?.teams?.[0]){
      uniforms[0].trim=uniforms[0].cap=g.teams[0].primary
    }
    for(const [i,[a,b]] of aisles.entries()){
      if(economy&&i%2)continue
      const phase=time*.29+i*2.44
      const exit=i%2&&departures(g)>0
      const sale=i%2?0:ease((Math.abs(Math.sin(phase))-.84)/.14)
      const f=exit?(time*.115+i*.17)%1:.5+.47*Math.sin(phase)
      const pos=a.map((x,j)=>x+(b[j]-x)*f)
      const yaw=Math.atan2(b[0]-a[0],b[2]-a[2])+sale*1.44+(exit?0:Math.PI)*poseWindow((phase+Math.PI*2)%(2*Math.PI)-1.43,3.44)
      actor(pos,yaw,i%2?arrivals[i%6]:concessions,i,{clock:time,sale,step:Math.sin(time*5+i)*(exit?1:Math.cos(phase)*(1-sale)),vendor:i%2===0})
    }
    if(!economy)for(const side of [-1,1]){
      const x=side*46,z=-31
      actor([x,.02,z],Math.atan2(-x,-z)+.21*Math.sin(time*.52),ump,4+side,{camera:true,crouch:.88,clock:time})
      actor([x+side*1.46,.02,z-1.5],Math.atan2(-x,-z),attendants,6+side,{camera:true,crouch:.13,clock:time})
    }
    const scene=g?.pregame?.part
    if(g?.phase==='change'&&g.half&&g.inning!==7){
      // A player returning to the first-base dugout flips the inning
      // ball to a real lower-bowl seat before greeting the rail.
      const bay=dugouts.find(d=>d.side&&d.panel===5)
      if(bay){
        const {P,rot}=bay
        const t=g.age,f=clamp((t-.74)/1.13),x=-2.16+t*1.14
        actor(P(x,.04,-1.21),rot+pi,uniforms[1],3,{clock:time,step:Math.sin(t*7.2)*.62,
          signal:{action:'homer',weight:poseWindow(t-.18,1.03)+poseWindow(t-2,1.15)}})
        actor(P(1.04,.04,.29),rot,uniforms[1],7,{clock:time,signal:{action:'homer',weight:poseWindow(t-2,1.15)}})
        if(f>0&&f<1){
          positions.position.set(...P(-1.24+f*3.11,1.82+f*3.01+6.28*f*(1-f),-1.08+f*9.64))
          positions.scale.setScalar(.053);stamp(ball,white)
        }
      }
    }
    const empty=['meeting','anthem','field'].includes(scene)
    const intro=['team','lineup','manager'].includes(scene)
    for(const section of dugouts){
      if(empty||intro&&g.pregame.side===section.side)continue
      const {P,rot,side,panel}=section
      const kit=uniforms[side]
      const cheering=side===g?.half&&(play?.homer||g?.walkoff||g?.active||play?.runs||play?.hit)
      for(let j=0;j<5;j++){
        const n=panel*5+j
        const lean=(j+panel)%3===0||cheering&&j%2
        const f=Math.sin(time*1.45+n)
        actor(P(...benchSpot(section,j,lean)),rot+.2*f,kit,n,{
          clock:time,crouch:lean?.12:1,rest:1,signal:cheering?{action:n%3?'homer':'safe',weight:(.73+.25*f)*Math.min(1,Math.max(0,g.age*3-n%5*.16))}:null
        })
      }
    }
    for(const {P,rot,side,len=11} of pens){
      if(empty||!side&&g?.pregame?.source>=24.6&&g.pregame.source<27.95)continue
      const kit=uniforms[side]
      const relief=g?.teams?.[side]?.pen
      const ready=relief?.find(p=>p.id===g?.warmingArm)
      const seated=(relief?.length??3)-Number(!!ready)
      let placed=0
      for(const s of [1,-1]){
        const x=s*(len*1.5+10.42)/2
        for(const shift of [-.72,.72]){
          if(placed++>=seated)continue
          actor(P(x+shift,.05,3.24),rot-s*.21,kit,side*7+(s+1)+(shift>0?1:0),{
            crouch:1,rest:.86,clock:time
          })
        }
      }
      if(ready){
        const lane=0
        const d=laneDepth(lane)
        const cycle=(time+lane*1.87+side*.91)%4.4
        const wind=poseWindow(cycle-.845,.705)
        const kick=poseWindow(cycle-.39,.63),receive=poseWindow(cycle-1.35,1.06)
        const toss=clamp((cycle-1.08)/.56),back=clamp((cycle-2.19)/1.1)
        const travel=toss-back
        const from=P(-9.15,moundHeight+.018,d),to=P(9.15,.07,d)
        actor(from,rot+pi/2,kit,ready.number,{wind,kick,clock:time})
        actor(to,rot-pi/2,kit,side*5+lane+3,{crouch:1,receive,mask:true,clock:time})
        if(travel>0&&travel<1){
          const height=(back?1.18:2.146)*(1-travel)+.93*travel+travel*(1-travel)*(back?5.8:1.2)
          const release=back?-8.98:-8.17
          positions.position.set(...P(release+(8.5-release)*travel,height,d-(back?.32:.5)-.18*travel))
          positions.scale.setScalar(.069);stamp(ball,white)
        }
      }
    }
    if(g&&g.phase!=='change'&&!g.cage&&!g.warming&&!(hasFinish(g)&&g.age>=cutAt(g))){
      const calls=signals(g)
      for(const s of [-1,1]){
        const runner=coachAt(g,s===1?1:3)
        actor([s*23.16,.025,-15.32],-s*1.48,uniforms[g.half],s+5,{live,coach:true,clock:time,runner})
      }
      for(let base=1;base<=4;base++){
        if(base===4&&g.hitting&&!g.replay&&(!live||g.active&&g.age<.48))continue
        const [x,z]=bases[base]
        const point=base===4?[g.hitter?.bats==='L'?.055:-.055,.015,2.13]:
          base===2?[2.91,.015,z-4.26]:[x+Math.sign(x)*3.5,.015,z-1.13]
        const yaw=base===4?pi:Math.atan2(x-point[0],z-point[2])
        actor(point,yaw,ump,base+4,{signal:calls[base],live,mask:base===4,
          crouch:base===4&&!live?.58*(1-(calls[4]?.weight||0)):.12,clock:time})
      }
    }
    for(const mesh of [ball,rod]){
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
    }
  }
}
