import {bases} from './ground.js'
import {smooth} from './fielding.js'
import {runThroughFirst} from './finish.js'

export const length=27.432
export function runnerPosition(pos){
  if(pos<=0||pos>=4)return [0,0]
  const n=Math.floor(pos),a=bases[n],b=bases[n+1],u=pos-n
  return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
}

// Keep the entry bend when a runner releases advance just before a bag.
// The tangent through the bag is parallel to the new direction of travel.
export function bendAt(r,pos=r.pos){
  const bag=Math.round(pos)
  if(bag<1||bag>3||r.start>=bag||r.slide||r.retouch||r.velocity<=0)return 0
  return Math.abs(pos-bag)<(bag===1?.19:.16)&&(r.goal>bag||r.bend===bag)?bag:0
}
export function lanePoint(r,pos=r.pos){
  const point=runnerPosition(pos),bag=bendAt(r,pos)
  if(!bag)return point
  const width=bag===1?.19:.16
  const u=Math.abs(pos-bag)/width
  const side=width*length*Math.SQRT1_2*u*(1-u)**2*(r.bend===bag?r.bendWeight??1:1)
  if(bag===2)point[1]-=side
  else point[0]+=side*(2-bag)
  return point
}

// Keep the defender's hips out of the slide lane. Positions in the
// simulation stay at the bag so the ruling and the base clock never move.
export function slideLane(r,clock,pickoff=false){
  const s=r.slide
  // On a pickoff slide.base describes the forward segment of the path.
  // The runner dives back to the near end of that segment.
  const base=s?s.base-(pickoff?1:0):Math.round(r.pos)
  if(!(base>=1&&base<=4)||!s&&(r.out||r.scored||r.throughFirst||r.firstStride||bendAt(r)))return
  // A routine race through first already has a planted-foot stretch.
  if(!s&&base===1&&r.pos<1&&!r.start&&!pickoff)return
  if(!s&&r.goal>base&&r.pos<base)return
  const bag=bases[base]
  const from=bases[pickoff?base+1:base-1]
  if(!from)return
  const distance=Math.abs(r.pos-base)*length
  const approach=1-smooth((distance-.8)/2.65)
  const timing=slideTiming(s,clock)
  const enter=s?smooth((clock-s.start)/Math.max(.055,Math.min(.24,s.duration*.57))):0
  const leaving=r.scored||r.out
  // A force can begin a slide and retire the runner on the same tick.
  // Preserve the space already made on approach throughout the skid.
  const weight=Math.max(approach,enter)*(leaving?1-smooth((clock-timing.ready-.22)/.39):1)
  if(!weight)return
  const sign=pickoff?-1:1
  const nx=sign*(bag[1]-from[1])/length,nz=sign*(from[0]-bag[0])/length
  const force=!pickoff&&(s?.force??r.forced)
  const plant=!force?0:s?1-smooth((clock-(s.contact??s.start+s.duration)-.04)/.27):1
  return {bag,nx,nz,weight,base,plant}
}

export function clearSlide(lanes,loc,scale,receiver){
  for(const {bag,nx,nz,weight,plant} of lanes){
    const dx=loc[0]-bag[0],dz=loc[1]-bag[1],distance=Math.hypot(dx,dz)
    if(distance>=2.2)continue
    const blend=weight*(1-smooth((distance-.86)/1.34))
    const side=dx*nx+dz*nz
    // Reserve the inner edge for the receiver. A second defender backing
    // up stays a full step deeper, leaving a clear path through the bag.
    const toe=receiver?plant*(1-smooth((distance-.24)/.42)):0
    const reach=receiver ? .73-.24*toe : 1.32
    const shift=Math.max(0,scale*reach-side)*blend
    return {x:nx*shift,z:nz*shift,bag,plant:toe*blend}
  }
}

export function livePoint(r,clock){
  return runThroughFirst(r,clock)?.position??lanePoint(r)
}

// Both the tag and the camera use the same path as the animated runner.
// After home, keep the player in shot through the deceleration instead of
// removing the model on the scoring tick. Running out does not award runs.
export function plateExit(r,clock){
  if(!r?.scored||r.scoredAt==null)return null
  const t=Math.max(0,clock-r.scoredAt)
  if(t>=2.65)return null
  const slide=!!r.slide,wait=slide?Math.max(0,slideTiming(r.slide,clock).ready-r.scoredAt):0
  const u=Math.max(0,t-wait),v=Math.min(1,u/1.32)
  const top=slide?0:(r.crossSpeed??r.rate*length)
  const pace=top*(1-v)**2+2.1*(1-(1-v)**2)
  const dist=2.1*u+(top-2.1)*.44*(1-(1-v)**3)
  const curve=smooth((u-.32)/1.38)
  return {position:[dist*.7071*(1-.52*curve),dist*(.7071+.205*curve)],pace:u?pace:top,
    heading:Math.PI/4-.66*curve,meters:(r.meters||0)+dist,brake:v}
}

