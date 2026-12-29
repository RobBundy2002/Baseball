import {pitchingPose,ballOffset} from './pitching.js'
import {Vector3} from 'three'
import {smooth,throwRelease} from './fielding.js'

const point=(...xyz)=>new Vector3(...xyz)
const ease=(v,a,b)=>smooth((v-a)/(b-a))
const arc=u=>Math.sin(Math.PI*u)
const beat=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))

// Positive shoe pitch rolls over the front pair of studs. Offset the ankle
// by the inverse of that rotation so the pressure point stays in the dirt.
// The stance angle can include a root turn during a fielding pivot.
export function plant(ankle,x,z,stance,yaw,roll,weight=1){
  const toe=.135,depth=.069
  const reach=toe*Math.cos(roll)-depth*Math.sin(roll)
  const rise=depth*Math.cos(roll)+toe*Math.sin(roll)
  ankle.lerp(point(x+toe*Math.sin(stance)-reach*Math.sin(yaw),
    rise,z+toe*Math.cos(stance)-reach*Math.cos(yaw)),weight)
}

// Every sequence is clock-driven, including the second set of signs after
// a shake-off. No random samples or idle timers to drift during a replay.
export function batterySigns(t,sequence){
  const shake=sequence%4===2
  const first=beat(t,.045,.23,.67,.85)
  const again=shake?beat(t,.94,1.08,1.29,1.42):0
  const reply=shake?1.32:.65
  return {
    show:first+again,
    count:1+(sequence+(again>0?1:0))%3,
    nod:.19*beat(t,reply,reply+.15,reply+.19,reply+.36),
    shake:shake?.27*Math.sin((t-.57)*14)*beat(t,.57,.69,.94,1.08):0,
    target:beat(t,reply,reply+.35,reply+.49,reply+.86)
  }
}

// Give each hitter a signature entrance. Between pitches, choose a lighter
// reset from the pitch count. Never restart the entrance while waiting.
export function batterRoutine(time,sequence,seed,walkedIn=false){
  const t=time-(walkedIn?1.85:0)
  const signature=(seed>>>8)%7
  const kind=walkedIn?signature:1+((seed>>>15)+sequence)%6
  const pulse=beat(t,0,.34,.5,.94)*(walkedIn?1:.46)
  const action=i=>kind===i?pulse:0
  return {
    tap:kind===0?beat(t,0,.46,.51,.99):0,
    tug:action(1),
    waggle:action(2)*Math.sin(13*t),
    point:action(3),
    dig:action(4),
    rock:action(5)
    // The seventh entrance is a quiet set, with no extra gesture.
  }
}

// Time and position at each landmark. Nonuniform cubic interpolation shares
// the tangent on either side of each key, especially the instant of release.
// Use the same arm circle as the pitcher, measured relative to the
// pelvis. Cut out the windup and stride on a short exchange.
const gather=point(.043,1.112,.371)
const release=point(...throwRelease)
function delivery(t,scale,side){
  const short=1-scale
  const phase=t<1 ? 1-(.48-.56*short)*(1-t) : 1+.34*(t-1)
  const pose=pitchingPose(phase,true)
  const arm=point(...pose.hand).add(point(...ballOffset)).sub(point(...pose.hip))
  const slot=side?.104:short*.075
  // Keep the ball behind the elbow at ear height. The pitcher travels
  // much farther down the mound, so compress that depth for a fielder.
  const high=ease(t,.28,.68)
  const load=point(arm.x*(.47+.32*scale)-.043,.962+arm.y*.90-slot+.095*high,
    .051+arm.z*(.26+.20*scale)+.28*short+.106*ease(t,.57,1))
  load.y+=short*.095*(1-high)
  const wrist=gather.clone().lerp(load,ease(t,0,.29))
  // The mound has a much longer stride. Round the corner at release
  // with one shared velocity, then coast across the opposite knee.
  const through=release.clone().addScaledVector(point(.92,-.64,1.82),t-1)
  wrist.lerp(through,ease(t,.758,1))
  if(t>1){
    const finish=point(.13+.066*scale,.99-.092*scale,.36)
    wrist.lerp(finish,ease(t,1,1.39))
    wrist.z-=.105*arc(ease(t,1,1.39))**2
    wrist.lerp(point(-.24,.8,.23),ease(t,1.39,1.74))
  }
  return {wrist,phase,pose}
}
// The catcher turns while rising. Let the hand trail a raised elbow, then
// roll over and finish across the left knee after the ball has departed.
export const catcherRelease=[-.30,1.47,.52]
const returnPath=[
  [.18,0,1.014,.375],[.266,-.24,.979,.12],[.336,-.408,1.201,-.098],
  [.417,-.475,1.512,-.04],[.491,-.49,1.618,.17],[.55,...catcherRelease],
  [.606,-.069,1.204,.63],[.692,.218,.862,.503],[.824,.267,.797,.237]]
