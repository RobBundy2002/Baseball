import {meshThrow} from './meshy-motion.js'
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

// Time and position at each landmark. Nonuniform cubic interpolation shares
// the tangent on either side of each key, especially the instant of release.
const gather=[0,.043,1.112,.371],release=[1,...throwRelease]
const feeds=[
  [gather,[.23,-.18,1.21,.218],[.46,-.324,1.473,.057],[.66,-.386,1.638,.003],
    [.82,-.417,1.683,.158],[.94,-.407,1.576,.722],release,[1.089,-.081,1.24,.956],
    [1.31,.165,1.027,.459],[1.72,.221,.919,.226]],
  [gather,[.29,-.296,1.117,.032],[.54,-.514,1.26,-.179],[.71,-.688,1.41,-.08],
    [.85,-.636,1.504,.149],[.945,-.486,1.49,.714],release,[1.086,-.046,1.32,.952],
    [1.29,.296,1.092,.516],[1.72,.346,.935,.241]],
  [gather,[.26,-.28,.977,.037],[.445,-.423,1.183,-.248],[.64,-.486,1.58,-.139],
    [.79,-.598,1.721,.069],[.914,-.527,1.647,.594],release,[1.078,-.083,1.246,.946],
    [1.23,.208,.942,.591],[1.44,.361,.795,.352],[1.72,.336,.82,.233]]
]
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
  const scale=quick?.53:side?.73:1
  const effort=1-ease(t,1.64,2.57)
  const coil=ease(t,.025,.56),drive=ease(t,.54,1.115)
  const follow=ease(t,.964,1.47)
  const hop=long?arc(ease(t,.015,.532)):0
  const stride=ease(t,long?.34:.12,.848)
  const recoverStep=ease(t,1.86,2.51)
  const step=arc(stride)+.65*arc(recoverStep)
  const cross=long?beat(t,.035,.498,.83,1.46):0
  const rearLift=arc(ease(t,1.045,1.82))**2
  const wrist=handPath(feeds[quick?0:side?1:2],t)
  const clip=meshThrow(t,scale,throwRelease)
  const pocket=point(.124,1.116,.356).lerp(point(.04,1.225,.606),coil*scale)
    .lerp(point(.237,1.061,.097),ease(t,.59,1.056))
  // Settle over the lead foot as the arm crosses the chest.
  const weight=scale*effort*(.094*ease(t,.37,1.25)-.045*coil)
  return {clip,wrist,pocket,weight,quick,side,effort,hop,scale,cross,step,stride,drive,rearLift,recoverStep,
    hipYaw:(-.77*coil+1.34*ease(t,.37,.962))*scale*effort,
    turn:(-1.06*coil+1.54*drive+.46*follow)*scale*effort,
    lean:(-.19*coil+.21*drive+.384*scale*follow)*effort,
    tilt:((side?.116:-.225)*drive+.086*coil)*effort*scale}
}
