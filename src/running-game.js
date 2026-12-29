import {tagAttempt} from './tag.js'
import {bases} from './ground.js'
import {throwPath,thrownBall} from './fielding.js'
import {runnerRate,jump} from './strategy.js'

const labels=['','1B','2B','3B']
const coverage=[1,2,5,4]
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function startDash(g,from,pickoff,msg='',detail='',done=false){
  const to=pickoff?from:from+1
  const starter=pickoff?0:1,receiver=coverage[to]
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
  const setup=pickoff?(disguise?.38:.24):.43+(95-fielder.field)*.002+Math.abs(g.pitch.x)*.105+Math.abs(g.pitch.y)*.08
  const flight=gap(start,dest)/(26+fielder.arm*.112)
  const th={start,base:to,receiver,elapsed:0,from:starter,destination:dest,setup,duration:setup+flight,
    ...throwPath(start,dest,fielder.throws==='L'?-1:1)}
  // The infielder breaks to cover as the pitcher turns or the runner breaks.
  const distance=gap(g.fielders[receiver],dest)
  const fraction=Math.max(0,1-(th.duration*7.4)/Math.max(.001,distance))
  const initial=g.fielders[receiver].map((v,i)=>v+(dest[i]-v)*fraction)
  const reaction=pickoff?.18+(disguise?(Math.random()<.68?.25:.03):0)+(100-runner.speed)*.001+Math.random()*.17:0
  g.play={dash:{pickoff,from,to,msg,detail,done,initial,reaction,th},runners,throw:th,
    delivery:{index:starter,at:disguise?.14:0,setup:disguise?setup-.14:setup,destination:dest},selected:receiver,holder:-1,queue:0,
    focus:-1,ground:true,caught:false,outs:0,runs:0,log:[],dest,target:dest,elapsed:0}
  g.ball=[start[0],1.32,start[1]]
  g.set('live')
}

export function dashStep(g,dt){
  const p=g.play,t=p.elapsed=g.age
  const {pickoff,from,to,initial,th,done,msg,detail}=p.dash
  const runner=p.runners.find(r=>r.start===from)
  if(t>=p.dash.reaction){
    runner.velocity=runner.rate*(pickoff?-.92:1)
    const remaining=Math.abs(runner.pos-to)
    if(remaining<.15&&!runner.slide){
      runner.slide={base:pickoff?from+1:to,start:t,duration:Math.max(.1,remaining/runner.rate)}
      g.sound('slide')
    }
    runner.pos+=Math.sign(to-runner.pos)*Math.min(remaining,Math.abs(runner.velocity)*dt)
    if(Math.abs(to-runner.pos)<.0001)runner.velocity=0
  }
  if(g.doubleSteal){
    const trail=p.runners.find(r=>r.start===1)
    trail.pos=Math.min(2,trail.pos+dt*trail.rate);trail.velocity=trail.pos<2?trail.rate:0
    if(trail.pos>1.85&&!trail.slide)trail.slide={base:2,start:t,duration:.35}
  }
  if(p.throw){
    th.elapsed=t
    const f=Math.min(1,t/th.duration)
    g.fielders[th.receiver]=initial.map((v,i)=>v+(p.dest[i]-v)*f)
    if(t>=th.setup)g.ball=thrownBall(th)
    if(f===1){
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
