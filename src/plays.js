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
  const cf=g.opts.home.dims[1]*.3048
  const targets=[[0,cf+2.6,23,0,27.6,'Scoreboard'],[-51,122,5,31,41,'Light tower'],[51,122,5,31,41,'Light tower']]
  if(g.opts.home.id==='VA')targets.push([-43,155,16,5,35,'Rotunda'])
  for(const [x,z,w,low,high,name] of targets){
    const d=z/Math.cos(p.angle),time=at(d),y=p.elev(time)
    if(d>=p.wall&&d<p.flight(p.air)&&Math.abs(x-d*Math.sin(p.angle))<w&&y>=low&&y<=high)
      return {name,time,point:[d*Math.sin(p.angle),y,-z]}
  }
  return null
}
