import {meshSwing} from './meshy-motion.js'
import {MathUtils,Vector3} from 'three'
import motion from './data/battery-motion.json' with {type:'json'}
import {swingStyle} from './swing-styles.js'
import {impactPhase} from './batting.js'

// Condensed from CMU 124_07, 124_08 and 124_01. See scripts/battery-reference.py.
// The plate and release point stay in simulation space. Performers supply
// the trunk rotation, wrist arc, elbow directions and weight transfer.
const {clamp,smoothstep,lerp}=MathUtils
function sample(rows,at){
  const t=clamp(at,0,rows.length-1),i=Math.floor(t),u=t-i
  const b=rows[i],a=rows[i-1]||b,c=rows[i+1]||b,d=rows[i+2]||c
  const f=j=>.0001*(b[j]+.5*u*((c[j]-a[j])+u*((2*a[j]-5*b[j]+4*c[j]-d[j])+u*(3*(b[j]-c[j])+d[j]-a[j]))))
  return {turn:f(0),lean:f(1),tilt:f(2),hips:f(3),wrist:new Vector3(f(4),f(5),f(6)),
    trail:new Vector3(f(7),f(8),f(9)).normalize(),lead:new Vector3(f(10),f(11),f(12)).normalize(),shift:f(13)}
}

const impact=sample(motion.swing,35)
export function swingPose(phase,load,bunt,power,aim,plane,style=swingStyle('R')){
  const s=clamp(phase,0,1)
  const past=s-impactPhase
  if(bunt){
    const capture=sample(motion.bunt,7+25*s/impactPhase)
    capture.mix=smoothstep(s,0,.34)
    return capture
  }
  // Map both sides of impact at the same playback rate. Blend from
  // the selected stance into a measured coil as the pitch approaches.
  const f=35+past*42
  const capture=sample(motion.swing,f-(1-load)*10*(1-smoothstep(s,0,.32)))
  const {wrist}=capture
  const attack=smoothstep(s,.05,.36)*(1-smoothstep(s,.59,.88))
  const finish=smoothstep(s,.50,.92)
  const weight=clamp((capture.shift-.11)*.70,-.078,.178)
  const height=.925-.022*Math.sin(s*Math.PI)+.041*finish
  const depth=-.044+aim[0]*.057*attack-.078*attack
  const anchor=new Vector3(plane.x,plane.y,plane.z)
  // Preserve velocity at contact: translate the captured curve by a
  // smooth, locally constant correction rather than stopping at the ball.
  const offset=anchor.sub(new Vector3((impact.shift-.11)*.70+impact.wrist.x,
    .925-.022*Math.sin(impactPhase*Math.PI)+impact.wrist.y,-.122+.057*aim[0]+impact.wrist.z))
  wrist.add(new Vector3(weight,height,depth)).addScaledVector(offset,attack)
  wrist.z+=.104*(1-attack)*(1-finish)
  // Continue across the lead side after extension. The hands settle by
  // the shoulder as the barrel travels behind the torso, clear of the head.
  const wrap=smoothstep(s,.635,1)
  wrist.y-=.081*wrap
  wrist.z-=.051*wrap
  wrist.x-=.04*wrap
  capture.mix=1-(1-.50*load)*(1-smoothstep(s,0,.28))
  capture.turn=1.01*capture.turn-style.coil*load*(1-attack)*(1-finish)
  capture.tilt=capture.tilt*.54-.057*aim[1]*attack
  capture.lean=capture.lean*.69+.046-.085*aim[1]*attack
  capture.hips=capture.hips*.95+.10*finish
  // Leave space between the back elbow and the belt as the hands
  // accelerate through contact. Extend before wrapping behind the head.
  const sit=smoothstep(s,.02,.18)*(1-smoothstep(s,.2,.41))
  const plant=smoothstep(s,.165,.39)*(1-smoothstep(s,.425,.67))
  capture.center=new Vector3(weight-.101*attack-style.sit*sit+.027*plant,
    height-.018*sit+.012*finish,depth-.038*attack)
  const extension=smoothstep(s,.45,.60)*(1-smoothstep(s,.63,.86))
  wrist.x+=style.extension*extension
  wrist.z+=.061*extension-.061*finish
  // Let the knob lead. The barrel catches up through the zone and then
  // rolls over the lead shoulder while the hips decelerate.
  const lag=1.75+.077*Number(power)
  // Use one continuous sweep. Adding a second rotation late made the
  // bat hang at the peak and then accelerate a second time behind the head.
  const u=Math.max(0,past)/(1-impactPhase)
  const tangent=2*lag*(1-impactPhase)/impactPhase
  const end=style.wrap+.048*Number(power)
  capture.angle=past<0?-lag*(1-(s/impactPhase)**2):
    tangent*u*(1-u)**2+end*u*u*(3-2*u)
  // Attack angle is the barrel's velocity through the ball. The shaft
  // itself must still slope down from the hands to the pitch at impact.
  const attackRate=1.55+.38*Number(power)+.26*(style.loft-.4)
  const level=plane.angle+attackRate*past
  const drop=smoothstep(s,.075,.38)
  const rise=smoothstep(u,0,.51)
  const roll=smoothstep(u,.38,1)
  const lift=style.loft+.025*Number(power)+.043*aim[1]
  capture.raise=lerp(lerp(lerp(.94+.055*load,level,drop),lift,rise),style.settle,roll)
  meshSwing(capture,s,impactPhase,plane)
  return capture
}

export function deliveryPose(wind){
  const mix=smoothstep(wind,.17,.43)*(1-smoothstep(wind,1.25,1.81))
  if(!mix)return null
  const at=wind<1?36.5+(wind-1)*43:36.5+13.5*(wind-1.0)/.52
  const capture=sample(motion.pitch,at)
  capture.phase=at/(motion.pitch.length-1)
  capture.mix=mix
  return capture
}
