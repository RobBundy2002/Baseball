import {bases,positions,names} from './ground.js'
import {direction} from './ground.js'
import {fence} from './data/teams.js'

export const pitches=[
  {name:'Fastball',speed:96,dx:0,dy:.04},
  {name:'Slider',speed:86,dx:.35,dy:.13},
  {name:'Curveball',speed:78,dx:-.18,dy:.43},
  {name:'Changeup',speed:82,dx:-.09,dy:.25}
]
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
export const mix=(a,b,t)=>a+(b-a)*t
const rand=(low,high)=>mix(low,high,Math.random())
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
const toward=(p,q,step)=>between(p,q,Math.min(1,step/Math.max(.0001,gap(p,q))))
const atBase=['','1B','2B','3B','Home']
export const runnerPosition=p=>p>=4?[0,0]:between(bases[Math.floor(p)],bases[Math.ceil(p)],p%1)
const clock=()=>({runs:0,hits:0,order:0,pitches:0,byInning:[]})

export class Game {
  constructor(opts,sound){
    this.opts=opts
    this.teams=[opts.away,opts.home];this.sound=sound
    this.score=[clock(),clock()]
    this.half=0;this.inning=1;this.outs=0
    this.balls=0;this.strikes=0;this.on=[null,null,null]
    this.aim=[0,0];this.pitchId=0
    this.time=0;this.events=[];this.revision=0
    this.prepare()
  }
  get offense(){return this.teams[this.half]}
  get defense(){return this.teams[1-this.half]}
  get hitting(){return this.half===this.opts.user}
  get hitter(){return this.offense.roster[this.score[this.half].order%9]}
  get pitcher(){return this.defense.roster[9]}
  get runs(){return this.score.map(a=>a.runs)}
  get active(){return this.phase==='live'}
  get label(){return (this.half?'Bottom ':'Top ')+this.inning}
  set(phase){
    this.phase=phase;this.age=0;this.revision++
  }
  prepare(){
    this.score[this.half].byInning[this.inning-1]??=0
    this.pitch=null;this.ball=null;this.play=null;this.aim=[0,0]
    this.swing=null;this.wind=0;this.msg='';this.detail=''
    this.fielders=positions.map(p=>p.slice())
    this.set('ready')
  }
  aimAt(x,y){
    if(this.phase==='ready'||this.phase==='meter'||(this.hitting&&this.phase==='delivery'&&!this.swing))
      this.aim=[clamp(x,-1.72,1.72),clamp(y,-1.6,1.6)]
  }
  input(k){
    if(this.active)return this.liveInput(k)
    if(this.phase==='result'&&k===' '&&this.age>.27)return this.advance()
    if(this.phase==='change'&&k===' ')return this.prepare()
    if(!this.hitting && this.phase==='ready' && /^[1234]$/.test(k)){
      this.pitchId=Number(k)-1;this.revision++
    }
    if(k!==' '&&k!=='x')return
    if(this.phase==='ready'){
      if(this.hitting)this.deliver()
      else{this.meter=0;this.set('meter')}
    }else if(this.phase==='meter'){
      this.deliver(Math.abs(this.meter-.74))
    }else if(this.phase==='delivery'&&this.hitting&&!this.swing){
      this.swing={at:this.age,power:k==='x',aim:this.aim.slice()}
      this.revision++
    }
  }
  deliver(miss=0){
    const cpu=this.hitting,level=this.opts.level
    const pitch=pitches[cpu?Math.floor(rand(0,4)):this.pitchId]
    const mph=Math.round(pitch.speed+rand(-2,1)+(this.pitcher.arm-70)*.095)
    const err=cpu?0:(.055+miss*1.86)*(1.35-this.pitcher.arm/190)
    let x,y
    if(cpu){
      const edge= Math.random()<(this.balls===3?.15:.30)
      x=rand(-.94,.94);y=rand(-.96,.96)
      if(edge){
        const n=rand(1.08,1.62)*(Math.random()<.5?-1:1)
        if(Math.random()<.5)x=n;else y=n
      }
    }else{
      x=this.aim[0]+rand(-1,1)*err;y=this.aim[1]+rand(-1,1)*err
    }
    const wind=.86
    this.pitch={...pitch,x,y,mph,wind,travel:(cpu?[.88,.766,.647][level]:.64)*93/mph,miss}
    this.score[1-this.half].pitches++
    this.set('delivery')
  }
  pitchStep(){
    const p=this.pitch,t=clamp((this.age-p.wind)/p.travel)
    this.wind=clamp(this.age/p.wind)
    if(this.age>p.wind){
      this.ball=[mix(-.34,p.x*.284,t)+p.dx*4*t*(1-t),
        mix(1.86,1.027+p.y*.432,t)+(.09+p.dy)*4*t*(1-t),mix(-17.61,0,t)]
    }
    if(!this.hitting && !this.swing && t>.69 && !p.read){
      p.read=true
      const edge=Math.max(Math.abs(p.x),Math.abs(p.y))
      const chance=edge>1.34?.1:edge>1?.36:this.strikes===2?.95:.76
      if(Math.random()<chance)this.swing={at:p.wind+p.travel-.183,power:Math.random()<.28,aim:[0,0]}
    }
    if(t>=1)this.contact()
  }
  contact(){
    const p=this.pitch,edge=Math.max(Math.abs(p.x),Math.abs(p.y))
    const info=p.name+'  ·  '+p.mph+' MPH'
    const skill=(this.hitter.contact-70)/210
    if(this.swing){
      let timing=p.wind+p.travel-this.swing.at-.176
      const power=this.swing.power
      const aim=this.swing.aim
      let aimErr=Math.hypot(aim[0]-p.x,aim[1]-p.y)
      if(!this.hitting){
        const precision=[.34,.29,.25][this.opts.level]*(1+Math.max(0,edge-.63)*.7+p.dy*.23)
        timing=rand(-1,1)*precision
        aimErr=rand(.12,.98)+Math.max(0,edge-.65)*.81
      }
      const window=(power?.18:.24)+skill*.21+(this.hitting?(1-this.opts.level)*.038:0)
      const q=1-Math.abs(timing)*.64/window-aimErr*(power?.34:.25)+skill
      if(q>.09 && Math.abs(timing)<window && aimErr<(power?1.24:1.62)){
        this.sound('bat')
        const angle=timing*-3.98+rand(-.46,.46)+p.x*.12
        if(Math.abs(angle)>Math.PI/4||q<.21){
          if(this.strikes<2)this.strikes++
          return this.result('Foul ball',info,false)
        }
        const exit=clamp(26+q*20+(this.hitter.power-63)*.106+rand(-3.1,4.2)+(power?3:0),17,51.5)
        const elevation=rand(-7,35)+(power?6:0)+(this.hitting?(p.y-aim[1])*12:0)
        this.startPlay(angle,exit,elevation,q)
        return
      }
    }
    this.sound('mitt')
    let verdict
    if(this.swing||edge<=1){
      this.strikes++
      verdict=this.swing?'Swinging strike':'Called strike'
      if(this.hitting&&this.swing){
        const dt=this.swing.at+.176-p.wind-p.travel
        verdict=dt<-.105?'Too early':dt>.10?'Too late':'Swing & miss'
      }
      if(this.strikes===3){
        this.outs++;this.sound('cheer')
        return this.result('Strikeout',info+'  ·  '+(this.swing?'Swinging':'Looking'),true)
      }
    }else{
      this.balls++;verdict='Ball'
      if(this.balls===4){
        let runner=this.hitter
        for(let i=0;runner&&i<3;i++){
          const old=this.on[i];this.on[i]=runner;runner=old
        }
        if(runner)this.scoreRun()
        return this.result('Walk',info+(runner?'  ·  Run scores':''),true)
      }
    }
    this.result(verdict,info,false)
  }
  scoreRun(){
    const offense=this.score[this.half]
    offense.runs++;offense.byInning[this.inning-1]++
  }
  result(msg,detail,done){
    this.done=done
    this.msg=msg;this.detail=detail
    this.events.unshift({inning:this.label,name:this.hitter.name,what:msg})
    if(this.events.length>60)this.events.pop()
    this.set('result')
  }
  advance(){
    const [away,home]=this.runs
    const late=this.inning>=this.opts.innings
    if(late&&home>away&&(this.half===1||this.outs>=3))return this.set('final')
    if(this.done){
      this.score[this.half].order++
      this.balls=0;this.strikes=0
    }
    if(this.outs>=3){
      if(late&&this.half===1&&away>home)return this.set('final')
      this.half=1-this.half
      if(!this.half)this.inning++
      this.outs=0;this.on=[null,null,null];this.ball=null;this.play=null
      if(this.inning>this.opts.innings)this.on[1]=this.offense.roster[(this.score[this.half].order+8)%9]
      return this.set('change')
    }
    this.prepare()
  }
  tick(dt,keys){
    this.age+=dt;this.time+=dt
    const move=[Number(keys.has('d'))-Number(keys.has('a')),Number(keys.has('s'))-Number(keys.has('w'))]
    if(!this.active&&(move[0]||move[1])){
      this.aimAt(this.aim[0]+dt*move[0]*2.65*(this.hitting?1:-1),this.aim[1]-dt*move[1]*2.65)
    }
    if(this.phase==='meter'){
      this.meter=1-Math.abs(1-this.age*(1.13+this.opts.level*.23))
      if(this.meter<=0)this.deliver(.68)
    }else if(this.phase==='delivery')this.pitchStep()
    else if(this.active)this.liveStep(dt,keys,move)
    else if(this.phase==='result'&&this.age>(this.play?2.75:1.66))this.advance()
  }
  startPlay(angle,speed,degrees,q){
    const rad=degrees*Math.PI/180
    let vy=speed*Math.sin(rad),vx=speed*Math.cos(rad)
    const gravity=10.6,air=(vy+Math.sqrt(vy*vy+2*gravity*this.ball[1]))/gravity
    const drag=.162
    const travel=t=>vx*(1-Math.exp(-drag*t))/drag
    const distance=travel(air)
    const wall=fence(this.opts.home,angle)
    const dest=direction(angle,Math.min(wall-1,distance))
    const runners=[]
    let forced=true
    for(let i=0;i<4;i++){
      const player=i?this.on[i-1]:this.hitter
      if(!player){forced=false;continue}
      runners.push({start:i,pos:i,goal:i+1,min:forced?i+1:i,player,forced,rate:(6.78+player.speed*.025)/27.432})
    }
    runners.reverse()
    // Choose the first defender who could intercept the rolling ball or the fly.
    const roll=clamp(vx*Math.exp(-drag*air)*.72,5,26)
    const flight=t=>t<=air?travel(t):distance+roll*(1-Math.exp(-.42*(t-air)))/.42
    const range=t=>Math.min(wall-.55,flight(t))
    const elev=t=>this.play.initial+vy*t-gravity*t*t/2
    const p=this.play={runners,dest,angle,wall,flight,elev,air,range,initial:this.ball[1],speed,q,
      ground:false,outs:0,runs:0,throw:null,holder:-1,caught:false,focus:-1,queue:0,log:[],pos:[0,0],target:dest}
    this.set('live')
    this.ball=[0,p.initial,0]
    this.rankFielders()
    p.selected=p.rank[0]
    p.target=this.intercept(p.selected)
    if(!this.hitting){
      const likelyLong=distance>71||range(air+2)>88
      for(const r of runners)if(likelyLong&&r.start>0)r.goal=Math.min(4,r.start+2)
      if(distance>89)runners.at(-1).goal=2
    }
    this.sound('cheer')
  }
  reachSpeed(i){
    const player=this.defense.roster[i===0?9:i-1]
    return (5.86+player.field*.024)*(this.hitting?.97+(this.opts.level-1)*.08:1.01)
  }
  intercept(i){
    const p=this.play
    const start=Math.max(this.age,p.air-.15)
    let target=p.dest
    for(let t=start;t<start+6;t+=.12){
      target=direction(p.angle,p.range(t))
      if(gap(target,this.fielders[i])<=(t-this.age)*this.reachSpeed(i)+1)break
    }
    return target
  }
  rankFielders(){
    this.play.rank=this.fielders.map((loc,i)=>({i,eta:gap(loc,this.intercept(i))/this.reachSpeed(i)}))
      .sort((a,b)=>a.eta-b.eta).map(o=>o.i)
  }
  liveInput(k){
    const p=this.play
    if(this.hitting){
      if(k==='q'){
        do{p.focus=(p.focus+2)%(p.runners.length+1)-1}while(p.focus>=0&&(p.runners[p.focus].out||p.runners[p.focus].scored))
      }
      if(['w','s','a'].includes(k)){
        p.runners.forEach((r,i)=>{
          if(r.out||r.scored||(p.focus>=0&&p.focus!==i))return
          const next=Math.ceil(r.pos-.001)
          r.goal=clamp(k==='w'?Math.max(next,r.goal)+1:k==='s'?next:Math.floor(r.pos+.001),r.min,4)
        })
        this.spaceRunners()
      }
    }else if(/^[1234]$/.test(k)){
      p.queue=Number(k)
      if(p.holder>=0&&p.holdTime>.09)this.throwTo(p.queue)
    }else if(k==='q'&&p.holder<0&&!p.throw){
      this.rankFielders()
      p.selected=p.rank.find(i=>i!==p.selected)
      p.target=this.intercept(p.selected)
    }
    this.revision++
  }
  spaceRunners(){
    let limit=4
    for(const r of this.play.runners){
      if(r.out||r.scored)continue
      r.goal=Math.min(limit,r.goal)
      limit=r.goal===4?4:r.goal-1
    }
  }

