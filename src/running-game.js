import {tagAttempt} from './tag.js'
import {bases} from './ground.js'
import {receiveStep} from './defense.js'
import {throwPath,thrownBall} from './fielding.js'
import {runnerRate,jump} from './strategy.js'

const labels=['','1B','2B','3B']
const coverage=[1,2,5,4]
function coverIndex(g,to){
  if(to!==2)return coverage[to]
  const time=i=>gap(g.fielders[i],bases[2])/g.reachSpeed(i)
  return time(3)<time(5)?3:5
}
// Take the first steps during the pitch so a hit-and-run also opens
// the hole vacated by the covering infielder.
export function breakOnSteal(g,dt){
  if(!g.steal||!g.pitch)return
  const age=g.age-(g.stealAt??.55)-.16
  if(age<=0)return
  const base=g.steal+1,i=coverIndex(g,base)
  const speed=g.reachSpeed(i)*Math.min(1,age/.26)
  g.fielders[i]=receiveStep(g.fielders[i],bases[base],speed,2,Math.min(age,dt))
}
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function startDash(g,from,pickoff,msg='',detail='',done=false){
  const to=pickoff?from:from+1
  const starter=pickoff?0:1,receiver=coverIndex(g,to)
  const runner=g.on[from-1],fielder=g.defender(starter)
  const lead=g.lead/27.432
  const runners=g.on.flatMap((player,k)=>{
    if(!player)return []
    const moving=k===from-1||g.doubleSteal&&k===0
    const pos=k+1+(moving?lead+jump(g,k+1):0)
    return [{start:k+1,player,pos,goal:moving?k+2:k+1,rate:runnerRate(player),min:k+1}]
  }).reverse()
  const start=g.fielders[starter],dest=bases[to]
  const disguise=pickoff&&g.deception
  const facesRunner=from===(fielder.throws==='L'?1:3)
  const turn=facesRunner?.218:from===2?.31:.24
  const distance=gap(g.fielders[receiver],dest)
  const flight=gap(start,dest)/(26+fielder.arm*.112)
  // A middle infielder needs time to break for the bag before the throw.
  const cover=distance/g.reachSpeed(receiver)
  const setup=pickoff?Math.max(turn+(disguise?.14:0),cover-flight):
    Math.max(cover-flight,.43+(95-fielder.field)*.002+Math.abs(g.pitch.x)*.105+Math.abs(g.pitch.y)*.08)
  const th={start,base:to,receiver,elapsed:0,from:starter,destination:dest,setup,duration:setup+flight,
    ...throwPath(start,dest,fielder.throws==='L'?-1:1)}
  const initial=g.fielders[receiver].slice()
  const read=facesRunner?.051:0
  const reaction=pickoff?.18+read+(disguise?(Math.random()<.68?.25:.03):0)
    +(100-runner.speed)*.001+Math.random()*.17+Math.max(0,g.lead-3.5)*.019:0
  const hold=pickoff?setup-turn:0
  g.play={dash:{pickoff,from,to,msg,detail,done,initial,reaction,th},runners,throw:th,
    delivery:{index:starter,at:hold,setup:setup-hold,destination:dest},selected:receiver,holder:-1,queue:0,
    focus:-1,ground:true,caught:false,outs:0,runs:0,log:[],dest,target:dest,elapsed:0}
  g.ball=[start[0],1.32,start[1]]
  g.set('live')
}

export function dashStep(g,dt){
  const p=g.play,t=p.elapsed=g.age
  const {pickoff,from,to,th,done,msg,detail}=p.dash
  const runner=p.runners.find(r=>r.start===from)
  if(t>=p.dash.reaction){
    runner.velocity=runner.rate*(pickoff?-.92:1)
    const remaining=Math.abs(runner.pos-to)
    if(remaining<.15&&!runner.slide){
      runner.slide={style:pickoff?'head':'feet',base:pickoff?from+1:to,start:t,duration:Math.max(.1,remaining/Math.abs(runner.velocity))}
      g.sound('slide')
    }
    const step=Math.min(remaining,Math.abs(runner.velocity)*dt)
    runner.pos+=Math.sign(to-runner.pos)*step
    runner.meters=(runner.meters||0)+step*27.432
    if(Math.abs(to-runner.pos)<.0001)runner.velocity=0
  }
  if(g.doubleSteal){
    const trail=p.runners.find(r=>r.start===1)
    const step=Math.min(2-trail.pos,dt*trail.rate)
    trail.meters=(trail.meters||0)+step*27.432
    trail.pos+=step;trail.velocity=trail.pos<2?trail.rate:0
    if(trail.pos>1.85&&!trail.slide)trail.slide={base:2,style:'feet',start:t,duration:Math.max(.12,(2-trail.pos)/trail.rate)}
  }
  if(p.throw){
    th.elapsed=t
    g.fielders[th.receiver]=receiveStep(g.fielders[th.receiver],p.dest,g.reachSpeed(th.receiver),th.duration-t+dt,dt)
    if(t>=th.setup)g.ball=thrownBall(th)
    if(t>=th.duration){
      p.throw=null;g.possess(th.receiver,th)

    }
  }
  if(p.throw)return
  p.tag=tagAttempt(p,g.fielders,runner,t)
  const out=!!p.tag?.touch
  if(!out&&Math.abs(runner.pos-to)>.00001)return
  p.ruling={base:to,at:t,tag:out,runner:from,label:(out?'Tag at ':'Safe at ')+labels[to]}
  if(out){
    runner.out=true;runner.outAt=t;p.outs++;g.outs++
    g.on[from-1]=null
  }
  g.sound(out?'mitt':'cheer')
  if(pickoff){
    g.pickoffOut=out
    return g.result((out?'Picked off at ':'Back safely at ')+labels[to],runner.player.name,false)
  }
  if(!out){
    g.on[from-1]=null;g.on[to-1]=runner.player;g.stat(runner.player).sb++
  }else g.stat(runner.player).cs++
  if(g.doubleSteal&&g.outs<3){
    const trail=g.on[0]
    g.on[0]=null;g.on[1]=trail
    if(!out)g.stat(trail).sb++
  }
  g.stealResult=(out?'Caught stealing at ':g.doubleSteal?'Double steal · ':'Stole ')+labels[to]
  g.result(msg,detail,done)
}
