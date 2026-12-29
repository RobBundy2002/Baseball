import {bases} from './ground.js'
function flightTarget(p,g){
  if(p.throw)return p.throw.destination??bases[p.throw.base]
  if(p.holder>=0&&p.queue)return bases[p.queue]
  return null
}
import {smooth} from './fielding.js'

// Stay on the home-plate side of the action so the movement controls
// don't change directions when a defender changes or a relay begins.
export function defenseFrame(g,ball,aspect){
  const p=g.play
  if(!g.active||g.hitting||g.replay||g.cage||!p||p.dash||p.homer)return null
  const [bx,by,bz]=ball
  const [fx,fz]=g.fielders[p.holder>=0?p.holder:p.selected]??[bx,bz]
  const target=flightTarget(p,g)
  const [dx,dz]=target||[fx,fz]
  const distance=Math.max(Math.hypot(fx-bx,fz-bz),Math.hypot(dx-bx,dz-bz))
  const flight=p.throw
  const transfer=flight?smooth(flight.elapsed/.34):0
  const tracking=flight?.46*transfer:.43
  const x=bx+(dx-bx)*tracking,z=bz+(dz-bz)*tracking
  const h=Math.max(0,by-2)
  const spread=Math.max(distance*.77/(Math.min(1.6,aspect)),distance*.57,h*1.29)
  const finish=flight?smooth((flight.elapsed-flight.duration+.5)/.5):0
  const tight=smooth((9-distance)/8)*(1-smooth(h/4))
  const range=16-2.25*tight+Math.min(target?165:54,spread*(target?1.35:1))+transfer*(9-6*finish)
  const held=p.holder>=0?smooth((p.holdTime-.1)/.41):0
  const approach=smooth((g.age-.17)/.66)
  const weight=approach*(1-held*.35)
  // Keep foul-line plays inside the seating bowl.
  const tx=x*(1-.15*Math.min(1,Math.abs(x)/25))
  const depth=Math.min(range*.74,Math.max(5,-z*.76+6))
  return {eye:[tx,Math.max(10,Math.hypot(range*.65,range*.74-depth))+h*.42,z+depth],
    aim:[x,1.18+h*.53,z],weight,fov:Math.min(80,Math.max(39,46/aspect))+6*transfer+(target?Math.min(11,distance*.33):0)}
}
