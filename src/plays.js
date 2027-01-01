import {boardLayout,signLocations,rearRail,towerX} from './video-wall.js'
import {rotundaCenter,campusScale} from './rotunda.js'
import {bases,foulTerritory} from './ground.js'
import {clamp} from './game.js'
import {runEstimate} from './basepaths.js'
export function foulLimit(angle,pole,team){
  const backstopRadius=foulTerritory(team)
  const gap=Math.abs(angle)-Math.PI/4
  if(gap>=Math.PI/2)return backstopRadius
  // The pole blends into the side wall along a quarter circle.
  const center=pole-backstopRadius
  if(Math.tan(gap)*center>=backstopRadius)return backstopRadius/Math.sin(gap)
  const across=center*Math.sin(gap)
  return center*Math.cos(gap)+Math.sqrt(Math.max(0,backstopRadius**2-across**2))
}
export const leap=(t,jump)=>jump?Math.sin(Math.PI*clamp((t-jump.at)/.76)):0
export function slideRadius(r){
  return r.slide?.style==='hook'?.82:r.slide?.style==='head'?1.03:1.29
}
export function updateConfidence(g,msg){
  const points=g.play?.homer?-17:g.play?.hit?-8:msg==='Walk'||msg==='Hit by pitch'?-7:
    msg==='Strikeout'?8:g.play?.outs?5:msg==='Called strike'||msg==='Swinging strike'?2:0
  g.confidence=clamp(g.confidence+points,10,99)
}
export function coachSignal(g,r){
  if(!r||r.out||r.scored)return ''
  if(r.retouch||!g.play.ground&&!g.play.caught&&r.start&&g.outs<2)return 'Tag up'
  if(r.readHold||r.goal<r.pos)return 'Hold'
  const next=Math.min(4,Math.floor(r.pos)+1)
  return r.forced||canBeatThrow(g,r,next)?'Go':'Hold'
}

function canBeatThrow(g,r,bag){
  const p=g.play,th=p.throw
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  let arrival
  if(th){
    const remaining=Math.max(0,th.duration-th.elapsed)+(th.relayTime||0)
    arrival=remaining+(th.base===bag?0:.46+gap(bases[th.base],bases[bag])/35)
  }else if(p.holder>=0&&g.throwTime){
    arrival=Math.max(0,p.gather-p.holdTime)+g.throwTime(bag)
  }else{
    const glove=g.fielders[p.selected]
    const spot=p.target??[g.ball[0],g.ball[2]]
    const retrieve=gap(glove,spot)/(g.reachSpeed?.(p.selected)||8)
    const arm=g.defender?.(p.selected)?.arm??80
    arrival=retrieve+.48+gap(spot,bases[bag])/(26+arm*.112)
  }
  return runEstimate(r,bag,g.wet)+.2<arrival
}