export const returnHand=t=>handPath(returnPath,t)
function handPath(keys,t){
  let i=0
  while(i<keys.length-2&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],before=keys[i-1],after=keys[i+2]
  const span=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/span))
  const w=u*u*(3-2*u)
  function axis(j){
    const vin=before?(b[j]-before[j])/(b[0]-before[0]):0
    const out=after?(after[j]-a[j])/(after[0]-a[0]):0
    return a[j]+w*(b[j]-a[j])+span*u*(1-u)*((1-u)*vin-u*out)
  }
  return point(axis(1),axis(2),axis(3))
}

// Keep the release on the simulation clock. Once the ball is away, even
// an expedited relay needs time for the arm to slow and the feet to reset.
export function throwPhase(elapsed,setup){
  if(elapsed<=setup)return Math.max(0,elapsed/setup)
  const seconds=elapsed-setup
  const duration=.54+.86*setup
  if(seconds>=duration)return 0
  const x=seconds/duration
  const rate=Math.min(2.65,duration/setup)
  return 1+x*(1.57+(rate-1.57)*(1-x)**2)
}

// Three motions share the same outgoing ball origin. A quick throw stays
// above the shoulder, a turn at second uses a wider arm slot, an outfield throw
// coils over the back leg and hops into the stride.
export function fieldThrow(t,distance){
  const quick=distance<15,side=!quick&&distance<35,long=!quick&&!side
  const scale=.49+.24*ease(distance,5,23)+.27*ease(distance,22,51)
  const coil=ease(t,.035,.55),drive=ease(t,.56,1.07)
  const effort=1-ease(t,1.65,2.55)
  const follow=ease(t,.96,1.37)
  const carry=ease(distance,29,48)
  const hop=carry*arc(ease(t,.03,.54))
  const stride=ease(t,.13+.2*carry,.848),recoverStep=ease(t,1.81,2.51)
  const step=arc(stride)+.58*arc(recoverStep)
  const cross=carry*beat(t,.05,.47,.78,1.38)
  const rearLift=arc(ease(t,1.045,1.81))**2
  const {wrist,phase,pose}=delivery(t,scale,side)
  const pocket=point(.124,1.116,.356).lerp(point(.04,1.225,.56),coil*scale)
    .lerp(point(.237,1.061,.14),ease(t,.59,1.056))
  const blend=beat(t,.04,.48,1.25,1.74)
  return {wrist,pocket,quick,side,effort,hop,scale,cross,step,stride,drive,rearLift,recoverStep,
    phase,blend,elbow:point(...pose.elbow),
    weight:scale*effort*(.094*ease(t,.37,1.25)-.045*coil),
    hipYaw:(-.77*coil+1.34*ease(t,.37,.962))*scale*effort,
    turn:(pose.turn*blend+.63*follow*(1-blend))*scale*effort,
    lean:(-.14*coil+.19*drive+.31*scale*follow)*effort,
    tilt:(pose.tilt*.68+(side?.095:0))*blend*scale}
}

// Ease into the existing Hermite coast without adding a second burst of speed.
export function finishPhase(s){
  if(s<=.68)return s
  const u=Math.min(1,(s-.68)/.32)
  return s-.012*u*u*(1-u)*(1-u)
}
