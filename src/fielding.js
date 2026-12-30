// Field-view athletes are scaled up slightly for readability at a distance.
// Use the same scale for their glove reach, ball transfer and release.
export const fieldScale=1.4
export const throwRelease=[-.32,1.424,.89]
export const gatherTime=.146
const clamp=x=>Math.min(1,Math.max(0,x))
export const smooth=t=>{const x=clamp(t);return x*x*(3-2*x)}
export const diveExtension=age=>smooth(age/.27)*(1-smooth((age-.43)/.39))

export function catchable(distance,height,dive=0){
  const maxHeight=(1.89-1.21*dive)*fieldScale
  const reach=(.91+.63*dive-.35*smooth((height-1.74)/.91))*fieldScale
  return height<=maxHeight && distance<=reach
}

export function throwSetup(distance,arm){
  // The lab, on-field pose, relay estimate and ball all share this clock.
  return (.222+.118*smooth(distance/32)+.084*smooth((distance-33)/35))*(1+(70-arm)*.002)-1/60
}

export function armRelease(slot=0){
  return [throwRelease[0]-.27*slot,throwRelease[1]-.31*slot,throwRelease[2]-.12*slot]
}
export function throwPath(start,target,side,first=false,slot=0){
  const dx=target[0]-start[0],dz=target[1]-start[1]
  const length=Math.max(.001,Math.hypot(dx,dz))
  const [x,y,z]=armRelease(slot).map(n=>n*fieldScale)
  const reach=Math.min(first?1.24:.69,length*.24)
  return {
    release:[start[0]+(dz*x*side+dx*z)/length,y+.01,start[1]+(dz*z-dx*x*side)/length],
    pocket:[target[0]-dx*reach/length,1.36,target[1]-dz*reach/length]
  }
}

// Blend only the edges of a throw into the posed sockets. A very short
// exchange still reserves the middle of the flight for the ballistic path.
export function socketBlend(th){
  const flight=th.duration-th.setup
  if(th.carry||flight<=0)return [0,0]
  const elapsed=th.elapsed-th.setup
  return [1-smooth(elapsed/Math.min(.062,flight*.28)),
    1-smooth((flight-elapsed)/Math.min(th.scoop?.042:.075,flight*.29))]
}

export function thrownBall(th){
  const flight=th.duration-th.setup
  const t=clamp((th.elapsed-th.setup)/flight)
  // Carry a little extra speed out of the hand, easing into the pocket.
  const u=t+.065*t*(1-t)
  const out=th.release.map((v,i)=>v+(th.pocket[i]-v)*u)
  // A spinning throw carries above a gravity-only arc. A short feed
  // receives little lift. The release and receiving pocket stay fixed.
  const length=Math.hypot(th.release[0]-th.pocket[0],th.release[2]-th.pocket[2])
  const lift=1-.29*smooth((length-12)/35)
  out[1]+=4.905*flight*flight*t*(1-t)*lift
  if(th.scoop){
    const u=t/.89
    out[1]=u<1?th.release[1]*(1-u)+4.905*flight*flight*.89*.89*u*(1-u):
      th.pocket[1]*(t-.89)/.11+.07*Math.sin(Math.PI*(t-.89)/.11)
    out[1]+=ballRadius*(1-Math.abs(1-u))*(t>.89?(1-t)/.11:1)
  }
  return out
}

// Sweep the ball relative to the moving glove so a hard line drive cannot
// skip a catch at the edge of reach between two physics ticks.
export function crossesGlove(previous,ball,from,to,dive=0){
  const x=previous[0]-from[0],z=previous[2]-from[1]
  const dx=ball[0]-to[0]-x,dz=ball[2]-to[1]-z
  const t=clamp(-(x*dx+z*dz)/Math.max(1e-9,dx*dx+dz*dz))
  const height=previous[1]+(ball[1]-previous[1])*t
  return catchable(Math.hypot(x+t*dx,z+t*dz),height,dive)
}

// Separate the hops from the roll. Each impact loses vertical speed, so
// successive skips get both lower and shorter until the ball rests on turf.
export const ballRadius=.037
export function skipHeight(age,up,restitution=.47){
  for(let n=0;n<6&&up>.31;n++){
    const hang=2*up/9.81
    if(age<hang)return ballRadius+4.905*age*(hang-age)
    age-=hang
    up*=restitution
  }
  return ballRadius
}

export function rollDistance(age,speed){
  // Integrate a quadratic falloff in speed through a finite stopping point.
  const duration=3*speed/(3.7+.30*speed)
  if(!duration)return 0
  const f=clamp(age/duration)
  return speed*duration*f*(1-f+f*f/3)
}

export function carom(wall,time,impact){
  const age=Math.max(0,time-impact.time)
  const range=wall-rollDistance(age,impact.speed*({metal:.54,brick:.46}[impact.material]??.37))
  const bounce=age-impact.land
  const fall=Math.max(ballRadius,impact.height-impact.down*age-4.905*age*age)
  const up=Math.min(2.65,(impact.down+9.81*impact.land)*({metal:.49,brick:.41}[impact.material]??.36))
  return {range,y:bounce>=0?skipHeight(bounce,up):fall}
}

// Coverage starts after reading contact. A catcher fielding the ball or
// receiving a throw keeps the normal pursuit and receiving logic.
export function coverPlate(age,dt){
  return dt*2.62*smooth((age-.32)/.21)*(1-.7*smooth((age-.71)/.33))
}
export function batteryExit(age){
  return {rise:smooth((age-.075)/.41),scale:smooth((age-.24)/.62),mound:smooth((age-.29)/.56)}
}