// Give the runner a decision before the turn, and name the bag to avoid
// confusing a stop at the next base with a retreat to the previous one.
export function runnerAdvice(g,r){
  if(!r||r.out||r.scored||g.opts.watching)return ''
  const p=g.play
  if(r.retouch||!p.ground&&!p.caught&&r.start&&g.outs<2)return 'Tag up'
  if(g.opts.level!==0||p.foul||!p.ground&&!p.caught||r.slide)return ''
  const names=['','1B','2B','3B','Home']
  if(r.readHold)return 'Hold '+names[r.start]
  const bag=Math.ceil(r.pos)
  if(!bag||bag>=4||bag-r.pos>.41||r.goal<bag)return ''
  const blocked=p.runners.some(other=>other!==r&&!other.out&&!other.scored&&other.pos>r.pos&&other.goal<=bag+1&&bag<3)
  return !blocked&&canBeatThrow(g,r,bag+1)?'Go '+names[bag+1]:'Hold '+names[bag]
}
export function avoidCollision(g,dt,starts=g.fielders.slice()){
  const p=g.play
  const recent=p.collision&&g.age-p.collision.at<.6
  for(let i=2;i<9;i++){
    if(i===p.selected)continue
    const a=g.fielders[p.selected],b=g.fielders[i]
    const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)
    // Keep all separation within the defender's remaining movement budget.
    // The ball owner keeps the line. Only the supporting player peels off.
    const steer=(x,z)=>{
      const [sx,sz]=starts[i]
      const scale=Math.min(1,g.reachSpeed(i)*dt/Math.max(.0001,Math.hypot(x-sx,z-sz)))
      g.fielders[i]=[sx+(x-sx)*scale,sz+(z-sz)*scale]
    }
    if(recent&&p.collision.pair?.includes(i)){
      const push=dt*4.5*(1-(g.age-p.collision.at)/.6)
      steer(b[0]+(d>.001?dx/d:1)*push,b[1]+(d>.001?dz/d:0)*push)
      continue
    }
    if(d>=(i>=6?6:4.8))continue
    // Give the primary glove the lane, even before bodies overlap.
    if(d>=2.5){
      const target=p.target
      if(!target)continue
      const u=target[0]-a[0],v=target[1]-a[1],span=Math.hypot(u,v)
      if(span<.2||dx*u+dz*v<=0)continue
      const side=(u*dz-v*dx)/span
      const along=(dx*u+dz*v)/span
      if(along>span+1.3)continue
      const urgency=Math.min(1,3.3/Math.max(.1,along))
      const closing=(starts[i][0]-starts[p.selected][0]-dx)*dx+(starts[i][1]-starts[p.selected][1]-dz)*dz
      const cushion=i>=6&&p.selected>=6&&closing>0?2.2:1.52
      const step=Math.sign(side||(i>p.selected?1:-1))*Math.max(0,cushion-Math.abs(side))*dt*2.6*urgency/span
      steer(b[0]-v*step,b[1]+u*step)
      continue
    }
    if(d<.83&&(!p.collision||g.age-p.collision.at>.92)){
      p.collision={at:g.age,pair:[p.selected,i]}
      const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0
      steer(b[0]+nx*dt*4.5,b[1]+nz*dt*4.5)
      p.looseUntil=g.age+.31;g.revision++
      return
    }
    const lateral=(2.5-d)*dt*3/Math.max(.01,d)
    steer(b[0]+dx*lateral,b[1]+dz*lateral)
  }
}
export function coachAt(g,base){
  const r=g?.play?.runners?.find(r=>!r.out&&!r.scored&&Math.abs(r.pos-base)<.85)
  return r&&g.ball&&g.play.selected!=null?coachSignal(g,r):''
}
export function landmark(g){
  const p=g.play
  const at=distance=>{
    let lo=0,hi=p.air
    for(let i=0;i<22;i++){
      const mid=(lo+hi)/2
      if(p.flight(mid)<distance)lo=mid
      else hi=mid
    }
    return hi
  }
  const team=g.opts.home,cf=team.dims[1]*.3048
  const {yaw,w,h,point,y}=boardLayout(team)
  const light=towerX(team)
  const hits=[]
  function face(x,z,rot,width,low,high,name){
    const u=Math.sin(rot),v=Math.cos(rot)
    const range=(x*u+z*v)/(-Math.cos(p.angle+rot))
    if(range<p.wall||range>=p.flight(p.air))return
    const time=at(range),height=p.elev(time)
    const X=range*Math.sin(p.angle),Z=-range*Math.cos(p.angle)
    if(Math.abs((X-x)*v-(Z-z)*u)<=width/2&&height>=low&&height<=high)
      hits.push({name,time,point:[X,height,Z],normal:[u,v]})
  }
  const [boardX,,boardZ]=point(0,y,.9)
  face(boardX,boardZ,-yaw,w+1.6,y-h/2-.8,y+h/2+.8,'Scoreboard')
  face(0,-cf-1.1,0,16,0,rearRail(team,12)[1],'Batter’s eye')
  for(const x of [-light,light])face(x,-122,Math.atan2(-x,110),11,30.55+team.seed%6,35.45+team.seed%6,'Light tower')
  if(team.id==='VA')face(rotundaCenter[0]+4*campusScale,rotundaCenter[2]+11*campusScale,0,32*campusScale,7*campusScale,37*campusScale,'Rotunda')
  for(const {point,y,a,w,h} of signLocations(team)){
    const [x,,z]=point(0,y,.393)
    face(x,z,-a,w,y-h/2,y+h/2,'Roof sign')
  }
  return hits.sort((a,b)=>a.time-b.time)[0]??null
}
