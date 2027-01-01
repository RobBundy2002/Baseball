import {MathUtils,Vector3} from 'three'
import cycles from './data/running.json' with {type:'json'}

// CMU 07_01 and 09_01, NSF EIA-0196217. See scripts/running_reference.py.
// At phase zero the right leg is underneath the runner.
const {lerp,smoothstep,clamp}=MathUtils
const axis=new Vector3(1,0,0)
const tau=2*Math.PI
export function gaitLength(speed,pace=1){
  const walk=clamp(1.08+speed*.3,1.07,1.8)
  const run=clamp(1.32+speed*.278,1.9,4.18)
  return lerp(walk,run,smoothstep(speed,1.85,3.5))/pace
}

// Keep the captured shoulder rhythm while bringing the sprint swing
// closer to the ribs and letting the forearm fold on the forward drive.
export function runningArm(upper,lower,side,effort,mitt=false){
  const u=upper.clone(),f=lower.clone()
  // The recorded run is a jog with the elbows largely behind the trunk.
  // Keep the measured phase and amplify the shoulder arc at sprint speed.
  const forward=smoothstep(u.z+.16*f.y,-.79,.12)
  const weight=clamp(effort,0,1)
  u.x=lerp(u.x,side*(.16+.085*(1-forward)),weight*.66)
  const sweep=Math.atan2(u.z,-u.y)
  const drive=clamp(sweep+(.6*forward-.19)*(mitt?.69:1),-.975,mitt?.23:.46)
  const angle=lerp(sweep,drive,weight)
  const radius=Math.sqrt(Math.max(.001,1-u.x*u.x))
  u.set(u.x,-radius*Math.cos(angle),radius*Math.sin(angle)).normalize()
  const hinge=lerp(1.69,1.93,forward)-(mitt?.115:0)
  const across=side*(.025-.28*forward)
  const direction=angle+hinge
  const blend=weight*.76/Math.hypot(across,1)
  f.multiplyScalar(1-weight*.76)
  f.set(f.x+blend*across,f.y-blend*Math.cos(direction),f.z+blend*Math.sin(direction)).normalize()
  return [u,f]
}
export function runCycle(stride,speed=8){
  const phase=(stride/tau%1+1)%1
  const n=cycles.run.length,sample=phase*n
  const i=Math.floor(sample),mix=sample-i
  const run=smoothstep(speed,1.8,3.45),drive=smoothstep(speed,3.45,8.4)
  const channel=(j,offset=0)=>{
    const k=(i+offset)%n,next=(k+1)%n
    // Interpolate periodic capture channels with bounded cubic tangents.
    // Flat extrema preserve toe clearance and soften direction changes.
    const at=rows=>{
      const a=rows[k][j],b=rows[next][j],d=b-a
      const slope=v=>v*d>0?2*v*d/(v+d):0
      const inSpeed=slope(a-rows[(k+n-1)%n][j]),outSpeed=slope(rows[(next+1)%n][j]-b)
      return a+d*mix*mix*(3-2*mix)+mix*(1-mix)*(inSpeed*(1-mix)-outSpeed*mix)
    }
    return .0001*lerp(at(cycles.walk),at(cycles.run),run)
  }
  return {
    run,drive,
    yaw:channel(0),roll:channel(1),hip:channel(2),
    height:lerp(.956,.907,run)+channel(12)*lerp(1.14,.83,run),
    sway:-lerp(.033,.014,run)*Math.cos(stride-.26),
    step(side,length,scale=1){
      const offset=side<0?0:n/2,u=(phase+offset/n)%1
      const at=k=>channel(k,offset)
      // During support move the foot backwards at ground speed. Allow
      // ankle flexion only after weight has transferred to the toes.
      const t=u>.60?u-1:u
      const heel=lerp(.156,.078,run),push=lerp(.238,.082,run)
      const free=smoothstep(t<0?-t:t,t<0?heel:push,t<0?heel+.153:push+.132)
      const step=clamp(length/lerp(1.44,2.74,run),.63,1.18)
      const z=lerp(-length*t,at(10)*step,free)
      const roll=at(11)*free*lerp(.75,.87,run)
      const clearance=Math.max(0,.069*(Math.cos(roll)-1)+(roll>0?.135:-.073)*Math.sin(roll))
      const lift=Math.max(clearance,at(9)*free*lerp(.82,1,drive))
      return {x:side*lerp(.077,.061,run),y:.069+Math.max(clearance,lift*scale),z,roll}
    },
    reach(side,shoulder,pole,scale,effort=drive){
      const offset=side<0?0:n/2
      const at=k=>channel(k,offset)
      const arm=new Vector3(-side*at(3),at(4),at(5))
      const forearm=new Vector3(-side*at(6),at(7),at(8))
      // Clear the hip on the backswing. Open the elbow on the walk.
      arm.x+=side*.058
      arm.z+=run*.118*Math.sin((sample+offset)*tau/n-.42)
      arm.applyAxisAngle(axis,-effort*(arm.z+.27)*.66).normalize()
      forearm.applyAxisAngle(axis,(1-run)*.235+effort*(.26-.26*forearm.y+.5*smoothstep(-arm.z,.35,.92))).normalize()
      const [u,f]=runningArm(arm,forearm,side,run*(.56+.44*effort))
      pole.copy(u)
      return shoulder.addScaledVector(u,.32*scale).addScaledVector(f,.321*scale)
    }
  }
}
