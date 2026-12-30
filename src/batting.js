import {swingStyle} from './swing-styles.js'

// The game clock and the bat pose meet at the same point on the swing.
// Times are seconds. Aim is expressed in half-widths and half-heights of the zone.
export const impactTime=.176
export const impactPhase=.45
export const stances=['Balanced','Open','Compact','Upright','Spread','Closed','High hands']
export const boxOffset=.857
export const boxDepth=.066
// Leave room for the ball and the barrel to touch at their surfaces.
export const contactGap=.068
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))

export function planSwing(pitch,at,aim,power=false,bunt=false){
  const lead=pitch.wind+pitch.travel-at
  // Keep the first movement immediate. A hitter can shorten up or wait a
  // little before uncoiling, but can't hit with the bat still on the shoulder.
  const duration=clamp(lead,bunt?.074:power?.115:.092,bunt?.52:power?.277:.312)
  const error=Math.hypot(aim[0]-pitch.x,aim[1]-pitch.y)
  const onPlane=error<(bunt?1.28:power?1.24:1.62)
  return {at,aim:aim.slice(),power,bunt,duration,onPlane,inTime:bunt?lead>=duration:lead===duration}
}

export function batPhase(swing,time){
  if(!swing||time<swing.at)return -1
  const elapsed=time-swing.at
  const duration=swing.duration??impactTime
  if(swing.bunt)return impactPhase*clamp(elapsed/duration)
  const finish=swing.power?.416:.386
  // Match slope on both sides of contact even on a shortened swing.
  const speed=Math.min(impactPhase/duration,(1-impactPhase)/(swing.power?.307:.254))*1.12
  if(elapsed<=duration){
    const u=elapsed/duration
    return u*impactPhase+u*u*(u-1)*(duration*speed-impactPhase)
  }
  const u=clamp((elapsed-duration)/finish)
  // Cubic Hermite coast. Preserve the incoming speed at contact,
  // then decelerate continuously to zero at the end of the wrap.
  return impactPhase+(1-impactPhase)*u*u*(3-2*u)+u*(1-u)**2*finish*speed
}

// Local X points toward the pitcher and +Z reaches across the plate.
// A mirrored batter reaches in the opposite world X direction.
export function contactGrip(x,y,bunt=false){
  const depth=boxOffset+.284*x
  const height=1.017+.432*y
  const gripY=bunt?height+.016:1.081+.255*y
  const gripZ=clamp(depth-(bunt?.605:.647),.122,.472)
  return {x:boxDepth-contactGap,y:gripY,z:gripZ,angle:Math.atan2(height-gripY,depth-gripZ)}
}

// A jam changes exit velocity on its own. Only hard contact near the
// handle can split a bat. Use the game RNG only for eligible impacts.
export function breakChance(inside,mph,quality){
  if(inside<.76||mph<90||quality>=.55)return 0
  const unit=x=>Math.min(1,Math.max(0,x))
  return .012+.048*unit((inside-.76)/.45)*unit((mph-88)/11)*unit((.55-quality)/.27)
}

// Match the load to the delivery without shifting the actual contact time.
export function loadPhase(pitch,time,stance){
  const cue=({Compact:.07,Upright:-.035,Open:-.055,Spread:.035,Closed:-.025,'High hands':-.045}[stance]??0)
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
  const start=pitch.wind*(.49+cue)
  return ease((time-start)/(pitch.wind-start+.085))*(1-ease((time-pitch.wind-pitch.travel+.16)/.36))
}

export function checkedPhase(swing,time){
  const phase=Math.max(0,batPhase(swing,swing.until))
  const dt=Math.max(0,time-swing.until)
  // Brake before pulling the hands back, without crossing the plate again.
  const u=clamp(dt/(.26+.19*phase))
  return phase*(1-u*u*(3-2*u))
}

