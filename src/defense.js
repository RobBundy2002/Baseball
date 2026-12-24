import {leap} from './plays.js'
import {throwPath} from './fielding.js'

// A planted back foot buys a little reach. The glove must clear the cap
// and actually intercept a ball which would otherwise leave the park.
export function wallReach(t,jump){
  return leap(t,jump)*(jump?.plant?1.43:1.04)
}
export function overWall(height,cap,range,jump,t){
  const rise=wallReach(t,jump)
  return range<1.3&&rise>.28&&height>cap&&height<=2.57+rise
}
export function throwFault(g,th,random=Math.random){
  const p=g.play
  if(th.carry||th.relay||p.error!=null||p.dash||p.dropped||g.opts.practice)return
  const arm=g.defender(th.from)
  const dx=th.destination[0]-th.start[0],dz=th.destination[1]-th.start[1]
  const len=Math.hypot(dx,dz)
  if(len<19)return
  const risk=(.002+Math.max(0,83-arm.field)*.00033+(g.wet||0)*.012+
    (len>55?.009:0)+(p.dive?.index===th.from?.025:0))
  if(random()>=risk)return
  const transfer=random()<.42
  p.error=th.from
  g.score[1-g.half].errors++
  p.log.push((transfer?'Dropped transfer':'Wide throw')+' · '+arm.lastName)
  if(transfer){
    th.fumble=.52
    th.setup+=th.fumble;th.duration+=th.fumble
  }else{
    th.bag=th.destination
    const pull=(random()>.5?1:-1)*(1.55+random()*1.9)/len
    th.destination=[th.bag[0]+dz*pull,th.bag[1]-dx*pull]
    Object.assign(th,throwPath(th.start,th.destination,arm.throws==='L'?-1:1))
  }
}
export function bobble(t){
  return .04+1.23*Math.abs(1-2*Math.min(1,t))**1.55
}
