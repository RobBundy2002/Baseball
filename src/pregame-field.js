import {Vector3} from 'three'
import {player} from './player.js'
import {flagShot} from './colors.js'
import {smooth} from './fielding.js'
import {moundHeight} from './pitching.js'
import {anthemLength} from './pregame-plan.js'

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
    const f=view.fielders[i],a=onLine(1,i===0?9:i-1)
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
export function pregameField(view,g,c){
  const {part,age:t,elapsed}=c,aspect=view.camera.aspect
  if(part==='field')return entrance(view,g,t)
  const flag=view.park.userData.colors.position
  const anthem=part==='anthem',side=anthem?(Math.floor(t/6)%2):c.side
  const slot=anthem?2+1.6*(t%6):c.i
  for(let club=0;club<2;club++)for(let i=0;i<g.players[club].length;i++){
    const model=lineup(view,g,club,i,side===club&&Math.abs(slot-i)<(anthem?1.55:.5)),root=model.root
    root.visible=true;root.scale.setScalar(1)
    root.position.copy(onLine(club,i))
    const salute=anthem?smooth((t-i*.024-club*.12)/2)*(1-smooth((t-anthemLength+1.52)/1.36)):0
    const greet=!anthem&&side===club&&slot===i
    const faceFlag=Math.atan2(flag.x-root.position.x,flag.z-root.position.z)
    root.rotation.y=faceFlag+(club?1:-1)*(.55*(1-salute)+.17*greet)
    model.pose(elapsed+i*.15,{salute,waveHello:greet?smooth(t/.31)*(1-smooth((t-1.2)/.56)):0,emotion:greet?.63:0})
  }
  const focus=onLine(side,slot),sign=side?1:-1
  if(!anthem){
    view.shot(focus.clone().add(v(-sign*(1.94-.15*t),1.57,-2.27)),focus.add(v(0,1.3,0)),Math.max(30,38/aspect))
  }else if(t>=4&&t<12||t>=32&&t<39||t>54&&t<60){
    view.shot(...flagShot(view.park.userData.tour.cf,t,aspect))
  }else if(t<4||t>=24&&t<32||t>=48){
    const high=t>=24&&t<32
    view.shot(high?v(8,23,-45):v(Math.sin(t*.3)*3,6.2,10),v(0,high?0:4,-12),Math.max(high?57:72,71/aspect))
  }else{
    view.shot(focus.clone().add(v(-sign*2.31,1.62,-4.42)),focus.add(v(0,1.33,0)),Math.max(26,34/aspect))
  }
}
