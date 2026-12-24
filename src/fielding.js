// Field-view athletes are scaled up slightly for readability at a distance.
// Use the same scale for their glove reach, ball transfer and release.
export const fieldScale=1.4
export const throwRelease=[-.29,1.476,.586]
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
  return (.185+.097*smooth(distance/25))*(1+(70-arm)*.002)
}

export function throwPath(start,target,side){
  const dx=target[0]-start[0],dz=target[1]-start[1]
  const length=Math.max(.001,Math.hypot(dx,dz))
  const [x,y,z]=throwRelease.map(n=>n*fieldScale)
  const reach=Math.min(.69,length*.24)
  return {
    release:[start[0]+(dz*x*side+dx*z)/length,y+.01,start[1]+(dz*z-dx*x*side)/length],
    pocket:[target[0]-dx*reach/length,1.36,target[1]-dz*reach/length]
  }
}

export function thrownBall(th){
  const flight=th.duration-th.setup
  const t=clamp((th.elapsed-th.setup)/flight)
  const out=th.release.map((v,i)=>v+(th.pocket[i]-v)*t)
  out[1]+=4.905*flight*flight*t*(1-t)
  return out
}
