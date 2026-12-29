import {swingStyle} from './swing-styles.js'

// The game clock and the bat pose meet at the same point on the swing.
// Times are seconds. Aim is expressed in half-widths and half-heights of the zone.
export const impactTime=.176
export const impactPhase=.45
export const stances=['Balanced','Open','Compact','Upright']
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
  const cue=({Compact:.07,Upright:-.035,Open:-.055}[stance]??0)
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
  const late=({Slider:.23,Cutter:.17,Changeup:.14,Splitter:.32,Sinker:.21,Sweeper:.26,Curveball:.09}[pitch.name??pitch.type]??0)
  return 4*t*(1-t)*(1-late*(1-t))*(1-.09*(pitch.fatigue||0))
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
