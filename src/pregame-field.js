import {heritage} from './data/heritage.js'
import {Vector3} from 'three'
import {player} from './player.js'
import {positionAt,defensiveSlot} from './lineup.js'
import {flagShot} from './colors.js'
import {smooth} from './fielding.js'
import {moundHeight,releaseFor} from './pitching.js'
import {anthemLength,flyoverAt} from './pregame-plan.js'
import {homeDrills,starter} from './warmup.js'
import {flyover} from './flyover.js'

const v=(...args)=>new Vector3(...args)
function onLine(side,i){
  const lane=4.32+i*.93
  return v((side?1:-1)*(lane+.48),.012,-lane+.48)
}
// Keep each uniform and face consistent as the anthem camera pans.
export function lineup(view,g,side,i){
  const key='finish|anthem'+side+'-'+i
  if(!view.models.has(key)){
    const model=player(g.teams[side],!!side,'lineup',g.players[side][i],true)
    view.models.set(key,model);view.crew.add(model.root)
  }
  return view.models.get(key)
}
export function bay(view,side){
  return view.park.userData.tour.dugouts.find(d=>d.side===side&&d.panel===(side?5:2))
}
export function manager(view,g,side){
  const key='finish|plate-'+side
  if(!view.models.has(key)){
    const ump=side===2,team=g.teams[side%2]
    const person={id:ump?'plate-umpire':'skipper-'+team.id,name:ump?'Umpire':team.manager,
      official:ump,staff:true,model:'man',number:ump?42:side?80:86,height:72,weight:ump?206:193,
      hairColor:ump?2:8,hairStyle:'Cropped',eyeWear:'None',sleeves:'Short'}
    const actor=player(team,side===1,'lineup',person)
    view.models.set(key,actor);view.crew.add(actor.root)
  }
  return view.models.get(key)
}
function introductions(view,g,c){
  const {part,side,i,age:t}=c
  const {P,rot}=bay(view,side)
  const name=t-(part==='manager'?1.8:2)
  const wave=smooth(name/.35)*(1-smooth((name-1.23)/.68))
  const aspect=view.camera.aspect
  if(side&&homeDrills(view,g,c))return
  let focus,yaw
  for(let j=0;j<=10;j++){
    const coach=j===10,star=coach?part==='manager':j===i
    if(side&&!coach&&positionAt(g.teams[side],j)!=='DH')continue
    const actor=coach?manager(view,g,side):lineup(view,g,side,j)
    const {root}=actor
    root.visible=true
    const offset=side?(coach?-.85:1.14):(j-5)*1.36
    root.position.set(...P(offset,.052,star?.58:1.11))
    root.rotation.y=rot+.06*Math.sin(c.elapsed+j)
    const style=coach&&star?g.teams[side].index%3:0
    if(style===1)root.rotation.y+=.27*wave
    actor.pose(c.elapsed+j*.2,{salute:style===2?.32*wave:0,
      waveHello:star&&style!==2?wave*(side?1:.24):0,emotion:star?.68:.2})
    if(star){focus=root.position.clone();yaw=root.rotation.y}
  }
  if(part==='team'){
    if(side)return view.shot(v(4-t*1.36,11,7),v(0,1,-39),Math.max(53,74/aspect))
    return view.shot(v(...P(-8+t*1.6,1.66,-5)),v(...P(-3+t,1.25,1)),Math.max(33,49/aspect))
  }
  const angle=yaw+.29-.112*t,dist=side?4.4-.22*t:3.56
  const eye=focus.clone().add(v(Math.sin(angle)*dist,1.62,Math.cos(angle)*dist))
  view.shot(eye,focus.add(v(0,side?1.19:1.42,0)),Math.max(side?31:23,34/aspect))
}

