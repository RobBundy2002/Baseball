import {Vector3} from 'three'
import {catcherRelease,player} from './player.js'
import {moundHeight,releaseFor} from './pitching.js'
import {throwRelease,smooth} from './fielding.js'
import {bases} from './ground.js'
import {defensiveSlot} from './lineup.js'

const v=(...p)=>new Vector3(...p)
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const clamp=x=>Math.max(0,Math.min(1,x))
const arc=(a,b,f,h)=>{
  const pos=a.clone().lerp(b,f)
  pos.y+=4*h*f*(1-f)
  return pos
}

// Use the actual defensive assignment and full uniform art for every
// starter on camera, without upgrading the distant gameplay mesh.
export function starter(view,g,i){
  if(i<2)return view.fielders[i]
  const key='finish|homeGlove'+i
  if(!view.models.has(key)){
    const actor=player(g.defense,true,'glove',g.defender(i),true)
    view.models.set(key,actor);view.crew.add(actor.root)
  }
  return view.models.get(key)
}

// All three drills use the chapter clock. Seeking around the introductions
// never advances the box score, consumes pitches or changes fielding slots.
export function homeDrills(view,g,c){
  const t=c.age,final=c.part==='throwdown',actors=view.fielders.map((_,i)=>starter(view,g,i))
  const featured=actors.findIndex((_,i)=>defensiveSlot(g.defense,i)===c.i)
  const loc=g.fielders.map(([x,z],i)=>v(x,i?.012:moundHeight,z))
  const pose=actors.map((_,i)=>({live:i>=2,emotion:i===featured?.5:.12}))
  const bag=v(.18,.012,bases[2][1]-.23)
  if(final){
    const run=smooth(t/2.38),d=loc[5].distanceTo(bag)
    loc[5].lerp(bag,run)
    pose[5].sprint={meters:d*run,top:7.6,pace:d*6*clamp(t/2.38)*(1-clamp(t/2.38))/2.38}
    loc[0].x+=1.94*smooth((t-1.6)/.86)
    loc[0].y-=.15*smooth((t-1.6)/.86)
  }
  const yaw=loc.map(p=>face(p,v(0,0,0)))
  yaw[0]=0;yaw[1]=Math.PI
  const flights=[],held=[]
  function toss(lane,a,b,f,h,ground=false){
    if(f<0||f>1)return
    const p=arc(a,b,f,h)
    if(ground){
      p.y=f<.34?a.y*(1-f/.34)+.043*f/.34:
        .043+.35*Math.abs(Math.sin((f-.34)*Math.PI/.33))*Math.exp(-2*(f-.34))+.13*smooth((f-.9)/.1)
    }
    flights.push({lane,p,yaw:face(a,b),f,ground})
  }
  const battery=final?5:0
  pose[0].wind=Math.max(0,t-.1)
  const catchAt=final?3.64:3.28
  Object.assign(pose[1],{receive:v(.055,1.04,.49),reach:smooth((t-1.14)/.46)*(1-smooth((t-1.72)/.31)),
    catchAge:t-1.62,throwDown:final,returnThrow:clamp((t-1.75)/.94)})
  toss(0,v(...releaseFor(g.pitcher.armSlot)).multiply(v(actors[0].body.scale.x,1,1)).add(loc[0]),loc[1].clone().add(v(0,1.04,-.49)),(t-1.1)/.52,.14)
  const pop=1.75+.94*.55
  if(t>1.62&&t<pop)held.push([0,1])
  if(t>catchAt&&t<catchAt+.44)held.push([0,battery])
  const to=loc[battery].clone().add(v(0,final?.74:1.37,.51))
  toss(0,loc[1].clone().add(v(-catcherRelease[0]*actors[1].body.scale.x,catcherRelease[1],-catcherRelease[2])),to,
    (t-pop)/(catchAt-pop),final?.81:1.08)
  if(final){
    yaw[5]=2.1*(1-smooth((t-1.77)/.66))
    yaw[0]=Math.PI*.5*smooth((t-1.6)/.35)*(1-smooth((t-2.27)/.38))
    Object.assign(pose[5],{receive:v(0,.74,.51),reach:smooth((t-3.14)/.5)*(1-smooth((t-3.68)/.55)),
      catchAge:t-catchAt,tag:smooth((t-3.68)/.36)*(1-smooth((t-4.19)/.58))})
    if(t>1.6)pose[0]={live:true,sprint:{meters:1.94*smooth((t-1.6)/.86),pace:t<2.46?2.3:0,top:6}}
  }else{
    if(t>2.6)pose[0].catchAge=t-catchAt
    // The featured infielder receives a short hop. In the outfield,
    // center trades high throws with the left and right fielders.
    const target=[3,4,5].includes(featured)?featured:[3,5,4][(c.i??0)%3]
    const wing=featured===6||featured===8?featured:(c.i??0)%2?8:6
    for(const [a,b,lane] of [[2,target,1],[7,wing,2]]){
      const low=lane===1
      const distance=loc[a].distanceTo(loc[b])
      const first=low?.48:.53,last=2.61
      const back=last+Math.max(.72,Math.min(1.46,distance/32))
      if(t<first||t>back)held.push([lane,a])
      else if(t>1.91&&t<last)held.push([lane,b])
      for(const [i,j,start,end,ground] of [[a,b,first,1.91,low],[b,a,last,back,false]]){
        yaw[i]=face(loc[i],loc[j])
        const age=t-(i===a?back:1.91)
        const reach=smooth((age+.48)/.41)*(1-smooth(age/.33))
        pose[i]={live:true,throwing:Math.max(0,(t-start+.4)/.4),distance:ground?18:distance,
          receive:v(.05,i===b&&low?.17:1.34,.53),reach,catchAge:age>=-.5?age:-1,
          transfer:i===a&&t<first?1:age<0?0:smooth(age/.32)}
        // Finish the first throw before returning to the receiving stance.
        if(pose[i].throwing>2.57)pose[i].throwing=0
        const hand=v(...throwRelease)
        hand.x*=actors[i].body.scale.x
        hand.applyAxisAngle(v(0,1,0),yaw[i]).add(loc[i])
        const glove=loc[j].clone().add(loc[i].clone().sub(loc[j]).normalize().multiplyScalar(.53))
        glove.y+=ground?.17:1.34
        toss(lane,hand,glove,(t-start)/(end-start),1.02*(end-start)**2,ground)
      }
    }
  }
  actors.forEach((a,i)=>{
    a.root.visible=true;a.root.scale.setScalar(1)
    a.root.position.copy(loc[i]);a.root.rotation.y=yaw[i]
    a.pose(c.elapsed,pose[i])
  })
  for(const [lane,i] of held)flights.push({lane,p:actors[i].ballPosition(),yaw:yaw[i],f:0})
  for(const {lane,p,yaw,f,ground} of flights){
    const key='finish|practiceBall'+lane
    if(!view.models.has(key)){
      const root=view.baseball.clone()
      root.geometry=root.geometry.clone()
      root.material=root.material.clone()
      root.material.map=root.material.map.clone()
      view.models.set(key,{root});view.crew.add(root)
    }
    const ball=view.models.get(key).root
    ball.visible=true;ball.position.copy(p)
    ball.rotation.set(0,yaw,.16,'YZX')
    ball.rotateX(f*(ground?56:lane? -66:-31))
    ball.scale.setScalar(f?Math.max(.039,Math.min(.067,view.camera.position.distanceTo(p)*.0024)):.038)
  }
  const aspect=view.camera.aspect
  if(final){
    if(t<2.31)view.shot(v(3.53-t*.44,1.79,-3.67),v(0,1.16,.19),Math.max(36,51/aspect))
    else{
      const f=clamp((t-2.31)/1.33)
      view.shot(v(-12+f*8,5.22-2.98*f,-9-25.84*f),v(0,1.32,-1-38*f),Math.max(39,52/aspect))
    }
    return true
  }
  if(featured<0)return false
  const look=loc[featured].clone()
  const angle=yaw[featured]+(featured===1?-.67:.65)-.058*t
  const distance=5.92-.38*t
  const eye=look.clone().add(v(Math.sin(angle)*distance,1.58+.26*Math.cos(t),Math.cos(angle)*distance))
  look.y+=1.05-(featured>=3&&featured<=5?.25*Math.exp(-((t-1.9)**2)/.19):0)
  view.shot(eye,look,Math.max(32,45/aspect))
  return true
}
