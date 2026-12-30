import {leap} from './plays.js'
import {throwPath,smooth} from './fielding.js'
import {bases} from './ground.js'

// Cover the infield side of a bag until an actual throw calls the receiver
// onto it. Keep the baseline open for the runner and the primary fielder.
const coverSpots=bases.map(([x,z],i)=>[x-Math.sign(x)*.54,z+(i===2?.54:0)])
export function coverage(j,primary,cutoff){
  if(j===primary||j===cutoff)return
  if(j===1)return coverSpots[4]
  if(j===0){
    if(primary===2)return coverSpots[1]
    if(primary===1)return coverSpots[4]
    return
  }
  if(j===2)return coverSpots[1]
  if(j===4)return coverSpots[3]
  if(j===5&&primary===4)return coverSpots[3]
  if(j===5&&(primary===3||cutoff===3))return coverSpots[2]
  if(j===3)return coverSpots[2]
}

// Shorten the last few steps into a plant. Integrate in distance so a
// defender always gets to the target, even on a short hop.
export function closeOn(from,to,speed,dt,brake=1.65){
  const dx=to[0]-from[0],dz=to[1]-from[1],distance=Math.hypot(dx,dz)
  if(distance<.001)return from
  const step=Math.min(1,dt*speed*Math.min(1,Math.sqrt(distance/brake))/distance)
  return [from[0]+dx*step,from[1]+dz*step]
}

// Spend available time braking into a catch. When coverage is tight,
// use the full running speed instead of snapping the last step to the bag.
export function receiveStep(from,to,speed,remaining,dt){
  const dx=to[0]-from[0],dz=to[1]-from[1],d=Math.hypot(dx,dz)
  if(!d||speed<=0||dt<=0)return from
  const cruise=d/speed
  const brake=Math.min(.28,2*cruise,2*Math.max(0,remaining-cruise))
  const fast=Math.max(0,cruise-brake*.5)
  const u=brake?Math.min(1,Math.max(0,(dt-fast)/brake)):0
  const step=speed*(Math.min(dt,fast)+brake*u*(1-.5*u))
  if(step>=d-1e-8)return to.slice()
  return [from[0]+dx*step/d,from[1]+dz*step/d]
}

// Keep the other gloves moving throughout the gather and throw. Preserve
// the original assignments on a relay and leave the throwing lane clear.
export function supportThrow(g,dt){
  const p=g.play,th=p.throw
  const primary=p.touches?.[0]??p.holder
  for(let j=0;j<=5;j++){
    if(j===p.holder||j===th?.from||j===th?.receiver||j===p.delivery?.index&&g.age-p.delivery.at<.74)continue
    let target=coverage(j,primary,p.cutoff)
    if(j===0&&primary>=6&&th&&th.base>=3){
      const bag=bases[th.base],dx=bag[0]-th.start[0],dz=bag[1]-th.start[1]
      const k=5.5/Math.max(1,Math.hypot(dx,dz))
      target=[bag[0]+dx*k,bag[1]+dz*k]
    }
    if(!target)continue
    // The selected receiver owns this base, including on a wide throw.
    if(th&&!th.relay&&target===coverSpots[th.base])continue
    if(j===1&&g.age<.32)continue
    const loc=g.fielders[j]
    if(p.holder>=0&&Math.hypot(target[0]-g.fielders[p.holder][0],target[1]-g.fielders[p.holder][1])<1.6)continue
    g.fielders[j]=closeOn(loc,target,g.reachSpeed(j)*.92*smooth((g.age-.17)/.45),dt)
  }
}

// A planted back foot buys a little reach. The glove must clear the cap
// and actually intercept a ball which would otherwise leave the park.
export function wallReach(t,jump){
  return leap(t,jump)*(jump?.plant?1.43:1.04)
}
export function overWall(height,cap,range,jump,t){
  const rise=wallReach(t,jump)
  return range<1.3&&rise>.28&&height>cap&&height<=2.57+rise
}
export function throwFault(g,th,random=Math.random){
  const p=g.play
  if(th.carry||th.relay||p.error!=null||p.dash||p.dropped||g.opts.practice)return
  const arm=g.defender(th.from)
  const dx=th.destination[0]-th.start[0],dz=th.destination[1]-th.start[1]
  const len=Math.hypot(dx,dz)
  if(len<19)return
  const risk=(.002+Math.max(0,83-arm.field)*.00033+(g.wet||0)*.012+
    (len>55?.009:0)+(p.dive?.index===th.from?.025:0))
  if(random()>=risk)return
  const transfer=random()<.42
  p.error=th.from
  g.score[1-g.half].errors++
  p.log.push((transfer?'Dropped transfer':'Wide throw')+' · '+arm.lastName)
  if(transfer){
    th.fumble=.52
    th.setup+=th.fumble;th.duration+=th.fumble
  }else{
    th.bag=th.destination
    const pull=(random()>.5?1:-1)*(1.55+random()*1.9)/len
    th.destination=[th.bag[0]+dz*pull,th.bag[1]-dx*pull]
    const cover=g.fielders[th.receiver]
    const wait=Math.max(0,Math.hypot(cover[0]-th.destination[0],cover[1]-th.destination[1])/g.reachSpeed(th.receiver)-th.duration)
    th.setup+=wait;th.duration+=wait
    Object.assign(th,throwPath(th.start,th.destination,arm.throws==='L'?-1:1,false,th.slot))
  }
}
export function bobble(t){
  return .04+1.23*Math.abs(1-2*Math.min(1,t))**1.55
}
