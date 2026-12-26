import {AnimationClip,AnimationMixer,LoopOnce,NumberKeyframeTrack,MathUtils,Vector3} from 'three'
import takes from './data/capture-rig.json' with {type:'json'}

// Direction vectors are in player space. Solve lengths on the target athlete,
// so a performer's proportions never change the player's actual reach.
const {clamp,lerp}=MathUtils
export function legGuide(name,phase,side,pole,weight){
  if(!weight)return
  const rows=takes[name],v=clamp(phase,0,1)*(rows.length-1)
  const j=Math.floor(v),k=side?16:4
  const at=i=>lerp(rows[j][i],rows[Math.min(j+1,rows.length-1)][i],v-j)
  const bend=new Vector3(at(k)-at(k+3),at(k+1)-at(k+4),at(k+2)-at(k+5))
  const strength=MathUtils.smoothstep(bend.length(),1300,5200)
  pole.lerp(bend.normalize(),strength*weight)
}

function neutral(){
  const row=[0,0,0,0]
  for(const s of [-1,1])row.push(.05*s,-1,.03,.04*s,-1,-.03,.57*s,-.82,-.05,.59*s,-.81,.05)
  return [row.map(x=>x*10000),row.map(x=>x*10000)]
}
export function motionDeck(){
  const state={},mixer=new AnimationMixer(state),actions=new Map()
  for(const [name,rows] of Object.entries({fit:neutral(),...takes})){
    const times=rows.map((_,i)=>i/60)
    const tracks=rows[0].map((_,i)=>{
      state['c'+i]=0
      return new NumberKeyframeTrack('.c'+i,times,rows.map(row=>row[i]*.0001))
    })
    const action=mixer.clipAction(new AnimationClip(name,-1,tracks))
    if(!['walk','run','fit'].includes(name)){
      action.setLoop(LoopOnce,1)
      action.clampWhenFinished=true
    }
    actions.set(name,action)
  }
  let active
  function play(name){
    const next=actions.get(name)
    if(!next)throw Error('Unknown capture')
    if(active===next&&next.isRunning())return
    const from=active
    const phase=from?from.time/from.getClip().duration:0
    next.reset().setEffectiveWeight(1).play()
    if(from&&from!==next){
      if(['walk','run'].includes(name)&&['walk','run'].includes(from.getClip().name))
        next.time=phase*next.getClip().duration
      for(const other of actions.values())if(other!==next&&other!==from)other.stop()
      from.setEffectiveWeight(1).crossFadeTo(next,.24,false)
    }
    active=next
  }
  play('fit')
  return {play,update(dt){
    mixer.update(dt)
    const vec=k=>new Vector3(state['c'+k],state['c'+(k+1)],state['c'+(k+2)]).normalize()
    const fit=actions.get('fit').getEffectiveWeight()
    return {bindPose:fit,grip:lerp(.68,.18,fit),lean:state.c0,turn:state.c1,tilt:state.c2,yaw:state.c3,
      limbs:[4,16].map(k=>[vec(k),vec(k+3),vec(k+6),vec(k+9)])}
  }}
}