  liveStep(dt,keys,move){
    const p=this.play,t=this.age
    p.clock=(p.clock||0)+dt
    const airborne=t<p.air&&!p.ground
    if(p.throw){
      const th=p.throw
      th.elapsed+=dt
      const f=clamp(th.elapsed/th.duration)
      const pt=between(th.start,bases[th.base],f)
      this.ball=[pt[0],1.23+f*(1-f)*th.duration*2,pt[1]]
      this.fielders[th.receiver]=toward(this.fielders[th.receiver],bases[th.base],dt*10.8)
      if(f>=1){
        p.throw=null
        this.possess(th.receiver)
        this.putout(th.base)
        if(!this.active)return
      }
    }else if(p.holder>=0){
      p.holdTime+=dt
      const pt=this.fielders[p.holder]
      this.ball=[pt[0],1.36,pt[1]]
      if(p.queue&&p.holdTime>.1)this.throwTo(p.queue)
      else if(this.hitting && p.holdTime>(.24-.047*this.opts.level)){
        const goal=this.bestThrow()
        if(goal)this.throwTo(goal)
      }
    }else{
      const travel=p.flight(t)
      const y=airborne?p.elev(t):Math.max(.108,Math.abs(Math.sin((t-p.air)*6.8))*Math.exp(-(t-p.air)*1.55)*1.68)
      if(travel>=p.wall&&!p.wallHit){
        if(airborne&&y>this.opts.home.wall){
          const tally=p.runners.length
          for(let n=0;n<tally;n++)this.scoreRun()
          this.score[this.half].hits++
          this.on=[null,null,null];this.sound('cheer')
          p.homer=true
          return this.result(tally===4?'Grand slam!':'Home run!',Math.round(travel/.3048)+' FT to wall  ·  '+tally+' R  ·  '+Math.round(p.speed*2.237)+' MPH',true)
        }
        p.wallHit=true;p.ground=true
      }
      p.pos=direction(p.angle,p.range(t))
      this.ball=[p.pos[0],p.wallHit?.16:y,p.pos[1]]
      if(!airborne)p.ground=true
      const i=p.selected
      if(p.clock>.13){p.target=this.intercept(i);p.clock=0}
      const arrive=gap(this.fielders[i],p.pos)
      const manual=!this.hitting&&(move[0]||move[1])
      const target=manual?[this.fielders[i][0]+move[0],this.fielders[i][1]+move[1]]:p.target
      const assisted=this.hitting||keys.has(' ')||t>8
      if(t>(this.hitting?.35:.26)&&(manual||assisted)){
        this.fielders[i]=toward(this.fielders[i],target,dt*this.reachSpeed(i))
      }
      if(!this.hitting&&t>8&&t<8.25){
        this.rankFielders();p.selected=p.rank[0]
      }
      for(let j=0;j<9;j++){
        if(j===i)continue
        if([1,2,3,4,5].includes(j)){
          const target=[0,0,1,2,3,2][j]
          if(j===5&&i!==3)continue
          this.fielders[j]=toward(this.fielders[j],bases[target],dt*7)
        }else if(j>=6)this.fielders[j]=toward(this.fielders[j],p.target,dt*3.9)
      }
      if(t>.28&&(arrive<(manual?2.16:1.75)&&this.ball[1]<2.24||t>18)){
        if(t>18)this.fielders[i]=p.pos.slice()
        this.possess(i)
        if(!p.ground){
          p.caught=true;p.log.push('Fly out');this.outs++;p.outs++
          for(const r of p.runners){
            if(r.start===0)r.out=true
            else{
              r.pos=r.goal=r.min=r.start;r.forced=false
              if(!this.hitting&&r.start===3&&gap(p.pos,bases[4])>77)r.goal=4
            }
          }
          if(this.outs>=3){p.runs=0;return this.endPlay()}
        }
      }
    }
    // Runners hold near their base on a potential catch, then commit after the bounce.
    this.spaceRunners()
    let cap=4,moving=false
    for(const r of p.runners){
      if(r.out||r.scored)continue
      const standby=r.start>0&&!p.ground&&!p.caught&&p.air>1.16&&this.outs<2
      const goal=Math.min(cap,standby?Math.min(r.goal,r.start+.24):r.goal)
      const old=r.pos
      r.pos+=clamp(goal-r.pos,-r.rate*dt,r.rate*dt)
      if(!standby&&r.pos>old&&r.pos>=r.min)r.forced=false
      if(Math.abs(r.pos-r.goal)>.001)moving=true
      if(r.pos>=4){
        r.scored=true;p.runs++;p.lastRun=t;this.revision++
      }else cap=Math.max(0,r.pos-.15)
    }
    if(p.holder>=0&&!p.throw){
      for(let base=1;base<=4;base++){
        if(gap(this.fielders[p.holder],bases[base])<.63){
          this.putout(base)
          if(!this.active)return
        }
      }
      if(!moving&&p.holdTime>(p.caught?1.38:.46))return this.endPlay()
      if(!this.hitting&&p.holdTime>2.6&&moving){
        const goal=this.bestThrow()
        if(goal)this.throwTo(goal)
      }
    }
    if(t>34){
      p.runners.forEach(r=>{if(!r.out&&!r.scored){r.pos=r.goal;if(r.goal===4){r.scored=true;p.runs++}}})
      this.endPlay()
    }
  }
  possess(i){
    const p=this.play
    p.holder=p.selected=i;p.holdTime=0;this.revision++;this.sound('mitt')
  }
  throwTime(base){
    const i=this.play.holder
    const speed=26+this.defense.roster[i===0?9:i-1].arm*.112
    return .12+gap(this.fielders[i],bases[base])/speed
  }
  bestThrow(){
    const p=this.play
    let best=-100,target
    for(const r of p.runners){
      if(r.out||r.scored||Math.abs(r.goal-r.pos)<.001)continue
      const b=r.goal>r.pos?Math.floor(r.pos)+1:r.goal
      if(b<1||b>4||gap(this.fielders[p.holder],bases[b])<.65)continue
      const lead=Math.abs(b-r.pos)/r.rate-this.throwTime(b)
      const score=lead+(lead>0?5:0)+b*.18+(r.forced?.22:0)
      if(score>best){best=score;target=b}
    }
    return target
  }
  throwTo(base){
    const p=this.play,i=p.holder
    p.queue=0
    const start=this.fielders[i].slice(),target=bases[base]
    if(gap(start,target)<.65){this.putout(base);return}
    let receiver=this.fielders.map((loc,k)=>({k,d:gap(loc,target)})).filter(o=>o.k!==i).sort((a,b)=>a.d-b.d)[0]
    if(gap(start,target)<receiver.d && gap(start,target)<11)receiver={k:i,d:gap(start,target)}
    const duration=Math.max(this.throwTime(base),receiver.d/10.6)
    p.throw={base,start,duration,elapsed:0,receiver:receiver.k,from:i}
    p.holder=-1;p.selected=receiver.k
    this.revision++
  }
  putout(base){
    const p=this.play
    const r=p.runners.find(r=>{
      if(r.out||r.scored||r.pos===r.goal)return false
      const force=r.forced&&base===r.min&&r.pos<base
      const aboutToArrive=(base-r.pos)*(r.goal-r.pos)>0&&Math.abs(base-r.pos)<.092
      return force||aboutToArrive
    })
    if(!r)return
    const force=r.forced&&base===r.min
    r.out=true;p.outs++;this.outs++
    p.log.push((force?'Force at ':'Tag at ')+atBase[base])
    for(const other of p.runners)if(other.start>r.start){
      other.forced=false;other.min=other.start
    }
    this.revision++
    if(this.outs===3){
      if(force)p.runs=0
      this.endPlay()
    }
  }
  endPlay(){
    const p=this.play
    this.on=[null,null,null]
    for(const r of p.runners){
      if(r.scored||r.out)continue
      const b=Math.round(r.pos)
      if(b>=1&&b<=3)this.on[b-1]=r.player
    }
    for(let n=0;n<p.runs;n++)this.scoreRun()
    const hitter=p.runners.at(-1)
    const safe=!hitter.out && (!p.outs||hitter.pos>=2)
    if(safe)this.score[this.half].hits++
    const msg=p.outs>1?(p.outs===3?'Triple play!':'Double play!'):p.log[0]||['Safe','Single','Double','Triple','Inside the park!'][Math.round(hitter.pos)]
    this.result(msg,(p.runs?p.runs+' run'+(p.runs===1?'':'s')+' scored  ·  ':'')+Math.round(p.speed*2.237)+' MPH off the bat',true)
  }
}
export {atBase,names}
