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

export function batterRoutine(time,sequence,variant,walkedIn=false){
  if(time<0)return {tug:0,tap:0}
  // The first pitch of a plate appearance includes a walk to the box.
  // Keep a separate window after the walk for tapping the plate.
  const t=time%4.8
  const adjust=beat(t,.04,.32,.69,1.035)
  if(walkedIn&&time<4.8)return {tug:0,tap:beat(t,1.85,2.31,2.36,2.84)}
  const touch=beat(t,.045,.505,.55,1.06)
  return {tug:(sequence+variant)%2===0?adjust:0,
    tap:(sequence+variant)%2===0?0:touch}
}

// Three motions share the same outgoing ball origin. A short feed scoops
// underneath; a turn at second sweeps the hand wide; an outfield throw
// coils over the back leg and hops into the stride.
export function fieldThrow(t,distance){
  const flip=distance<15,side=!flip&&distance<35,long=!flip&&!side
  const scale=flip?.31:side?.73:1
  const effort=1-ease(t,1.64,2.57)
  const coil=ease(t,0,.52),drive=ease(t,.43,1.06)
  const follow=ease(t,1,1.74)
  const hop=long?arc(ease(t,.015,.532)):0
  const stride=ease(t,long?.34:.12,.848)
  const step=arc(stride)+arc(1-effort)
  const cross=long?beat(t,.035,.498,.83,1.46):0
  const rearLift=arc(ease(t,1.045,1.82))
  const wrist=point(.043,1.112,.371)
  if(flip){
    wrist.lerp(point(-.302,.727,.122),ease(t,0,.405))
    wrist.lerp(point(-.326,.974,.548),ease(t,.405,.735))
  }else if(side){
    wrist.lerp(point(-.435,1.19,-.264),coil)
    wrist.lerp(point(-.766,1.302,.168),ease(t,.473,.79))
  }else{
    wrist.lerp(point(-.46,1.34,-.364),coil)
    wrist.lerp(point(-.495,1.691,.008),ease(t,.48,.831))
  }
  // Preserve speed through release instead of pausing at the release point.
  const phase=Math.max(0,Math.min(1,(t-.64)/.36))
  wrist.lerp(point(...throwRelease),phase*phase*(2-phase))
  wrist.lerp(flip?point(-.14,1.628,.484):side?point(.427,1.176,.59):point(.35,.851,.709),1-(1-Math.max(0,Math.min(1,(t-1)/.74)))**2)
  const pocket=point(.124,1.116,.356).lerp(point(.04,1.225,.606),coil*scale)
    .lerp(point(.38,.979,.258),drive)
  return {wrist,pocket,flip,side,effort,hop,scale,cross,step,stride,drive,rearLift,
    hipYaw:(-.68*coil+1.16*ease(t,.34,.94))*scale*effort,
    turn:(-.85*coil+1.14*drive+.53*follow)*scale*effort,
    lean:((flip?.29:-.19)*coil+(flip?-.27:.21)*drive+.49*scale*follow)*effort,
    tilt:(side?.183:-.221)*drive*effort*scale}
}
