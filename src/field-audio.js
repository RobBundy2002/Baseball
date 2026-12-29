const limit=(x,min,max)=>Math.min(max,Math.max(min,x))

// Keep crowd claps and the stadium sound on one clock.
export const chantRate=index=>.94+(index*7%13)*.01

export function fieldMix(key,{x=0,speed=32,distance=0,quality=.66}={},index=0){
  const pan=limit(x/56,-.78,.78)
  if(key==='bat'){
    const q=limit(quality,0,1)
    return {volume:.52+q*.45,rate:1.17-q*.24,pan}
  }
  if(key==='mitt'){
    const pace=limit(speed/43,0,1),far=limit(distance/120,0,1)
    return {volume:(.51+.45*pace)*(1-.54*far),rate:.91+.18*pace-.08*far,pan}
  }
  if(key==='rally')return {rate:chantRate(index),pan:index%2?.44:-.44}
  return {rate:1,pan}
}

// Bind each HTML clip once, inside a user gesture. Older browsers can
// still play the original media elements without a spatial graph.
export function fieldMixer(clips){
  let context
  const panners=new Map()
  return {
    unlock(){
      if(!window.AudioContext||!window.StereoPannerNode)return
      if(!context){
        try{
          context=new AudioContext()
          for(const key of ['bat','mitt','cheer','slide','rally','crowd']){
            const panner=context.createStereoPanner()
            panner.connect(context.destination)
            context.createMediaElementSource(clips[key]).connect(panner)
            panners.set(key,panner)
          }
        }catch{return}
      }
      if(context?.state==='suspended')context.resume().catch(()=>{})
    },
    crowdAt(x){
      const pan=panners.get('crowd')?.pan
      if(pan)pan.setTargetAtTime(limit(x/285,-.28,.28),context.currentTime,.24)
    },
    set(key,info,index){
      const {rate,pan,volume}=fieldMix(key,info,index)
      const clip=clips[key],panner=panners.get(key)
      if(volume!=null)clip.volume=volume
      if(key==='bat'||key==='mitt')clip.preservesPitch=false
      clip.playbackRate=rate
      if(panner)panner.pan.setTargetAtTime(pan,context.currentTime,.012)
    }
  }
}
