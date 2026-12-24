import {Vector3} from 'three'
import {player} from './player.js'
import {defensiveSlot} from './lineup.js'
import {flagShot} from './colors.js'
import {smooth} from './fielding.js'
import {moundHeight} from './pitching.js'
import {anthemLength,flyoverAt} from './pregame-plan.js'
import {flyover} from './flyover.js'

const v=(...args)=>new Vector3(...args)
function onLine(side,i){
  const lane=4.32+i*.93
  return v((side?1:-1)*(lane+.48),.012,-lane+.48)
}
function lineup(view,g,side,i,featured){
  const key='finish|anthem'+side+'-'+i+(featured?'star':'')
  if(!view.models.has(key)){
    const model=player(g.teams[side],!!side,'lineup',g.players[side][i],featured)
    view.models.set(key,model);view.crew.add(model.root)
  }
  return view.models.get(key)
}
function entrance(view,g,t){
  const aspect=view.camera.aspect
  for(let i=0;i<9;i++){
    const f=view.fielders[i],a=onLine(1,defensiveSlot(g.teams[1],i))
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
  else if(t<8.4)view.shot(v(-23,20,-4-4*t),v(3,0,-12-3.3*t),63)
  else{
    const focus=view.fielders[7].root.position.clone()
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
    const ump=i===2,team=g.teams[i%2],key='finish|plate-'+i
    if(!view.models.has(key)){
      const person={id:ump?'plate-umpire':'skipper-'+team.id,name:ump?'Umpire':team.manager,
        official:ump,staff:true,model:'man',number:ump?42:i?80:86,height:72,weight:ump?206:193,
        hairColor:ump?2:8,hairStyle:'Cropped',eyeWear:'None',sleeves:'Short'}
      const actor=player(team,i===1,'lineup',person)
      view.models.set(key,actor);view.crew.add(actor.root)
    }
    const {root,pose}=view.models.get(key)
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

export function pregameField(view,g,c){
  const {part,age:t,elapsed}=c,aspect=view.camera.aspect
  if(part==='field')return entrance(view,g,t)
  const flag=view.park.userData.colors.position
  const anthem=part==='anthem',side=anthem?(Math.floor(t/6)%2):c.side
  if(anthem&&t>=flyoverAt&&t<flyoverAt+9)return flyover(view,t-flyoverAt)
  const slot=anthem?2+1.6*(t%6):c.i??0
  const hello=t-(c.featured?1.92:0)
  for(let club=0;club<2;club++)for(let i=0;i<g.players[club].length;i++){
    const model=lineup(view,g,club,i,side===club&&Math.abs(slot-i)<(anthem?1.55:.5)),root=model.root
    root.visible=true;root.scale.setScalar(1)
    root.position.copy(onLine(club,i))
    const salute=anthem?smooth((t-i*.024-club*.12)/2)*(1-smooth((t-anthemLength+1.52)/1.36)):0
    const greet=part==='lineup'&&side===club&&slot===i
    const faceFlag=Math.atan2(flag.x-root.position.x,flag.z-root.position.z)
    root.rotation.y=faceFlag+(club?1:-1)*(.55*(1-salute)+.17*greet)
    model.pose(elapsed+i*.15,{salute,waveHello:greet?smooth(hello/.31)*(1-smooth((hello-1.2)/.56)):0,emotion:greet?.63:0})
  }
  if(part==='meeting'||anthem){
    plateMeeting(view,g,c,flag)
    if(!anthem||t>=24&&t<30)return
  }
  const focus=onLine(side,slot),sign=side?1:-1
  if(part==='team'){
    const center=onLine(side,6.5-.62*t)
    return view.shot(center.clone().add(v(-sign*5,1.95,-6)),center.add(v(0,1.18,0)),Math.max(43,62/aspect))
  }
  if(!anthem){
    view.shot(focus.clone().add(v(-sign*(1.94-.15*t),1.57,-2.27)),focus.add(v(0,1.3,0)),Math.max(30,38/aspect))
  }else if(t>=4&&t<12||t>=32&&t<39){
    view.shot(...flagShot(view.park.userData.tour.cf,t,aspect))
  }else if(t<4||t>=24&&t<32||t>=48){
    const high=t>=24&&t<32
    view.shot(high?v(8,23,-45):v(Math.sin(t*.3)*3,6.2,10),v(0,high?0:4,-12),Math.max(high?57:72,71/aspect))
  }else{
    view.shot(focus.clone().add(v(-sign*2.31,1.62,-4.42)),focus.add(v(0,1.33,0)),Math.max(26,34/aspect))
  }
}