export function pitchArc(pitch,t){
  const late=({Slider:.23,Cutter:.17,Changeup:.14,Splitter:.32,Sinker:.21,Sweeper:.26,Curveball:.09,Slurve:.19,'Circle change':.18,
    'Two-seam':.16,'12-6 curve':.06,'Knuckle curve':.24,'Gyro slider':.31,Forkball:.4,Screwball:.22,Palmball:.18,Knuckleball:.08}[pitch.name??pitch.type]??0)
  return 4*t*(1-t)*(1-(late+(pitch.lateBreak||0))*(1-t))*(1-.09*(pitch.fatigue||0))
}

// Use the same flutter in live play, pitch study and replays. The envelope
// vanishes at both ends, so the simulated call and the visible pitch agree.
export function pitchBreak(p,t){
  const arc=pitchArc(p,t)
  // The target is the end point. Bow away from the intended break
  // early so the final approach runs in the advertised direction.
  let x=-(p.dx||0)*arc,y=(p.dy||0)*arc
  if((p.name??p.type)==='Knuckleball'){
    const phase=p.x*9+p.y*13+(p.mph??71)
    const envelope=4*t*(1-t)
    x+=envelope*.087*Math.sin(phase+t*9)*(p.side||1)
    y+=envelope*.063*Math.cos(phase*.7+t*12)
  }
  return [x,y]
}

// Project the lateral miss onto the bat. Positive offsets are toward the
// end cap. An early swing gives the hands room to clear an inside pitch.
export function barrelContact(hitter,x,aimX,timing){
  const pull=hitter.bats==='L'?1:-1
  const style=swingStyle(hitter.bats,hitter.battingStyle)
  const inside=clamp(x*pull,-1.3,1.3)
  const depth=timing-.022*inside
  const miss=(aimX-x)*pull*.254+depth*.72
  const offset=Math.max(0,Math.abs(miss)-.047)
  const loss=clamp(offset*(miss<0?1.38:1.06),0,.26)
  const loft=(style.loft-.43)*24
  const spray=pull*(depth*5.15+inside*(inside<0?.40:.30)+(style.coil-.096)*.64)
  return {miss,loss,loft,spray}
}

// Estimate the shortest approach of the ball center to the moving barrel.
// Work in metres in the hitter's frame. The two moving axes span the
// barrel and the relative path of the ball through the contact window.
export function barrelStrike(hitter,pitch,aim,timing,power=false){
  const side=hitter.bats==='L'?1:-1
  const hit=barrelContact(hitter,pitch.x,aim[0],timing)
  const grip=contactGrip(-aim[0]*side,aim[1])
  const yaw=clamp(timing*4.1,-.61,.61),c=Math.cos(grip.angle)
  const axis=[-Math.sin(yaw)*c,Math.sin(grip.angle),Math.cos(yaw)*c]
  const length=.657
  // Contact hitters can adjust the plane late, within a limited range.
  const control=clamp(((hitter.contact??70)-50)/50)
  const lift=(pitch.y-aim[1])*.432
  const residual=lift*(power?.149:.123)*(1-.20*control)+Math.sign(lift)*Math.max(0,Math.abs(lift)-.35)*.27
  const ball=[0,length*axis[1]+residual,length*axis[2]+hit.miss]
  const speed=(pitch.mph||90)*.44704+(power?34:30)
  const velocity=[speed,4.5+(pitch.dy||0)*6,Math.sin(yaw)*15]
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const along=dot(velocity,axis),proj=dot(ball,axis)
  const moment=clamp((dot(ball,velocity)-proj*along)/(dot(velocity,velocity)-along**2),-.007,.007)
  const u=clamp(proj-along*moment,.103,.858)
  const gap=ball.map((d,i)=>d-moment*velocity[i]-u*axis[i])
  const radius=.037+.014+.019*clamp((u-.27)/.31)
  const distance=Math.hypot(...gap)
  const edge=clamp(distance/radius)
  return {...hit,barrel:u,distance,radius,contact:distance<=radius,
    loss:clamp(hit.loss+.105*edge**3,0,.35),loft:hit.loft+Math.sign(gap[1])*edge**2*4}
}