function clearLines(view,g,t){
  for(let side=0;side<2;side++){
    const {P,len}=bay(view,side)
    const x=(side?1:-1)*len
    const door=v(...P(x,.04,-.45)),inside=v(...P(x,.04,2.51))
    let n=0
    for(let i=0;i<g.players[side].length;i++){
      if(side&&i<10&&positionAt(g.teams[side],i)!=='DH')continue
      const start=onLine(side,i),d=start.distanceTo(door)
      const age=Math.max(0,t-n++*.39)
      const speed=5.9*Math.min(1,age/.45)
      const meters=age<.45?age*speed/2:5.9*(age-.225)
      if(meters>d+2.92)continue
      const actor=lineup(view,g,side,i)
      const pos=actor.root.position
      actor.root.visible=true
      if(meters<=d)pos.copy(start).lerp(door,meters/d)
      else pos.copy(door).lerp(inside,(meters-d)/2.96)
      const target=meters<d-.01?door:inside
      actor.root.rotation.y=Math.atan2(target.x-pos.x,target.z-pos.z)
      actor.pose(t,{sprint:{meters,pace:speed,top:5.9}})
    }
  }
}
function entrance(view,g,t){
  clearLines(view,g,t)
  const aspect=view.camera.aspect
  for(let i=0;i<9;i++){
    const f=starter(view,g,i),a=onLine(1,defensiveSlot(g.teams[1],i))
    const [x,z]=g.fielders[i]
    const b=v(x,i===0?moundHeight:.012,z)
    const d=a.distanceTo(b),span=d/7.9+1.1
    const age=t-.18-(8-i)*.136
    // Ramp into a sprint, hold through the middle, then brake over the last few steps.
    const u=Math.min(span,Math.max(0,age)),ramp=.73
    const speed=Math.min(1,u/ramp,(span-u)/ramp)
    const fwd=(u<ramp?u*u/(2*ramp):u>span-ramp?span-ramp-(span-u)**2/(2*ramp):u-ramp/2)/(span-ramp)
    const end=Math.atan2(-x,-z),heading=Math.atan2(b.x-a.x,b.z-a.z)
    f.root.visible=true;f.root.scale.setScalar(1)
    f.root.position.copy(a).lerp(b,fwd)
    f.root.rotation.y=heading+smooth((u-span+.65)/.65)*Math.atan2(Math.sin(end-heading),Math.cos(end-heading))
    f.pose(t,{live:true,sprint:{meters:fwd*d,pace:speed*d/(span-ramp),top:7.9}})
  }
  if(t<3.8)view.shot(v(18-t*2,2.7,-20),v(7,1,-8-t*2),52)
  else if(t<8.4){
    const focus=starter(view,g,8).root.position.clone()
    view.shot(focus.clone().add(v(-4.4,1.55,3.6)),focus.add(v(0,1.06,0)),39)
  }
  else{
    const focus=starter(view,g,7).root.position.clone()
    view.shot(focus.clone().add(v(7,3,-9)),focus.add(v(0,1,0)),Math.max(31,41/aspect))
  }
}
// Shake one hand at a time. Both actors reach for the same moving point in
// world space, including during the umpire's turn to the home dugout.
function plateMeeting(view,g,c,flag){
  const anthem=c.part==='anthem',t=anthem?7.6:c.age
  const turn=smooth((t-2.84)/.98),faceFlag=smooth((t-5.88)/1.6)
  const side=t<3.33?0:1,sign=side?1:-1
  const age=t-(side?3.88:.64)
  const weight=smooth(age/.52)*(1-smooth((age-1.55)/.54))
  const meet=v(sign*.426,1.13+.054*Math.sin((age-.52)*Math.PI*3.88),-.146)
  for(let i=0;i<3;i++){
    const ump=i===2
    const {root,pose}=manager(view,g,i)
    root.visible=true
    root.position.set(ump?0:i?.85:-.85,.012,ump?.29:-.58)
    const look=ump?Math.PI+.775*(1-2*turn):i?-.85:.85
    const angle=Math.atan2(flag.x-root.position.x,flag.z-root.position.z)
    root.rotation.y=look+faceFlag*Math.atan2(Math.sin(angle-look),Math.cos(angle-look))
    const greeting=weight&&(ump||side===i)?{hand:0,weight,target:root.worldToLocal(meet.clone())}:null
    const salute=anthem?smooth((c.age-.1*i)/2)*(1-smooth((c.age-anthemLength+1.52)/1.36)):0
    pose(c.elapsed+i*.37,{salute,greeting,emotion:anthem?0:.45})
  }
  const width=Math.max(32,48/view.camera.aspect)
  if(anthem)view.shot(v(1.6-(c.age-24)*.46,1.5,-4.33),v(0,1.25,-.21),width)
  else view.shot(v(-.86+1.72*turn,1.61,-4.16-.87*faceFlag),v(.34*sign*(1-faceFlag)*weight,1.14,-.12),width)
}