// The bag touch is a distinct instant from the dive and the push back up.
// The trade-off for committing to a slide is having to recover before running.
export function slideTiming(slide,clock){
  if(!slide)return null
  const u=Math.max(0,clock-slide.start)
  const contact=slide.contact??slide.start+slide.duration
  const delay=slide.style==='head'?.16:.085
  const up=slide.style==='head'?.6:slide.style==='hook'?.48:.43
  const rise=smooth((clock-contact-delay)/up)
  return {amount:smooth(u/Math.max(.09,slide.duration*.69))*(1-rise),
    push:4*rise*(1-rise),ready:contact+delay+up}
}

// Finish the existing stride after an out. The scoring position stays at
// the ruling, even as the broadcast follows the player through the slide.
export function outMomentum(r,clock){
  if(!r?.out||r.outAt==null||r.throughFirst||!r.start||r.retouch)return null
  const age=Math.max(0,clock-r.outAt),speed=Math.abs(r.velocity||0)*length
  if(speed<.25)return null
  const dir=Math.sign(r.velocity)
  const bag=dir>0?Math.ceil(r.pos):Math.floor(r.pos)
  const remaining=Math.abs(bag-r.pos)*length
  const slide=r.slide
  const duration=slide?Math.max(.01,remaining/speed*1.08):Math.min(.66,2*remaining/speed)
  if(duration<=0)return null
  const u=Math.min(1,age/duration)
  const distance=slide?remaining*u*(1.08-.08*u):speed*duration*u*(1-u*.5)
  return {pos:r.pos+dir*distance/length,pace:slide?speed*(1-u**5):speed*(1-u),
    meters:(r.meters||0)+distance,brake:u,visible:age<duration+(slide?.97:.39)}
}

// A routine ground ball should freeze an unforced lead runner until it
// clears the infield. A send or a safety squeeze takes precedence.
export function readGrounder(g,p,r){
  if(!r.start||r.forced||r.sent||r.commanded||r.retouch||p.caught||p.foul||!p.ground||
     r.pos>=r.start+.53||r.goal!==r.start+1||r.start===3&&p.squeeze||p.dropped)return
  const glove=p.holder>=0?p.holder:p.selected
  if(p.throw||glove>=6||Math.hypot(...p.pos)>41)return
  const near=g.fielders[glove]
  if(p.holder<0&&Math.hypot(near[0]-p.pos[0],near[1]-p.pos[1])>6)return
  // A ball behind a runner on second gives them a head start to third.
  if(r.start===2&&p.angle>.15)return
  const bag=bases[r.start+1]
  const arm=g.defender(glove).arm
  const ballTime=(p.holder>=0?0:.26)+.47+Math.hypot(near[0]-bag[0],near[1]-bag[1])/(26+arm*.112)
  const race=(r.goal-r.pos)/r.rate
  if(ballTime+.13<race){
    r.goal=r.start
    r.readHold=true
    r.slide=null
    g.revision++
  }
}

export function releaseRead(p,r){
  if(!r.readHold)return
  if(p.caught||r.commanded||r.out||r.scored){r.readHold=false;return}
  // A ball that leaks through the infield releases the runner. Do not
  // automatically send a runner home just because there was a throw to first.
  if(!p.throw&&p.holder<0&&p.ground&&(p.selected>=6||Math.hypot(...p.pos)>41)){
    r.goal=r.start+1;r.readHold=false
  }
}

export function runEstimate(r,base,wet=0){
  const dir=Math.sign(base-r.pos)
  const pace=r.rate
  const v=Math.min(pace,Math.max(0,(r.velocity||0)*dir))
  const distance=Math.abs(base-r.pos)
  const accel=(.88+.0045*(r.player?.speed??70))*(1-.12*wet)
  const ramp=(pace-v)/accel
  const accelerating=(v+pace)*ramp*.5
  const change=(r.velocity||0)*dir<0?.19:0
  return change+(distance<accelerating?(Math.sqrt(v*v+2*distance*accel)-v)/accel:ramp+(distance-accelerating)/pace)
}
