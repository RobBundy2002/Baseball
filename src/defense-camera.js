import {smooth} from './fielding.js'

// The route planner recomputes a reachable intercept as the fielder moves.
// A fly's first landing point is independent of that route and of who fields it.
export function fieldGuide(p,age){
  if(!p.dest||!(p.air>1.16)||p.dropped)return {point:p.target,opacity:.88}
  const elapsed=age-(p.impact?.time??p.air)
  const mark=p.flySpot??p.dest
  if(!p.ground||elapsed<=0)return {point:mark,opacity:.88}
  // Fade where it landed. Hand off the arrow and camera to the chase after
  // the bounce, without dragging the landing ring across the outfield.
  const weight=smooth((elapsed-.14)/.24)
  const point=weight===0?mark:weight===1?p.target:
    mark.map((v,i)=>v+(p.target[i]-v)*weight)
  return {point,opacity:.88*(1-smooth(elapsed/.14))}
}

// Stay with a close play after the throw disappears, including the
// interval before a tag or a safe runner standing back up.
export function receivingBase(p,clock){
  const th=p.throw
  if(th)return !th.relay&&th.duration-th.elapsed<.44?th.base:null
  if(p.dash)return p.dash.to
  const pickup=p.pickup
  if(pickup?.base&&clock-pickup.at<1.2)return pickup.base
  return p.ruling?.base??null
}


// One high home-side tracking shot for ground balls. The lens moves toward
// first with the throw, then stays on the bag until the runner clears it.
export function firstBaseFrame(p,ball,clock,bag,aspect){
  const th=p.throw
  const first=th?.base===1&&!th.relay
  const received=!th&&(p.pickup?.base===1||p.ruling?.base===1)
  const time=first?Math.max(0,th.elapsed-(th.setup||0)*.52):0
  const travel=first?Math.max(.22,th.duration-(th.setup||0)*.52):1
  const pull=received?1:first?smooth(time/travel):0
  const x=ball[0]+(bag[0]-ball[0])*pull,z=ball[2]+(bag[1]-ball[2])*pull
  const y=Math.max(.9,Math.min(4,ball[1]))
  const u=smooth(clock/.87)
  return {eye:[4+x*.34+pull*7,6.4+u*9.1-7.3*pull,12+z*.43-9*pull],
    aim:[x*.96,y+(1-y)*pull,z],fov:Math.min(76,Math.max(39,46/aspect))}
}
// The lens follows two events, never the changing distance to the ball.
export function defenseFrame(g,ball,aspect){
  const p=g.play
  if((!g.active&&g.phase!=='result')||g.hitting||g.replay||g.cage||!p||p.dash||p.homer||p.foul)return null
  const [bx,,bz]=ball
  const [fx,fz]=g.fielders[p.holder>=0?p.holder:p.selected]??[bx,bz]
  const flight=p.throw
  // Start at the controlled player, including when a deep ball is still
  // near home. Limit the lead so the selection ring stays on screen.
  const [dx,dz]=flight?.destination??fieldGuide(p,g.age??0).point??[bx,bz]
  const loose=!flight&&!(p.holder>=0)
  const x=flight?bx:fx,z=flight?bz:fz
  // Ease the lead in only after release. An immediate nine-metre lead
  // used to pull the camera toward the infield during the windup.
  const close=loose&&p.flySpot&&!p.ground?smooth(1-Math.hypot(dx-fx,dz-fz)/6):0
  const followBall=.22*(1-close)
  const tx=loose?dx+(bx-dx)*followBall:flight?dx:x
  const tz=loose?dz+(bz-dz)*followBall:flight?dz:z
  const launch=flight?smooth(((flight.elapsed??0)-(flight.setup??0))/.42):0
  const lead=Math.min(flight?.22:.47,7/Math.max(.001,Math.hypot(tx-x,tz-z)))*(flight?launch:1)
  // Ease from tracking the fielder to tracking the airborne throw.
  // Hold the receiving bag through the catch, including quick relays.
  const pull=flight&&!flight.carry&&flight.duration>0?launch*smooth(1-(flight.duration-flight.elapsed)/.31):0
  const weight=lead+(1-lead)*pull
  const ax=x+(tx-x)*weight,az=z+(tz-z)*weight
  const now=g.active?g.age??0:(p.elapsed??0)+(g.age??0)
  const approach=smooth((Math.min(now,p.receivedAt??now)-.22)/1.34)
  const reset=p.receivedAt==null?0:smooth((now-p.receivedAt-.08)/1.2)
  const distance=34-10*approach+5*reset
  return {eye:[ax,1+distance,az+distance*1.07],aim:[ax,1,az],fov:Math.min(92,Math.max(49,59/aspect))}
}
