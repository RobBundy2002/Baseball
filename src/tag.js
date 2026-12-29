import {bases} from './ground.js'
import {smooth} from './fielding.js'

// A tag starts with possession. Reach the runner's body or sliding feet
// with the occupied glove before the runner gets back to a base.
export function tagAttempt(p,fielders,r,t){
  if(r.out||r.scored||r.retouch||r.forced||r.protectedTo&&r.pos<r.protectedTo||p.throw||p.holder<0||!p.pickup)return null
  const n=Math.floor(r.pos),f=r.pos-n
  if(n<1||n>=4||f<.00001||f>.99999)return null
  const a=bases[n],b=bases[n+1],loc=fielders[p.holder]
  const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
  const distance=Math.hypot(x-loc[0],z-loc[1])
  if(distance>2.45)return null
  const age=Math.max(t-p.pickup.at,p.holdTime||0)
  const low=!!r.slide,style=r.slide?.style
  const sweep=smooth(age/(low?.149:.123))
  const length=(style==='hook'?.59:style==='head'?.76:low?.867:.938)*sweep
  const reach=Math.min(length,distance)
  const q=reach/Math.max(.001,distance)
  const cross=Math.sin(sweep*Math.PI)*(low?.17:.11)
  const lift=smooth(age/.145)
  const glove=[loc[0]+(x-loc[0])*q-cross*(z-loc[1])/Math.max(.01,distance),
    1.22+((low?.26:.86)-1.22)*lift,loc[1]+(z-loc[1])*q+cross*(x-loc[0])/Math.max(.01,distance)]
  const touch=sweep>.8&&Math.hypot(glove[0]-x,glove[2]-z,glove[1]-(low?.26:.86))<=(low?.19:.244)
  return {touch,glove,at:t,sweep,runner:r.start,owner:p.holder,target:[x,z]}
}
