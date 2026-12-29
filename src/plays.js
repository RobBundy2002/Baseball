import {boardLayout,signLocations,rearRail,towerX} from './video-wall.js'
import {rotundaCenter,campusScale} from './rotunda.js'
import {bases,foulTerritory} from './ground.js'
import {clamp} from './game.js'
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
  const p=g.play,next=Math.min(4,Math.floor(r.pos)+1)
  const bag=bases[next]
  const eta=(next-r.pos)/r.rate
  const b=g.ball
  const delay=p.holder>=0?.18:p.throw?0:Math.hypot(g.fielders[p.selected][0]-b[0],g.fielders[p.selected][1]-b[2])/8+.36
  const arrival=delay+Math.hypot(b[0]-bag[0],b[2]-bag[1])/35
  return r.forced||eta+.15<arrival?'Go':'Hold'
}
export function avoidCollision(g,dt){
  const p=g.play
  if(p.collision&&g.age-p.collision.at<.6)return
  for(let i=2;i<9;i++){
    if(i===p.selected)continue
    const a=g.fielders[p.selected],b=g.fielders[i]
    const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)
    if(d>=(i>=6?4.6:4))continue
    // Give the primary glove the lane, even before bodies overlap.
    if(d>=2.5){
      const target=p.target
      if(!target)continue
      const u=target[0]-a[0],v=target[1]-a[1],span=Math.hypot(u,v)
      if(span<.2||dx*u+dz*v<=0)continue
      const side=(u*dz-v*dx)/span
      const step=Math.sign(side||1)*Math.max(0,1.34-Math.abs(side))*dt*2/span
      g.fielders[i]=[b[0]-v*step,b[1]+u*step]
      continue
    }
    if(d<.83&&(!p.collision||g.age-p.collision.at>.92)){
      p.collision={at:g.age,pair:[p.selected,i]}
      const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0
      const impulse=(1.42-d)*.5
      g.fielders[p.selected]=[a[0]-nx*impulse,a[1]-nz*impulse]
      g.fielders[i]=[b[0]+nx*impulse,b[1]+nz*impulse]
      p.looseUntil=g.age+.31;g.revision++
      return
    }
    const lateral=(2.5-d)*dt*3/Math.max(.01,d)
    g.fielders[i]=[b[0]+dx*lateral,b[1]+dz*lateral]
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