function firstPitch(view,g,c){
  const team=g.teams[1],h=heritage[team.id],key='finish|firstPitch-'+team.id
  if(!view.models.has(key)){
    const person={...g.pitcher,id:'honoree-'+team.id,name:h.legend,number:h.number,throws:'R',hairColor:8,model:'man',staff:true}
    const guest=player(team,true,'pitch',person,true,0)
    view.models.set(key,guest);view.crew.add(guest.root)
  }
  const guest=view.models.get(key),catcher=view.fielders[1],t=c.age
  const wind=Math.max(0,t-1.65),f=Math.max(0,Math.min(1,(wind-1)/.86))
  guest.root.visible=catcher.root.visible=true
  guest.root.position.set(0,.013,-13.5);guest.root.rotation.y=0
  guest.pose(c.elapsed,{wind,waveHello:smooth(t/.37)*(1-smooth((t-.84)/.63)),emotion:.77})
  catcher.root.position.set(0,.012,.83);catcher.root.rotation.y=Math.PI
  catcher.pose(c.elapsed,{receive:v(.055,1.04,.49),reach:smooth((t-2.85)/.66),catchAge:t-3.51})
  const ball=view.baseball
  ball.visible=t>1.67&&f<1
  ball.scale.setScalar(.047)
  if(ball.visible){
    if(!f)ball.position.copy(guest.ballPosition())
    else{
      ball.position.lerpVectors(v(...releaseFor(g.pitcher.armSlot)).add(guest.root.position),v(-.055,1.05,.34),f)
      ball.position.y+=4.5*f*(1-f)
    }
  }
  if(t<2.16)view.shot(v(2.52-.45*t,1.49,-9.96),v(0,1.24,-13.5),Math.max(29,44/view.camera.aspect))
  else if(t<3.84)view.shot(v(5.5,2.61,5.4),v(0,1.12,-4.34),Math.max(49,65/view.camera.aspect))
  else view.shot(v(-2.43,1.64,-9.52),v(0,1.12,-13.5),Math.max(32,46/view.camera.aspect))
}

export function pregameField(view,g,c){
  const {part,age:t,elapsed}=c,aspect=view.camera.aspect
  if(part==='firstPitch')return firstPitch(view,g,c)
  if(part==='field')return entrance(view,g,t)
  if(c.side!=null)return introductions(view,g,c)
  const flag=view.park.userData.colors.position
  const anthem=part==='anthem',side=anthem?(Math.floor(t/6)%2):c.side
  if(anthem&&t>=flyoverAt&&t<flyoverAt+9)return flyover(view,t-flyoverAt)
  const slot=anthem?2+1.6*(t%6):c.i??0
  for(let club=0;club<2;club++)for(let i=0;i<g.players[club].length;i++){
    const model=lineup(view,g,club,i),root=model.root
    root.visible=true;root.scale.setScalar(1)
    root.position.copy(onLine(club,i))
    const salute=anthem?smooth((t-i*.024-club*.12)/2)*(1-smooth((t-anthemLength+1.52)/1.36)):0
    const faceFlag=Math.atan2(flag.x-root.position.x,flag.z-root.position.z)
    root.rotation.y=faceFlag+(club?1:-1)*(.55*(1-salute))
    model.pose(elapsed+i*.15,{salute})
  }
  if(part==='meeting'||anthem){
    plateMeeting(view,g,c,flag)
    if(!anthem||t>=24&&t<30)return
  }
  const focus=onLine(side,slot),sign=side?1:-1
  if(t>=4&&t<12||t>=32&&t<39){
    view.shot(...flagShot(view.park.userData.tour.screen,t,aspect))
  }else if(t<4||t>=24&&t<32||t>=48){
    const high=t>=24&&t<32
    view.shot(high?v(8,23,-45):v(Math.sin(t*.3)*3,6.2,10),v(0,high?0:4,-12),Math.max(high?57:72,71/aspect))
  }else{
    view.shot(focus.clone().add(v(-sign*2.31,1.62,-4.42)),focus.add(v(0,1.33,0)),Math.max(26,34/aspect))
  }
}
