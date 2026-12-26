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
