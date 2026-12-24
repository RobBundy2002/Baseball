import {boardLayout,signLocations} from './video-wall.js'
import {blueprint} from './park-venue.js'
import {cityView} from './city.js'
import {bases,backstopRadius} from './ground.js'
import {clamp} from './game.js'
export function foulLimit(angle,pole){
  const gap=Math.abs(angle)-Math.PI/4
  return gap>=Math.PI/2?backstopRadius:Math.min(pole,backstopRadius/Math.sin(gap))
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
    if(d>=2.5)continue
    if(d<.83&&!p.collision){
      p.collision={at:g.age,pair:[p.selected,i]}
      p.looseUntil=g.age+.23;g.revision++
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
  const {a,w,h,d,y}=boardLayout(team)
  const {side}=blueprint(team)
  const light=cityView(team,cf,side).companion?67:51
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
  face((d-.9)*Math.sin(a),-(d-.9)*Math.cos(a),-a,w+1.6,y-h/2-.8,y+h/2+.8,'Scoreboard')
  face(0,-cf-2.95,0,team.id==='VA'?46.8:22,0,9.2,'Batter’s eye')
  for(const x of [-light,light])face(x,-122,Math.atan2(-x,110),11,30.55+team.seed%6,35.45+team.seed%6,'Light tower')
  if(team.id==='VA')face(-43,-155,0,32,5,35,'Rotunda')
  const signs=signLocations(team,side)
  for(const [x,y,z,rot] of signs.slice(0,team.index%3===0&&team.id!=='VA'?2:1))
    face(x,z,rot,21.52,y-2.79,y+2.79,'Roof sign')
  return hits.sort((a,b)=>a.time-b.time)[0]??null
}
