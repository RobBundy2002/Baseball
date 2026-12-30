import {smooth} from './fielding.js'

// The route planner recomputes a reachable intercept as the fielder moves.
// A fly's first landing point is independent of that route and of who fields it.
export function fieldGuide(p,age){
  if(!p.dest||!(p.air>1.16)||p.dropped)return {point:p.target,opacity:.88}
  const elapsed=age-(p.impact?.time??p.air)
  if(!p.ground||elapsed<=0)return {point:p.dest,opacity:.88}
  // Fade where it landed. Hand off the arrow and camera to the chase after
  // the bounce, without dragging the landing ring across the outfield.
  const weight=smooth((elapsed-.14)/.24)
  const point=weight===0?p.dest:weight===1?p.target:
    p.dest.map((v,i)=>v+(p.target[i]-v)*weight)
  return {point,opacity:.88*(1-smooth(elapsed/.14))}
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
  const tx=loose?dx*.78+bx*.22:flight?dx:x
  const tz=loose?dz*.78+bz*.22:flight?dz:z
  const lead=Math.min(flight?.32:.47,9/Math.max(.001,Math.hypot(tx-x,tz-z)))
  // Ease from tracking the fielder to tracking the airborne throw.
  // Hold the receiving bag through the catch, including quick relays.
  const pull=flight&&!flight.carry&&flight.duration>0?smooth(1-(flight.duration-flight.elapsed)/.19):0
  const weight=lead+(1-lead)*pull
  const ax=x+(tx-x)*weight,az=z+(tz-z)*weight
  const now=g.active?g.age??0:(p.elapsed??0)+(g.age??0)
  const approach=smooth((Math.min(now,p.receivedAt??now)-.22)/1.22)
  const reset=p.receivedAt==null?0:smooth((now-p.receivedAt-.15)/.92)
  const distance=34-12*approach+8*reset
  return {eye:[ax,1+distance,az+distance*1.07],aim:[ax,1,az],fov:Math.min(92,Math.max(49,59/aspect))}
}
