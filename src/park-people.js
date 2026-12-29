import {headwear} from './headwear.js'
import {pedestrianLight} from './passing-scene.js'
import {departures,gateOpen,tarpFront,rakeCrews} from './park-events.js'
import {sidelineCrew} from './sideline-crew.js'
import * as T from 'three'
import {skinTones} from './appearance.js'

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

export function autographPose(time){
  const t=time%7.5
  const exchange=ease((t-2.8)/.83)*(1-ease((t-6.38)/.76))
  const hold=ease((t-3.64)/.77)*(1-ease((t-5.67)/.66))
  const signing=ease(t/.27)*(1-ease((t-2.22)/.55))
  return {exchange,hold,signing,stroke:signing?signing*.032*Math.sin(time*15):0}
}

export function parkPeople(root,home,dugouts,pens,aisles=[]){
  const athletes=sidelineCrew(root,home,dugouts,pens)
  // Only park workers, equipment and distant visitors use these batches.
  const mat=new T.MeshLambertMaterial()
  const ball=new T.InstancedMesh(new T.SphereGeometry(1,8,5),mat,4200)
  const rod=new T.InstancedMesh(new T.CylinderGeometry(.87,1,1,7),mat,3600)
  const caps=new T.InstancedMesh(headwear({cap:'#ffffff',detail:false}),new T.MeshLambertMaterial({vertexColors:true}),256)
  caps.name='Aisle and gate fitted caps'
  for(const mesh of [ball,rod,caps]){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    root.add(mesh)
  }
  const positions=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3()
  const palette=new Map()
  const black='#101b2b',white='#fff9ed'
  const attendants={jersey:'#5d886b',trim:'#d0e1c7',cap:'#e2c393',pants:'#bb9c75'}
  const concessions={jersey:'#d74129',trim:'#fff0be',cap:'#e8462e',pants:'#1b2b48'}
  const arrivals=[home.primary,home.secondary,'#597dae','#f1ede3','#425453','#9b3748'].map((jersey,i)=>({jersey,trim:white,cap:i%2?home.primary:black,pants:i%3?'#273c54':'#9c774a'}))
  let origin,cs,sn,scale,exchange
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
  function actor(xyz,yaw,kit,n,{crouch=0,step=0,rake=false,camera=false,vendor=false,snack=false,sale=0,pull=false,clock=0,waiting=false,signal}={}){
    origin=xyz;cs=Math.cos(yaw);sn=Math.sin(yaw);scale=waiting?1:.91+.13*(n%5)/4
    const skin=skinTones[n%skinTones.length],amt=signal?.weight||0
    const rock=Math.sin(clock*2.37+n)*.018
    const h=.98-.42*crouch+rock,lean=.15*crouch
    const {pants,jersey,trim,cap}=kit
    link(local(0,h-.04,0),local(0,h+.42,lean),.214,jersey)
    dot(0,h+.39,lean,.256,.112,.168,jersey)
    dot(0,h-.044,0,.19,.13,.161,pants)
    dot(0,h+.01,0,.195,.05,.18,black)
    dot(0,h+.53,lean,.086,.114,.108,skin)
    dot(0,h+.675,lean+.03,.131,.17,.131,skin)
    positions.position.copy(local(0,h+.717,lean+.023))
    positions.rotation.set(-.066,yaw,0,'YXZ')
    positions.scale.set(1.42*scale,1.21*scale,1.33*scale)
    stamp(caps,cap)
    {
      // Collar piping, ears, hair and a chin break up the silhouette.
      dot(0,h+.471,lean,.152,.034,.132,trim)
      dot(0,h+.584,lean+.066,.091,.089,.077,skin)
      const hair=['#34251d','#c98b55','#3b2621','#211925','#a99a88'][n%5]
      dot(0,h+.66,lean-.056,.138,.162,.098,hair)
      if(n%4===1&&!vendor)dot(0,h+.536,lean-.159,.09,.174,.079,hair)
      for(const s of [-1,1]){
        dot(s*.126,h+.648,lean+.016,.024,.042,.031,skin)
        if(n%5===3)dot(s*.059,h+.69,lean+.14,.058,.036,.027,black)
      }
      if(n%3===0&&!vendor){
        dot(0,h+.241,-.175,.185,.26,.11,'#3d423c')
        for(const side of [-1,1])link(local(side*.123,h+.47,.024),local(side*.153,h+.07,.159),.021,'#404a50')
      }
    }
    if(vendor){
      const drinks=n%4===0
      for(const side of [-1,1]){
        link(local(.13*side,h+.43,.04),local(.32*side,h-.028,.45),.022,white)
        link(local(-.323,h-.03,.47+side*.13),local(.323,h-.03,.47+side*.13),.04,white)
      }
      dot(0,h-.04,.47,.43,.067,.28,drinks?'#478abb':'#cb4833')
      for(const i of [-1,0,1]){
        const y=h+.086+(i===1?sale*.34:0),x=.186*i+(i===1?sale*.19:0)
        dot(x,y,.47,.068,.098,.068,drinks?'#fdf9ee':'#ef3933')
        dot(x,y+.093,.47,.077,.035,.078,drinks?'#aac2dd':'#ffdf99')
        if(drinks)link(local(x,y+.11,.47),local(x+.03,y+.239,.47),.01,'#ec4b4d')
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
    {
      dot(0,h+.66,lean+.154,.028,.04,.025,skin)
      for(const s of [-1,1])dot(s*.055,h+.683,lean+.151,.014,.009,.01,black)
    }
    for(const s of [-1,1]){
      const up=Math.max(0,-s*step)*.22
      const foot=local(s*(.18+crouch*.09),.08+up*.49,crouch*.38+s*step*.26)
      const knee=local(s*(.137+crouch*.11),.49+up*.48,crouch*.48+up*.39)
      link(local(s*.1,h-.05,0),knee,.098,pants)
      link(knee,foot,.075,pants)
      dot(s*(.18+crouch*.09),.072+up*.49,.045+crouch*.38+s*step*.26,.083,.065,.156,black)
      const shoulder=local(s*.185,h+.395,lean)
      const lift=-1.3+crouch*.64+amt*1.32,reach=.17+crouch*.22
      const elbow=local(s*(.2+.285*Math.cos(lift)),h+.386+.31*Math.sin(lift),lean+.038)
      const hand=local(s*(.188+.51*Math.cos(lift)),h+.405+.555*Math.sin(lift),lean+reach)
      if(waiting){
        const {exchange:pass,hold}=exchange
        elbow.copy(local(.23*s,h+.168,.225))
        const contact=s>0?pass:hold
        hand.copy(local(s*(.216-.156*contact),1.033+.33*hold,.46-.11*contact-.066*hold))
      }
      if(rake){
        hand.copy(shaft(s>0?.72:.895))
        elbow.copy(local(s>0?.425:-.188,h+.03,s>0?.044:.231))
      }
      if(pull)hand.copy(local(s*.23,h-.23,.51))
      if(vendor){
        elbow.copy(local(.285*s,h+.174,.245))
        hand.copy(s>0?local(.269+.19*sale,h+.085+.34*sale,.45):local(-.338,h-.03,.458))
      }
      if(camera)hand.copy(local(s*.106,h+.57,lean+(s>0?.27:.456)))
      if(snack&&s===1){
        const sip=.021*Math.sin(clock*4.25+n)
        hand.copy(local(.204,h+.149+sip,.347))
        elbow.copy(local(.254,h+.065,.143))
        dot(.204,h+.156+sip,.347,.067,.121,.067,trim)
        dot(.204,h+.26+sip,.347,.078,.017,.078,white)
        link(local(.204,h+.26+sip,.347),local(.181,h+.364+sip,.347),.009,white)
      }
      if(!rake&&!signal&&!vendor&&!(snack&&s===1)&&step)hand.addScaledVector(local(0,0,1).sub(local(0,0,0)),-s*step*.26)
      link(shoulder,elbow,.079,jersey)
      link(elbow.clone().lerp(shoulder,.11),elbow,.081,trim)
      link(elbow,hand,.054,skin)
      positions.position.copy(hand);positions.scale.setScalar(.067*scale)
      stamp(ball,skin)
    }
  }
  let previous=-1,priorPhase='',lastSide
  return function update(t,g,economy){
    const play=g?.play
    const phase=(g?.phase||'menu')+g?.half+g?.replay+play?.ruling?.at
    // Update distant decoration less often than the close-up calls.
    if(priorPhase===phase&&lastSide===g?.cameraId&&t>=previous&&t-previous<1/(economy?16:30))return
    previous=t;priorPhase=phase;lastSide=g?.cameraId
    ball.count=rod.count=caps.count=0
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
        exchange=autographPose(time)
        const {stroke,signing,hold,exchange:pass}=exchange
        const signingPoint=(x,y,z)=>new T.Vector3(-26.72+z,.06+y,73-x)
        scale=1
        link(signingPoint(.084+stroke,1.235,.554+signing*.054),signingPoint(.035+stroke,1.084+.128*(1-signing),.594+.111*signing),.012,black)
        positions.position.copy(signingPoint(0,1.027+.345*hold,.72+.31*pass+.071*hold))
        positions.scale.setScalar(.038);stamp(ball,white)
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
    if(!g&&root.userData.walk?.visible){
      for(let j=0;j<48;j++){
        const s=j%2?1:-1,a=j*Math.PI/24+s*time*.012,r=96+s*1.6
        actor([Math.sin(a)*r,29,Math.cos(a)*r-51],a+s*pi/2,arrivals[j%6],j,{clock:time,step:.82*Math.sin(time*6+j)})
      }
    }
    if((g?.phase==='change'&&g.rainDelay)||(!g&&root.userData.preview?.moment==='rain')){
      const age=g?.age??root.userData.preview.cycle
      const x=tarpFront(age)
      for(let j=0;j<13;j++){
        const z=3-j*3.65
        actor([x+.74,.012,z],-pi/2,attendants,j,{pull:true,crouch:.62,step:.88*Math.sin(time*10+j),clock:time})
        link(new T.Vector3(x,.23,z),new T.Vector3(x+.23,.51,z),.031,white)
      }
    }else if(g?.phase==='change'&&!g.half){
      for(const [k,rake] of rakeCrews(g).entries()){
        const age=Math.max(0,g.age-k*.32)
        const stride=.81*Math.min(1,age*6,Math.max(0,3.4-age)*5)
        for(let j=0;j<4;j++){
          const n=k*4+j,scale=.91+.13*(n%5)/4
          const x=rake.x+(j-1.5)*1.61-.78*scale,z=rake.z+1.48*scale
          actor([x,.012,z],0,attendants,n,{step:stride*Math.sin(age*6.3+j),crouch:.12+.06*Math.sin(age*4+j),rake:true,clock:time})
        }
      }
    }
    for(const [i,[a,b]] of aisles.entries()){
      if(economy&&i%2)continue
      const phase=time*(.159+(i%7)*.013)+i*2.44
      const leaving=departures(g)||(!g&&root.userData.preview?.moment==='exit'?.37:0)
      const exit=i%2&&leaving>0
      const sale=i%2?0:ease((Math.abs(Math.sin(phase))-.84)/.14)
      const meters=Math.hypot(...b.map((v,j)=>v-a[j]))
      const cycle=(time*1.29/Math.max(1,meters)+i*.17)%1
      // Let spectators pause at the rail and turn toward their row.
      const f=exit?cycle:.5+.466*T.MathUtils.clamp(Math.sin(phase)*(i%2?1.24:1.04),-1,1)
      const pos=a.map((x,j)=>x+(b[j]-x)*f)
      const yaw=Math.atan2(b[0]-a[0],b[2]-a[2])+sale*1.44+(exit?0:Math.PI)*poseWindow((phase+Math.PI*2)%(2*Math.PI)-1.43,3.44)
      if(exit&&leaving>.12){
        for(let j=1;j<=2;j++){
          const u=(cycle+j*.24)%1
          actor(a.map((x,k)=>x+(b[k]-x)*u),yaw,arrivals[(i+j)%6],i+j,{clock:time,step:Math.sin(time*7.16+i+j)})
        }
      }
      const walking=ease((.96-Math.abs(Math.sin(phase)))*6)
      const walk=exit?Math.sin(time*7.16+i):Math.sin(f*meters*5.32)*(1-sale)*walking
      actor(pos,yaw,i%2?arrivals[i%6]:concessions,i,{clock:time,sale,step:walk,vendor:i%2===0,snack:!exit&&i%4===1})
    }
    if(!economy)for(const side of [-1,1]){
      const x=side*46,z=-31
      const target=g?.play&&g.ball?g.ball:[0,0,0]
      const yaw=Math.atan2(target[0]-x,target[2]-z)
      actor([x,.02,z],yaw,attendants,4+side,{camera:true,crouch:.88,clock:time})
      actor([x+side*1.46,.02,z-1.5],Math.atan2(target[0]-x-1.46*side,target[2]-z+1.5),attendants,6+side,{camera:true,crouch:.13,clock:time})
    }
    athletes(time,g,economy,signals(g),exchange,(point,size)=>{
      positions.position.set(...point);positions.scale.setScalar(size);stamp(ball,white)
    })
    for(const mesh of [ball,rod,caps]){
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
}
