import {winEstimate,plateOdds} from './game-panels.js'
import {pitchingBook,enterPitcher,leadChange} from './pitching-decisions.js'
import {beforeCall,eligible,decide,batterChallenges} from './review.js'
import {wallReach,overWall,throwFault,coverage,closeOn,supportThrow,receiveStep} from './defense.js'
import {wallPanel} from './data/parks.js'
import {lanePoint,livePoint,runnerPosition,bendAt,readGrounder,releaseRead,runEstimate,slideTiming} from './basepaths.js'
import {tagAttempt} from './tag.js'
import {foulLimit,avoidCollision,landmark,updateConfidence} from './plays.js'
import {contactPoint} from './ball-contact.js'
import {enterShowcase,countAppearance,scoreTarget} from './showcase.js'
import {resultTime,plateTime,runThroughFirst} from './finish.js'
import {battedBall,foulContact,conditions,trajectory,landing,homerPosition} from './flight.js'
import {coverPlate,smooth,ballRadius,carom,crossesGlove,catchable,diveExtension,gatherTime,throwSetup,throwPath,thrownBall} from './fielding.js'
import {pitchBreak,planSwing,impactTime,batPhase,breakChance,barrelContact,barrelStrike} from './batting.js'
import {bases,positions,names} from './ground.js'
import {direction} from './ground.js'
import {fence} from './data/teams.js'
import {release,moundHeight,releaseFor} from './pitching.js'
import {rosterFor} from './rosters.js'
import {arrange,defensiveSlot} from './lineup.js'

import {newStatLine,recordResult} from './franchise-stats.js'
import {gamePressure,tippedPitch} from './scouting.js'
import {battingPlan,leadDistance,pitchPlan,stealChance,repertoire,manageCPU,adjustChallenge,jump,handlingError,loosePitch,tunnelDeception} from './strategy.js'
import {startDash,dashStep,breakOnSteal} from './running-game.js'
export {pitches} from './strategy.js'
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
export const mix=(a,b,t)=>a+(b-a)*t
const rand=(low,high)=>mix(low,high,Math.random())
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
const toward=(p,q,step)=>between(p,q,Math.min(1,step/Math.max(.0001,gap(p,q))))
const atBase=['','1B','2B','3B','Home']
export {runnerPosition}
const clock=()=>({runs:0,hits:0,errors:0,order:0,pitches:0,stint:0,byInning:[]})
export const alignments=['Standard','Infield in','Guard lines','Deep','Pull side','Opposite field','Double play','Bunt defense','Shallow outfield']
function matchTeam(t,franchise,card){
  const players=arrange(rosterFor(t),card)
  const roster=(franchise?t.roster:players.slice(0,10)).map(person=>({...person}))
  const reserves=(franchise&&t.reserves?t.reserves:players.slice(10)).map(p=>({...p}))
  const used=new Set()
  for(const person of [...roster,...reserves]){
    while(used.has(person.number))person.number=(person.number+1)%100
    used.add(person.number)
  }
  return {...t,roster,order:card?.order.slice()??t.order?.slice(),bench:franchise?reserves.filter(p=>!p.relief):reserves.slice(0,3),pen:franchise?reserves.filter(p=>p.relief):reserves.slice(3,6)}
}

export class Game {
  constructor(opts,sound,cards){
    this.opts=opts
    this.teams=[opts.away,opts.home].map((t,i)=>matchTeam({...t,kit:i?opts.homeKit:opts.awayKit},opts.franchise||opts.universe||opts.mode?.squads||opts.mode?.kind==='path',cards?.get(t.id)));this.sound=sound
    this.stats=new Map()
    if(opts.universe)this.pitchingBook=pitchingBook()
    this.players=this.teams.map(t=>[...t.roster,...t.bench,...t.pen])
    this.drill={pitches:0,success:0}
    this.alignment=0;this.shift=alignments[0]
    this.cameraId={}
    this.score=[clock(),clock()]
    this.half=opts.practice==='pitch'?1-opts.user:opts.practice==='bat'?opts.user:0;this.inning=1;this.outs=0
    this.balls=0;this.strikes=0;this.on=[null,null,null]
    this.aim=[0,0];this.pitchId=0
    this.reviews=2;this.cpuReviews=2
    this.plateChief=(opts.home.index*7+opts.away.index*11+(opts.time||0))%5
    this.wet=0;this.heat=[];this.bullpen={};this.time=0;this.events=[];this.atBats=[];this.revision=0
    if(this.path?.role==='closer'){
      this.inning=9
      this.half=1-opts.user
      const lead=this.path.entryLead=1+this.path.round%3
      const tied=this.path.entryRuns=2+this.path.round%4
      for(const [side,line] of this.score.entries()){
        line.runs=tied+(side===opts.user?lead:0)
        line.byInning=Array(8+Number(!side&&this.half)).fill(0)
        for(let i=0;i<line.runs;i++)line.byInning[(i*3+side+this.path.round)%8]++
        line.order=3*line.byInning.length+line.runs+5
      }
    }
    enterShowcase(this)
    this.prepare()
  }
  get offense(){return this.teams[this.half]}
  get defense(){return this.teams[1-this.half]}
  get hitting(){return this.opts.watching||this.half===this.opts.user}
  get managing(){return this.opts.mode?.kind==='manager'}
  get path(){return this.opts.mode?.kind==='path'?this.opts.mode:null}
  get autoBat(){return this.managing||!this.hitting||this.opts.watching||!!this.path&&(this.path.role!=='both'||this.hitter.id!==this.path.star)}
  get autoPitch(){return this.managing||this.hitting||this.path?.role==='field'}
  get autoField(){return this.managing||this.hitting||!!this.path&&this.play?.selected!==this.path.lock}
  get hitter(){return this.offense.roster[this.score[this.half].order%9]}
  get pitcher(){return this.defense.roster[9]}
  get energy(){
    const staff=this.score[1-this.half]
    return Math.max(0,100-staff.stint*(this.pitcher.relief?3.25:1.12)-(staff.exposure||0))
  }
  get zoneName(){return ['True','High','Wide','Tight','Low'][this.plateChief]||'True'}
  get canReview(){return eligible(this)}
  reviewPitch(){return decide(this)}
  visit(plan){
    if(!this.canSub||this.hitting||this.opts.practice||(this.visits??3)<=0||!['command','rest','pen'].includes(plan))return
    this.visits=(this.visits??3)-1
    const staff=this.score[this.opts.user]
    if(plan==='command')this.confidence=Math.min(94,Math.max(66,this.confidence+12))
    if(plan==='rest')staff.exposure=Math.max(-Math.min(staff.stint,5), (staff.exposure||0)-5)
    if(plan==='pen'&&this.warmingArm)this.bullpen[this.warmingArm]=Math.min(1,this.readiness(this.warmingArm)+.46)
    this.moundVisit=true;staff.traffic=0;this.set('visit')
  }
  get confidence(){return this.score[1-this.half].confidence??64}
  set confidence(value){this.score[1-this.half].confidence=value}
  get arsenal(){return repertoire(this.pitcher)}
  get stealBase(){return this.on[1]&&!this.on[2]?2:this.on[0]&&!this.on[1]?1:0}
  get cage(){return !!this.opts.onlineDerby||this.opts.practice==='bat'&&!this.opts.pro&&!this.opts.tutorial}
  get canSub(){return !this.path&&!this.opts.watching&&!this.opts.multiplayer&&this.phase==='ready'&&!this.cage&&!this.opts.pro}
  stat(player){
    if(!this.stats.has(player.id))this.stats.set(player.id,newStatLine())
    return this.stats.get(player.id)
  }
  readiness(id){
    return this.bullpen?.[id]??0
  }
  substitute(index){
    if(!this.canSub)return false
    const {roster,bench,pen}=this.teams[this.opts.user]
    const list=this.hitting?bench:pen
    if(!list[index])return false
    const replacement=list.splice(index,1)[0]
    if(this.hitting)roster[this.score[this.half].order%9]=replacement
    else {
      this.score[this.opts.user].stint=0;this.score[this.opts.user].exposure=0;this.confidence=64
      this.score[this.opts.user].cold=1-this.readiness(replacement.id)
      if(this.warmingArm===replacement.id)this.warmingArm=null
      roster[9]={...replacement,relief:true}
    }
    this.events.unshift({name:replacement.name,inning:this.label,what:this.hitting?'Pinch hitter':'New pitcher'})
    this.age=0;this.revision++
    return true
  }
  setDefense(alignment,offsets={}){
    if(this.phase!=='ready'||this.hitting||this.opts.multiplayer||!Number.isInteger(alignment)||!alignments[alignment])return false
    this.alignment=alignment
    this.shading={}
    for(let i=2;i<=8;i++){
      const [x,z]=offsets[i]||[0,0]
      const limit=i<6?4:9
      this.shading[i]=[x,z].map(n=>Number.isFinite(n)?clamp(n,-limit,limit):0)
    }
    this.positionDefense();this.revision++
    return true
  }
  positionDefense(){
    this.fielders=positions.map(p=>p.slice())
    const tight=this.on[2]&&this.outs<2&&this.inning>=this.opts.innings&&Math.abs(this.runs[1]-this.runs[0])<=1
    const alignment=this.hitting?(tight&&!this.opts.practice&&!this.opts.multiplayer?1:0):this.alignment
    this.shift=alignments[alignment]
    // Give the CPU a shallow spray chart of balls put in play by this hitter.
    const sample=(this.contactHistory?.[this.hitter.id]||[])
    const handed=this.hitter.bats==='L'?1:-1
    const scout=this.hitter.spray,weight=Math.min(14,(scout?.n||0)/4)
    const pull=clamp((handed*.29+sample.reduce((sum,a)=>sum+a,0)+weight*(scout?.pull||0))/(sample.length+2+weight),-.45,.45)
    const turnTwo=this.on[0]&&this.outs<2&&!tight
    const protectPlate=this.on[2]&&this.outs<2&&this.inning>=this.opts.innings-1&&Math.abs(this.runs[0]-this.runs[1])<2
    const guardLines=this.inning>=this.opts.innings-1&&this.runs[1-this.half]-this.runs[this.half]===1
    const buntThreat=this.hitter.speed>80&&this.hitter.power<70&&this.strikes<2&&this.outs<2
    for(let i=2;i<=8;i++){
      const f=this.fielders[i]
      if(this.hitting&&!this.opts.multiplayer&&!this.opts.practice){
        f[0]+=pull*(i>=6?11:i===3||i===5?4.5:1.3)
        if(i>=6)f[1]-=clamp((this.hitter.power-70)*.13,-2.5,3.5)+(guardLines?2.2:0)+(scout?.n>=12?clamp((scout.deep-.32)*6,-1.8,2.2):0)
        if(i>=6&&protectPlate&&!guardLines)f[1]+=clamp(3.8-(this.hitter.power-65)*.08,1,4.5)
        if(i===6||i===8){
          // Leave a little more room to cut off a double in the gap
          // on the pull side when the runner on first can score.
          const side=i===6?-1:1
          if(this.on[0]&&this.outs===2&&pull*side>.11)f[0]-=side*1.65
        }
        if(guardLines&&[2,4,6,8].includes(i))f[0]+=Math.sign(f[0])*(i>=6?3.7:.85)
        if(turnTwo&&(i===3||i===5)){
          f[0]=mix(f[0],0,.22)
          f[1]+=1.6
        }
        if(i===2&&this.on[0]&&!this.on[1]&&!tight){
          f[0]=mix(f[0],bases[1][0],.78)
          f[1]=mix(f[1],bases[1][1],.7)
        }
        if(i===4&&buntThreat&&!tight)f[1]+=2.4
      }
      if(alignment===1&&i<=5)f[1]+=6
      if(alignment===2&&[2,4,6,8].includes(i))f[0]+=Math.sign(f[0])*(i<=5?2:10)
      if(alignment===3)f[1]-=i>5?10:3
      if(alignment===4||alignment===5)f[0]+=handed*(alignment===4?1:-1)*(i>5?8:i===3||i===5?4:1)
      if(alignment===6&&(i===3||i===5)){f[0]*=.58;f[1]-=2}
      if(alignment===7&&(i===2||i===4)){f[0]*=.72;f[1]+=6}
      if(alignment===8&&i>=6)f[1]+=12
      if(!this.hitting&&!this.opts.multiplayer&&(this.shading?.[i]||alignment>=4)){
        const [side,depth]=this.shading?.[i]||[0,0]
        f[1]-=depth
        const edge=-f[1]-1
        f[0]=clamp(f[0]+side,-edge,edge)
      }
    }
  }
  get runs(){return this.score.map(a=>a.runs)}
  get active(){return this.phase==='live'}
  get label(){return (this.half?'Bottom ':'Top ')+this.inning}
  set(phase){
    this.phase=phase;this.age=0;this.revision++
  }
  prepare(){
    this.moundVisit=false;this.deception=false;this.decision=this.reviewResult=null
    this.rainDelay=false
    this.score[this.half].byInning[this.inning-1]??=0
    this.pitch=null;this.ball=null;this.play=null;this.aim=[0,0]
    this.swing=null;this.wind=0;this.msg='';this.detail=''
    this.steal=0;this.stealResult='';this.feedback=null
    this.orderCall=''
    this.autoDelay=this.managing?5:this.cage&&this.drill.pitches?.98:this.balls+this.strikes===0?2.9:2.1
    this.checkedSwing=null;this.impact=null;this.appeal='';this.doubleSteal=false
    this.walkoff=false;this.winningRunner=null;this.escape='';this.pickoffOut=false;this.walkRun=false;this.stealAt=null
    this.lead=this.opts.multiplayer||this.hitting?2.7:2.2+Math.random()*3.4
    if(!this.opts.multiplayer)manageCPU(this)
    this.positionDefense()
    this.set('ready')
  }
  aimAt(x,y){
    if(this.phase==='ready'||this.phase==='meter'||(this.hitting&&this.phase==='delivery'&&!this.swing))
      this.aim=[clamp(x,this.hitting?-1.72:-3.14,this.hitting?1.72:3.14),clamp(y,-1.6,1.6)]
  }
  input(k){
    if(this.managing&&this.phase==='ready'){
      if(this.hitting&&['b','c'].includes(k)){
        this.orderCall=k;this.revision++;return
      }
      if(!this.hitting&&/^[1234]$/.test(k))this.orderCall=k
      if(k===' ')return this.deliver()
    }
    if(this.managing&&['delivery','live'].includes(this.phase))return
    if(this.path){
      if(this.active&&(this.hitting?this.autoBat:this.autoField||k==='q'))return
      if(['ready','delivery'].includes(this.phase)&&(this.hitting?this.autoBat:this.autoPitch))return
    }
    if(this.active){
      if(this.cage)return
      if(this.play.dash){
        const p=this.play
        if(p.dash.pickoff&&this.hitting&&k==='a')p.dash.reaction=0
        // Reward an early manual call for the bag with a quicker transfer.
        if(!this.hitting&&!p.dash.pickoff&&Number(k)===p.dash.to&&p.throw&&this.age<.29&&!p.expedited){
          const th=p.throw,cover=gap(this.fielders[th.receiver],th.destination)/this.reachSpeed(th.receiver)
          const saved=clamp(th.duration-th.elapsed-cover,0,.13)
          p.expedited=true;th.setup-=saved;th.duration-=saved;p.delivery.setup=th.setup
          this.revision++
        }
        return
      }
      return this.liveInput(k)
    }
    if(this.hitting&&this.phase==='delivery'&&k==='c'&&this.swing&&!this.swing.bunt){
      const sweep=batPhase(this.swing,this.age)
      this.appeal=sweep<.288+(this.plateChief-2)*.006?'Held up':'Went around'
      this.appealBase=this.hitter.bats==='L'?'3B':'1B'
      this.checkedSwing={...this.swing,until:this.age}
      this.swing=null
      this.revision++;return
    }
    if(this.phase==='ready'&&this.stealBase){
      if(this.hitting&&k==='d'&&this.on[0]&&this.on[1]&&!this.on[2]){
        this.doubleSteal=!this.doubleSteal;this.stealAt=.55;this.steal=this.doubleSteal?2:0;this.revision++;return
      }
      if(this.hitting&&(k==='z'||k==='c')){
        this.lead=clamp(this.lead+(k==='c'?.75:-.75),.45,5.7);this.revision++;return
      }
      if(!this.hitting&&k==='q'){this.deception=!this.deception;this.revision++;return}
      if(!this.hitting&&k==='k')return startDash(this,this.stealBase,true)
    }
    if(this.phase==='visit'&&k===' ')return this.prepare()
    if(this.phase==='result'&&k===' '&&this.age>.27)return this.advance()
    if(this.phase==='change'&&!this.opts.multiplayer&&k===' ')return this.prepare()
    if(!this.hitting&&this.phase==='ready'&&k==='f'){
      this.shading=null;this.alignment=(this.alignment+1)%(this.opts.multiplayer?4:alignments.length);this.positionDefense();this.revision++;return
    }
    if(this.hitting&&k==='e'&&(this.phase==='ready'||this.phase==='delivery'&&this.age<this.pitch.wind)){
      this.doubleSteal=false;this.steal=this.steal?0:this.stealBase;this.stealAt=this.phase==='delivery'?Math.max(.55,this.age+.18):.55;this.revision++;return
    }
    if(!this.hitting && this.phase==='ready' && /^[1234]$/.test(k)){
      this.pitchId=Number(k)-1;this.revision++
    }
    if(![' ','x','b'].includes(k))return
    if(this.phase==='ready'){
      if(!this.hitting&&k===' '){this.meter=0;this.set('meter')}
    }else if(this.phase==='meter'){
      if(!this.hitting&&k===' ')this.deliver(Math.abs(this.meter-.74))
    }else if(this.phase==='delivery'&&this.hitting&&!this.swing&&!this.checkedSwing){
      this.swing=planSwing(this.pitch,this.age,this.aim,k==='x',k==='b')
      this.revision++
    }
  }
  deliver(miss=0){
    if(this.pitchingBook)enterPitcher(this.pitchingBook,1-this.half,this.pitcher.id,this.runs,this.on,this.inning)
    const cpu=this.autoPitch,level=this.opts.level
    const plan=cpu&&!this.opts.derby?pitchPlan(this):null
    if(this.managing&&!this.hitting&&this.orderCall)plan.pitch=this.arsenal[this.pitchId]
    const pitch=this.opts.derby?{name:'Fastball',speed:76,dx:0,dy:0}:plan?.pitch??this.arsenal[this.pitchId]
    const fatigue=this.opts.practice||this.opts.derby?0:smooth((64-this.energy)/64)
    const traffic=this.on.filter(Boolean).length
    const deepCount=this.balls+this.strikes>=4
    const strain=gamePressure(this)
    const stress=fatigue*(1+.12*traffic+(deepCount?.1:0))+strain*(.19+.13*fatigue)
    const grip=(this.wet||0)*.065+stress*clamp(Math.hypot(pitch.dx??0,pitch.dy??0),0,.6)*.18
    const staff=this.score[1-this.half]
    const cold=(staff.cold||0)*clamp(1-staff.stint/6)
    const mph=this.opts.derby?76:Math.round(pitch.speed-cold*2.6+rand(-2,1)+(this.pitcher.arm-70)*.095-stress*5.2)
    const nerves=(64-this.confidence)/100
    const err=cpu?0:(.055+cold*.215+miss*1.86+stress*.44+grip+Math.max(0,nerves)*.55)*(1.35-this.pitcher.arm/190)
    let x,y
    if(cpu){
      const edge= Math.random()<(this.balls===3?.15:this.strikes===2?.41:.30)+stress*.15+nerves*.28
      x=rand(-.94,.94);y=rand(-.96,.96)
      if(plan&&!this.opts.practice){
        const focus=plan.behind?.12:plan.finish?.43:.29
        x=mix(x,plan.zone*.81,focus)
        y=mix(y,plan.low?-.78:.63,focus)
      }
      if(edge){
        const n=rand(1.08,1.62)*(Math.random()<.5?-1:1)
        if(plan?.finish&&plan.low)y=-Math.abs(n)
        else if(plan?.elevate)y=Math.abs(n)
        else if(Math.random()<.5)x=n;else y=n
      }
    }else{
      x=this.aim[0]+rand(-1,1)*err;y=this.aim[1]+rand(-1,1)*err
    }
    const drift=stress*.30+grip+Math.max(0,nerves)*.22+cold*.15
    if(cpu&&drift&&!this.opts.derby&&!this.opts.practice){
      x+=rand(-1,1)*drift
      y+=rand(-.76,1)*drift+.055*fatigue
    }
    if(!this.hitting&&this.stealBase&&Math.random()<stealChance(this)){
      this.steal=this.stealBase
      if(this.steal===2&&this.on[0]?.speed>=73&&!this.on[2])this.doubleSteal=Math.random()<.52
    }
    if(this.opts.tutorial&&this.opts.lesson===0||this.opts.derby){x=0;y=0}
    if(this.opts.derby)this.pitchId=0
    const wind=.115*fatigue+(this.on.some(Boolean)?.89:1.12)+({'High kick':.11,'Slide step':-.14,'Rock back':.06,'Overhead':.13,'Compact':-.09}[this.pitcher.pitchingStyle]||0)
    this.stat(this.pitcher).pitches++
    const side=this.pitcher.throws==='L'?-1:1
    const hand=releaseFor(this.pitcher.armSlot)
    const origin=[positions[0][0]+hand[0]*side,moundHeight+hand[1],positions[0][1]+hand[2]]
    this.pitch={...pitch,origin,fatigue,stretch:this.on.some(Boolean),side,dx:pitch.dx*side,lateBreak:this.opts.derby?0:(pitch.lateBreak||0)*(1-fatigue*.47),x,y,mph,wind,travel:this.opts.derby?.995:(cpu?[.88,.766,.647][level]:.64)*93/mph,miss}
    const hot=this.opts.time===1&&['desert','tropical','island','bayou','badlands'].includes(this.opts.home.biome)
    if(!this.opts.practice&&!this.opts.derby){
      staff.exposure=(staff.exposure||0)+(hot?.16:0)+(this.wet||0)*.11+(deepCount?.2:0)+traffic*.038
    }
    this.score[1-this.half].pitches++;this.score[1-this.half].stint++
    this.pitch.tell=tippedPitch(this,pitch)
    this.winBefore=this.opts.practice||this.opts.multiplayer?null:winEstimate(this)
    this.set('delivery')
  }
  hitsBatter(){return !!contactPoint(this)}
  // The renderer can sample between physics steps without advancing play.
  pitchPosition(t){
    const p=this.pitch,[dx,dy]=pitchBreak(p,t)
    return [mix(p.origin?.[0]??positions[0][0]+release[0]*p.side,p.x*.284,t)+dx,
      mix(p.origin?.[1]??moundHeight+release[1],1.027+p.y*.432,t)+.36*t*(1-t)+dy,
      mix(p.origin?.[2]??positions[0][1]+release[2],0,t)]
  }
  pitchStep(){
    const p=this.pitch,t=clamp((this.age-p.wind)/p.travel)
    this.wind=clamp(this.age/p.wind)
    if(this.age>p.wind)this.ball=this.pitchPosition(t)
    if(!this.opts.multiplayer&&this.autoBat && !this.swing && t>.49 && !p.read){
      p.read=true
      const edge=Math.max(Math.abs(p.x),Math.abs(p.y))
      const seen=this.heat.slice(-6).filter(q=>q.pitcherId===this.pitcher.id&&q.type===p.name&&Math.hypot(q.x-p.x,q.y-p.y)<.44).length
      const plan=battingPlan(this,edge,seen)
      const protect=this.strikes===2
      const take=this.balls===3&&!this.strikes
      const {chance}=plan
      if(!this.hitsBatter()&&this.orderCall!=='c'&&(this.orderCall==='b'||Math.random()<chance)){
        // Commit to a real swing before contact, including the CPU's misses.
        const pressure=(1+Math.max(0,edge-.63)*.58+p.dy*.27)*(1-Math.min(.22,seen*.058))
        const read=Math.random()<clamp(.42+(this.hitter.contact-70)*.007+.085*this.opts.level+.055*seen,.3,.81)
        const error=rand(-1,1)*(read?[.086,.068,.056]:[.157,.149,.13])[this.opts.level]*pressure
        const sequence=this.heat.at(-1)
        // Pitches that share their early path and separate late are harder to read.
        const tunnel=sequence?.pitcherId===this.pitcher.id&&sequence.id===this.hitter.id?
          tunnelDeception(sequence,p):0
        const spread=(read?.37:.96)*pressure*(1+tunnel*.21)*plan.spread
        const aim=[p.x+rand(-spread,spread),p.y+rand(-spread,spread)-(read?.08:0)-plan.lift]
        const squeeze=this.orderCall==='b'||!this.opts.practice&&this.on[2]&&this.outs<2&&!protect&&!take&&edge<.83&&
          this.inning>=this.opts.innings-1&&Math.abs(this.runs[1]-this.runs[0])<=1&&this.hitter.power<75&&Math.random()<.17
        const at=Math.max(this.age,p.wind+p.travel-impactTime-error)
        this.swing=planSwing(p,at,aim,!squeeze&&Math.random()<plan.power,!!squeeze)
      }
    }
    if(this.swing&&!this.swing.sounded&&!this.swing.bunt&&this.age>=this.swing.at+this.swing.duration*.42){
      this.sound('swoosh');this.swing.sounded=true
    }
    if(!this.swing&&this.appeal!=='Went around'&&t>.937){
      const point=contactPoint(this)
      if(point){
        const crossing=p.wind+p.travel*(1+point[2]/17.22)
        if(this.age<crossing){if(t>=1)this.ball[2]=(this.age-p.wind-p.travel)*17.22/p.travel;return}
        this.ball=this.impact=point
        return this.awardFirst('Hit by pitch',p.name+' · '+p.mph+' MPH')
      }
    }
    if(t>=1)this.contact()
  }
  finishPitch(msg,info,done){
    if(this.steal&&this.on[this.steal-1]&&this.outs<3)return startDash(this,this.steal,false,msg,info,done)
    loosePitch(this,Math.max(Math.abs(this.pitch.x),Math.abs(this.pitch.y)))
    this.result(msg,info,done)
  }
  awardFirst(msg,info){
    let runner=this.hitter
    for(let i=0;runner&&i<3;i++){
      const old=this.on[i];this.on[i]=runner;runner=old
    }
    this.walkRun=!!runner
    if(runner){this.stat(runner).r++;this.scoreRun(runner)}
    return this.result(msg,info+(runner?'  ·  Run scores':''),true)
  }
  contact(){
    const p=this.pitch,edge=Math.max(Math.abs(p.x),Math.abs(p.y))
    const info=p.name+'  ·  '+p.mph+' MPH'
    const impact=!this.swing&&this.appeal!=='Went around'&&contactPoint(this)
    if(impact){
      this.ball=this.impact=impact
      return this.awardFirst('Hit by pitch',info)
    }
    const skill=(this.hitter.contact-70)/210
    if(this.swing){
      const timing=p.wind+p.travel-this.swing.at-impactTime
      if(!this.opts.practice&&!this.cage&&!this.swing.bunt&&timing<-.045&&timing>-.115&&edge<1.19&&
         Math.random()<(110-this.defender(1).field)*.00027){
        this.score[1-this.half].errors++
        this.sound('mitt')
        return this.awardFirst('Catcher interference',info+' · E2 · First base awarded')
      }
      const power=this.swing.power
      const aim=this.swing.aim
      let aimErr=Math.hypot(aim[0]-p.x,aim[1]-p.y)
      if(this.swing.bunt){
        if(this.swing.onPlane&&this.swing.inTime){
          this.sound('bat',{quality:.15})
          if(aimErr<.88||Math.random()>.35){
            this.feedback={label:this.on[2]&&this.outs<2?'Safety squeeze':'Bunt',timing:0}
            return this.startPlay(clamp(aim[0]*.66+rand(-.18,.18),-.74,.74),rand(8.2,14.5),rand(-12,4),.22)
          }
          if(++this.strikes>=3){this.outs++;return this.result('Strikeout',info+' · Foul bunt',true)}
          return this.result('Foul bunt',info,false)
        }
        aimErr=3
      }
      const window=(power?.123:.151)+skill*.145+(this.hitting?(1-this.opts.level)*.018:0)
      const q=1-Math.abs(timing)*(this.opts.derby?.53:.64)/window-aimErr*(power?.34:.25)+skill
      if(this.hitting)this.feedback={timing,offset:[p.x-aim[0],p.y-aim[1]],label:timing>.067?'Early':timing<-.046?'Late':aimErr>1.2?'Off center':q>.84?'Squared up':'On time'}
      const impact=this.opts.derby?barrelContact(this.hitter,p.x,aim[0],timing):barrelStrike(this.hitter,p,aim,timing,power)
      if(this.swing.inTime && q>.09 && Math.abs(timing)<window && this.swing.onPlane && impact.contact!==false){
        this.sound('bat',{quality:q,x:this.pitch.x*6})
        const pull=this.hitter.bats==='L'?1:-1
        // Let an outside pitch travel. Inside contact needs the barrel out front.
        const location=clamp(p.x*pull,-1.3,1.3)
        const spread=.46-.125*clamp(q)
        const angle=rand(-spread,spread)+(this.opts.derby?
          timing*pull*5.15+p.x*(location<0?.245:.18):impact.spray)
        if(!this.opts.derby&&q>.24&&Math.abs(angle)>Math.PI/4&&Math.abs(angle)<1.6){
          const pop=Math.abs(angle)>1.16
          const under=clamp(p.y-aim[1],-.45,.55)
          const spray=pop?Math.sign(angle)*clamp(1.62+(Math.abs(angle)-1.16)*2.55+rand(-.21,.21),1.34,2.94):angle
          const foul=foulContact(q,spray,under,p.mph)
          return this.startPlay(spray,foul.speed,foul.elevation,q)
        }
        if(!this.cage&&q<.21&&Math.abs(angle)<.36&&edge<1.09&&this.defender(1).field>=64){
          this.sound('mitt')
          p.tipped=true
          p.tipOffset=clamp(angle*.46,-.14,.14)
          if(++this.strikes===3){this.outs++;return this.finishPitch('Strikeout',info+' · Foul tip caught',true)}
          return this.finishPitch('Foul tip',info+' · Caught',false)
        }
        if(Math.abs(angle)>Math.PI/4||q<.21){
          // Glancing contact still has a flight. It cannot turn into a
          // playable pop-up or advance a runner after the foul ruling.
          const side=Math.sign(angle)||pull
          const spray=side*clamp(Math.abs(angle),1.06,2.62)
          const foul=foulContact(q,spray,p.y-aim[1],p.mph)
          this.startPlay(spray,foul.speed,foul.elevation,q)
          this.play.deadFoul=info||'Foul ball'
          return
        }
        const glance=this.opts.derby?0:clamp(impact.distance/impact.radius)
        const {speed:exit,elevation}=battedBall(q,power,this.hitter.power,p.y-aim[1],this.opts.derby,Math.random,p.mph,glance)
        const jam=!this.opts.derby&&p.x*pull>.65&&q<.62&&p.mph>86
        const chance=jam&&!this.cage?breakChance(p.x*pull,p.mph,q):0
        const split=chance>0&&Math.random()<chance
        const speed=exit*(split?.61:jam?.84:1)*(this.opts.derby?1:1-impact.loss)
        this.startPlay(angle,speed,elevation+(this.opts.derby?0:impact.loft),q)
        if(!this.opts.derby)this.play.barrel=impact.barrel
        if(split)this.play.broken=true
        return
      }
    }
    this.sound('mitt')
    if(this.cage)return this.result(this.swing?'Swing & miss':'Taken',info,false)
    let verdict
    const chased=this.appeal==='Went around'
    const frame=clamp(((this.defender(1).field||65)-62)*.0011,0,.038)
    const bias=this.opts.practice?0:[0,.036,0,0,-.034][this.plateChief]||0
    const zone=Math.max(Math.abs(p.x)/(this.opts.practice?1:this.plateChief===2?1.042:this.plateChief===3?.97:1),Math.abs(p.y-bias))
    p.framed=!chased&&!this.swing&&zone>1&&zone<=1+frame&&Math.min(Math.abs(p.x),Math.abs(p.y))<.9
    if(!this.swing&&!this.checkedSwing&&!this.steal&&Math.abs(edge-1)<.085){
      const calledStrike=zone<=1||p.framed
      if(calledStrike&&batterChallenges(this,edge)){
        beforeCall(this,'zone',undefined,this.half)
        this.decision.automatic=true
      }else if(!this.opts.watching&&this.hitting===calledStrike)beforeCall(this,'zone')
    }
    if(this.swing||chased||zone<=1||p.framed){
      this.strikes++
      verdict=this.swing||chased?'Swinging strike':'Called strike'
      if(this.hitting&&this.swing){
        const dt=this.swing.at+impactTime-p.wind-p.travel
        verdict=dt<-.067?'Too early':dt>.046?'Too late':'Swing & miss'
      }
      if(this.strikes===3){
        if(this.swing&&p.y< -1.36&&(!this.on[0]||this.outs===2)&&!this.opts.practice){
          this.startPlay(2.52,7,-17,0)
          const play=this.play
          play.dropped=true;play.foul=false;play.ground=true;play.selected=1;play.target=this.intercept(1)
          for(const r of play.runners)if(!r.forced)r.goal=r.start
          return
        }
        this.outs++;this.sound('cheer')
        return this.finishPitch('Strikeout',info+'  ·  '+(this.swing||chased?'Swinging':'Looking'),true)
      }
    }else{
      this.balls++;verdict='Ball'
      if(this.balls===4)return this.awardFirst('Walk',info)
    }
    this.finishPitch(verdict,info,false)
  }
  get canWalkOff(){
    return !this.opts.practice&&this.half===1&&this.inning>=this.opts.innings
  }
  scoreRun(runner){
    const offense=this.score[this.half]
    if(this.canWalkOff&&offense.runs===this.score[0].runs)this.winningRunner=runner
    if(this.pitchingBook&&offense.runs===this.score[1-this.half].runs){
      leadChange(this.pitchingBook,this.half,runner,this.inning)
      this.pitchingBook.lead.play={inning:this.inning,side:this.half,runner:runner?.uid,pitcher:this.pitcher.uid,type:'Go-ahead run'}
    }
    offense.runs++;offense.byInning[this.inning-1]++
  }
  result(msg,detail,done){
    if(this.cage){
      const s=this.challenge
      if(s&&this.opts.onlineDerby){if(this.play?.homer)this.score[this.half].runs++;else if(!this.swing)s.outs++}
      if(s&&this.swing){
        s.n++
        if(this.play?.homer){s.hr++;s.best=Math.max(s.best,this.play.rangeFeet)}
        else s.outs++
      }
      this.msg=msg;this.detail=detail;this.done=false
      this.drill.pitches++
      if(this.play?.homer)this.drill.success++
      if(this.opts.weekend?.skill)scoreTarget(this)
      else if(this.opts.derby&&this.swing&&!this.play?.homer)this.detail='Out '+s.outs+' of 10'
      return this.set('result')
    }
    if(this.pitch?.mph&&!this.play?.dash?.pickoff){
      const {x,y}=this.pitch,hit=!!this.play?.hit||!!this.play?.homer
      this.heat??=[]
      this.heat.push({half:this.half,id:this.hitter.id,pitcherId:this.pitcher.id,pitcher:this.pitcher.name,type:this.pitch.name,mph:this.pitch.mph,origin:this.pitch.origin,side:this.pitch.side,dx:this.pitch.dx,dy:this.pitch.dy,lateBreak:this.pitch.lateBreak,fatigue:this.pitch.fatigue,x,y,hit,chased:!!this.swing&&!hit&&Math.max(Math.abs(x),Math.abs(y))>1,angle:hit?this.play.angle:null,
        distance:hit?this.play.rangeFeet:0})
      if(this.heat.length>500)this.heat.shift()
    }
    if(this.pitch?.blocked)detail+=' · Blocked in the dirt'
    recordResult(this,msg,done)
    updateConfidence(this,msg)
    if(this.pitch?.framed)detail+=' · Framed the edge'
    if(this.appeal)detail+=' · '+this.appealBase+' umpire · '+this.appeal
    if(this.play?.broken)detail+=' · Broken bat'
    if(this.escape)detail+=' · '+this.escape
    if(this.opts.practice){
      this.drill.pitches++
      if(this.hitting?this.play?.hit:this.swing&&!this.play||msg.includes('strike')||msg==='Strikeout')this.drill.success++
    }
    if(this.stealResult)detail+=' · '+this.stealResult
    this.done=done
    this.msg=msg;this.detail=detail
    this.walkoff=this.canWalkOff&&this.runs[1]>this.runs[0]
    if(done&&!this.opts.practice){
      const line=this.stat(this.hitter),career=this.careers?.[this.hitter.id]
      if(this.play?.homer&&career&&!career.hr&&line.hr===1&&career.ab+line.ab<=130)this.play.firstHomer=true
      const staff=this.score[1-this.half]
      const reaches=this.play?.hit||msg==='Walk'||msg==='Hit by pitch'
      staff.traffic=reaches?(staff.traffic||0)+1:0
      if(staff.traffic>=3&&!this.walkoff&&!this.play?.homer&&!this.play?.insideHomer&&staff.visited!==this.pitcher.id){
        this.moundVisit=true;staff.visited=this.pitcher.id
      }
    }
    if(this.walkoff&&!this.play?.homer)this.sound('cheer')
    if(done){
      this.atBats??=[]
      const p=this.play
      const what=p?.hit&&!p.homer?['Safe','Single','Double','Triple','Inside the park!'][p.hitBases??Math.round(p.runners.at(-1).pos)]||msg:msg
      if(this.pitchingBook)this.pitchingBook.lastPlay={inning:this.inning,side:this.half,batter:this.hitter.uid,pitcher:this.pitcher.uid,type:what,angle:(p?.angle||0)*180/Math.PI,feet:p?.rangeFeet}
      if(this.opts.universe&&!this.opts.affiliateLevel){
        const d=p?.homer?4:p?.hit?Math.max(1,Math.min(4,p.hitBases??Math.round(p.runners.at(-1).pos))):0
        ;(this.liveDuels??=[]).push([this.hitter.uid,this.pitcher.uid,d])
      }
      if(this.opts.universe&&(p?.hit||p?.homer)){
        const bases=p.homer?4:Math.max(1,Math.min(4,p.hitBases??Math.round(p.runners.at(-1).pos)))
        ;(this.archiveHits??=[]).push([this.hitter.uid,this.pitcher.uid,bases,this.inning,this.half,(p.angle||0)*180/Math.PI,Math.round(p.rangeFeet||0)])
      }
      const decisive=this.pitchingBook?.lead?.play
      if(decisive&&decisive.side===this.half&&decisive.inning===this.inning&&decisive.batter==null&&
        (p?.homer||p?.runs||this.walkRun)){
        decisive.batter=this.hitter.uid
        decisive.type=what
      }
      this.atBats.unshift({odds:plateOdds(this),half:this.half,id:this.hitter.id,name:this.hitter.name,inning:this.label,what,
        runs:p?.homer?p.runners.length:(p?.runs||Number(this.walkRun))})
      this.atBats.length=Math.min(120,this.atBats.length)
    }
    this.events.unshift({inning:this.label,name:this.hitter.name,what:this.stealResult||this.escape||msg})
    if(this.events.length>60)this.events.pop()
    this.set('result')
  }
  startRound(){
    this.prepare()
    this.drill={success:0,pitches:0}
    this.challenge={outs:0,hr:0,n:0,best:0}
    this.set('ready')
  }
  advance(){
    if(this.decision?.automatic)return decide(this,true)
    if(this.opts.onlineDerby){
      if(this.challenge.outs>=(this.inning===1?10:1)){
        if(this.half&&this.runs[0]!==this.runs[1])return this.set('final')
        if(this.half)this.inning++
        this.half=1-this.half
        return this.startRound()
      }
      return this.prepare()
    }
    if(this.opts.practice){
      if(countAppearance(this))return this.set('showcase')
      if(this.done&&!this.challenge)this.score[this.half].order++
      this.on=[null,null,null];this.outs=0;this.score[1-this.half].stint=0
      if(this.done||this.cage)this.balls=this.strikes=0
      return this.prepare()
    }
    adjustChallenge(this)
    const [away,home]=this.runs
    const late=this.inning>=this.opts.innings
    if(late&&home>away&&(this.half===1||this.outs>=3))return this.set('final')
    if(this.done){
      this.score[this.half].order++
      this.balls=0;this.strikes=0
    }
    if(this.opts.mercy&&this.outs>=3&&this.half&&Math.abs(home-away)>=this.opts.mercy)return this.set('final')
    if(this.outs>=3){
      const staff=this.score[1-this.half]
      this.perfectFrame=staff.frameStart!=null?staff.frameStart+3===this.score[this.half].order:this.score[this.half].order===3
      staff.traffic=0
      staff.frameStart=this.score[this.half].order
      this.balls=0;this.strikes=0
      if(late&&this.half===1&&away>home)return this.set('final')
      this.half=1-this.half
      if(!this.half)this.inning++
      this.outs=0;this.on=[null,null,null];this.ball=null;this.play=null;this.pitch=null;this.swing=null
      this.positionDefense()
      if(this.inning>this.opts.innings)this.on[1]=this.offense.roster[(this.score[this.half].order+8)%9]
      this.rainDelay=!this.delayed&&this.wet>.61
      if(this.rainDelay)this.delayed=true
      return this.set('change')
    }
    this.prepare()
  }
  tick(dt,keys){
    this.age+=dt;this.time+=dt
    if(this.warmingArm||this.cooling){
      this.bullpen??={}
      if(this.warmingArm)this.bullpen[this.warmingArm]??=0
      this.cooling=false
      for(const id of Object.keys(this.bullpen)){
        this.bullpen[id]=clamp(this.bullpen[id]+dt*(this.warmingArm===id?1/26:-1/115))
        if(this.bullpen[id]>0)this.cooling=true
      }
    }
    const move=[Number(keys.has('d'))-Number(keys.has('a')),Number(keys.has('s'))-Number(keys.has('w'))]
    if(!this.active&&(move[0]||move[1])){
      this.aimAt(this.aim[0]+dt*move[0]*2.65*(this.hitting?1:-1),this.aim[1]-dt*move[1]*2.65)
    }
    if(this.phase==='visit'){if(this.age>6)this.prepare();return}
    if(this.phase==='change'&&this.age>=(this.rainDelay?8:this.opts.multiplayer&&this.half&&this.inning===Math.ceil(this.opts.innings/2)?9.5:3.4))this.prepare()
    else if(!this.opts.multiplayer&&this.phase==='ready'&&this.autoPitch&&this.age>=this.autoDelay){
      if(this.hitting&&this.stealBase&&this.lead>3.2&&Math.random()<(this.lead-3.1)*.22)startDash(this,this.stealBase,true)
      else this.deliver()
    }
    else if(this.phase==='meter'){
      this.meter=1-Math.abs(1-this.age*(1.13+this.opts.level*.23))
      if(this.meter<=0)this.deliver(.68)
    }else if(this.phase==='delivery'){breakOnSteal(this,dt);this.pitchStep()}
    else if(this.active)this.liveStep(dt,keys,move)
    else if(this.phase==='result'){
      if(this.decision?.automatic&&this.age>=1.14){decide(this,true);return}
      if(this.play?.homer&&this.age<=this.play.followTime)this.ball=homerPosition(this.play,this.age)
      if(this.play?.homer&&!this.opts.practice&&this.age>=plateTime(this)&&this.age-dt<plateTime(this))this.sound('cheer')
      if(this.age>(this.cage?(this.play?.homer?Math.max(2.12,this.play.followTime||0):.95):resultTime(this)))this.advance()
    }
  }
  trajectory(...args){return trajectory(...args)}
  reboundPoint(range){
    const p=this.play
    const [x,z]=direction(p.angle,p.wall),[dx,dz]=direction(p.angle+(p.impact.turn||0),p.wall-range)
    const angle=clamp(Math.atan2(x-dx,dz-z),-Math.PI/4,Math.PI/4)
    return direction(angle,Math.min(Math.hypot(x-dx,z-dz),fence(this.opts.home,angle)-.05))
  }
  overFence(){
    const p=this.play
    p.homer=p.hit=true
    p.landmark=landmark(this)
    p.landing=landing(p,this.opts.home)
    // The flight estimate assumes level ground. Record the horizontal carry to
    // first contact with a seat, a structure, water or the ground instead.
    const [x,,z]=p.landing.point
    p.rangeFeet=Math.round(Math.hypot(x,z)/.3048)
    p.followTime=Math.max(.92,p.landing.time-p.elapsed+(p.landing.kind==='water'?2.7:p.landing.kind==='structure'?1.17:.54))
  }
  startPlay(angle,speed,degrees,q){
    const foul=Math.abs(angle)>Math.PI/4
    const wall=foul?foulLimit(angle,fence(this.opts.home,Math.sign(angle)*Math.PI/4),this.opts.home):fence(this.opts.home,angle)
    if(!foul&&!this.opts.practice){
      this.contactHistory??={}
      const chart=this.contactHistory[this.hitter.id]??=[]
      chart.push(angle)
      if(chart.length>6)chart.shift()
    }
    const env=conditions(this.opts.home,angle,this.opts.derby?0:this.time,this.wet||0)
    if(this.opts.weather==='gusts'&&!this.opts.multiplayer&&!this.opts.derby){
      const gust=3.7*Math.sin(this.time*.097+this.opts.home.index)+1.8*Math.sin(this.time*.23)
      env.wind=clamp(env.wind+gust*Math.cos(angle),-8,8)*(1-(this.roofClosed||0))
    }
    env.spin=clamp((degrees-6)*69+q*310,-1750,2700)
    const {flight,elev,range,distance,air}=this.trajectory(speed,degrees,this.ball[1],wall,env)
    const dest=direction(angle,Math.min(wall-1,distance))
    const runners=[]
    let forced=true
    for(let i=0;i<4;i++){
      const player=i?this.on[i-1]:this.hitter
      if(!player){forced=false;continue}
      runners.push({start:i,pos:i+(i?leadDistance(this,i)+jump(this,i):0),goal:i+1,min:forced?i+1:i,player,forced,rate:(6.78+player.speed*.025)/27.432})
    }
    runners.reverse()
    // Choose the first defender who could intercept the rolling ball or the fly.
    const p=this.play={conditions:env,runners,dest,angle,foul,wall,flight,elev,air,range,initial:this.ball[1],speed,q,
      ground:false,outs:0,runs:0,throw:null,holder:-1,caught:false,focus:-1,queue:0,log:[],pos:[0,0],target:dest}
    this.set('live')
    p.bunt=!!this.swing?.bunt
    p.squeeze=p.bunt&&!!this.on[2]&&this.outs<2
    if(p.squeeze){
      const third=runners.find(r=>r.start===3)
      if(third){third.sent=true;third.velocity=.11}
    }
    p.launch=degrees;p.sourceX=this.ball[0];p.rangeFeet=Math.round(distance/.3048)
    this.ball=[p.sourceX,p.initial,0]
    if(this.cage){
      p.runners=[];p.selected=0;p.focus=-1
      return
    }
    // For a fly, pick one glove-height point on the descending arc.
    // Recomputing that point from a moving defender makes them reverse
    // direction at the last instant, especially under a high fly.
    if(!foul&&air>1.16&&distance<wall-.6){
      let lo=air*.5,hi=air
      for(let n=0;n<13;n++){
        const t=(lo+hi)*.5
        if(elev(t)>1.52)lo=t
        else hi=t
      }
      p.flySpot=direction(angle,range(hi))
      p.flyTime=hi
    }
    p.target=this.rankFielders()
    p.selected=p.rank[0]
    this.sound('cheer')
  }
  defender(i){return this.defense.roster[defensiveSlot(this.defense,i)]}
  reachSpeed(i){
    const player=this.defender(i)
    const pace=6.47+player.speed*.021+player.field*.009+(i>=6?.43:0)
    return pace*(this.hitting?.98+(this.opts.level-1)*.065:1.02)
  }
  // First-step acceleration limits lateral range on a hard grounder.
  // The defender keeps full sprint speed on a long outfield pursuit.
  breakSpeed(i,t){
    const charges=this.play?.bunt&&[0,1,2,4].includes(i)
    const read=(charges?.064:.117)+(100-this.defender(i).field)*.0028+.034*(this.wet||0)
    return this.reachSpeed(i)*(.15+.85*smooth((t-read)/(i>=6?.89:.73)))
  }
  intercept(i){return this.interception(i).target}
  interception(i){
    const p=this.play
    // Search for a reachable catch on the descent before chasing the bounce.
    const start=Math.max(this.age,p.air-(i>=6?.88:.55))
    const speed=this.reachSpeed(i),read=(100-this.defender(i).field)*.0016
    const deep=i>=6&&!p.ground&&!p.impact&&p.air>2.3
    const ready=Math.max(this.age,(this.hitting?.21:.14)+read+(i>=6?.34:.28)*clamp(1-this.age/.9))
    let target=p.dest
    for(let t=start;t<start+6;t+=i<6?.042:.065){
      if(!p.ground && t<p.air && p.elev(t)>2.6)continue
      target=p.impact?this.reboundPoint(carom(p.wall,t,p.impact).range):direction(p.angle,p.range(t))
      // Get behind a high fly when there is time for a running catch.
      if(i>=6&&t<p.air&&p.air>2.4&&!p.impact){
        const slack=t-ready-gap(target,this.fielders[i])/speed
        const give=Math.min(1.85,Math.max(0,p.wall-Math.hypot(...target)-1.28))*smooth((slack-.22)/.89)*smooth((t-this.age-.18)/.42)
        target=direction(p.angle,Math.hypot(...target)+give)
      }
      const route=gap(target,this.fielders[i])
      // Turning to chase a ball over the shoulder costs more than charging in.
      const turn=deep?clamp((this.fielders[i][1]-target[1])/Math.max(.1,route))*clamp(1-this.age/.94):0
      const eta=route/speed+turn*(.075+read)
      if(eta<=Math.max(0,t-ready)+.12)return {target,time:t,eta}
    }
    const eta=gap(target,this.fielders[i])/speed
    return {target,time:start+6+eta,eta}
  }
  rankFielders(){
    // First chance at the ball takes priority over standing near its eventual landing spot.
    const routes=this.fielders.map((_,i)=>({i,...this.interception(i)}))
      .sort((a,b)=>a.time-b.time||a.eta-b.eta)
    this.play.rank=routes.map(o=>o.i)
    return routes[0].target
  }
  focusRunner(index){
    const p=this.play
    if(!this.active||!this.hitting)return
    const r=p.runners[index]
    if(index!==-1&&(!r||r.out||r.scored))return
    p.focus=index
    this.revision++
  }
  get canTurnTwo(){
    const p=this.play
    return this.active&&!this.hitting&&this.outs<2&&!p.dash&&!p.caught&&!p.turnTwo&&
      (!p.throw||p.throw.base===2)&&p.runners.some(r=>r.start===1&&r.forced&&!r.out&&r.pos<2)&&
      p.runners.some(r=>!r.start&&r.pos<1&&!r.out)
  }
  liveInput(k){
    const p=this.play
    if(this.hitting){
      if(['x','b','d'].includes(k)){
        for(const [i,r] of p.runners.entries())if(p.focus<0||p.focus===i){
          if(!r.start&&r.goal===1&&r.pos<.5)continue
          r.slideStyle=k==='x'?'head':k==='b'?'hook':'feet'
          if(r.slide&&this.age-r.slide.start<.11)r.slide={...r.slide,style:r.slideStyle}
        }
      }
      if(k==='f')this.overview=!this.overview
      if(k==='q'){
        do{p.focus=(p.focus+2)%(p.runners.length+1)-1}while(p.focus>=0&&(p.runners[p.focus].out||p.runners[p.focus].scored))
      }
      if(['w','s','a'].includes(k)){
        p.runners.forEach((r,i)=>{
          if(r.out||r.scored||(p.focus>=0&&p.focus!==i))return
          const next=r.retouch?r.start:Math.ceil(r.pos)
          r.commanded=true;r.readHold=false
          r.advancing=k==='w'
          if(k==='a'&&r.slide&&r.slide.base>r.pos&&this.age-r.slide.start<.08)r.slide=null
          if(!p.caught&&!p.ground&&r.start)r.sent=k==='w'
          const target=k==='w'?next+1:k==='s'?next:Math.floor(r.pos)
          r.goal=clamp(target,r.min,4)
        })
        this.spaceRunners()
      }
    }else if(k==='e'&&this.canTurnTwo){
      p.turnTwo=true
      if(!p.throw){
        p.queue=p.manualThrow=2
        if(p.holder>=0&&p.holdTime>=p.gather)this.throwTo(2)
      }
    }else if(k==='z'){
      p.queue=p.manualThrow=0
      p.turnTwo=false
    }else if(k==='c'&&!p.throw){
      p.routeChangedAt=this.age
      p.route=p.route==='direct'?'cutoff':p.route==='cutoff'?undefined:'direct'
    }else if(k==='j'&&p.holder<0&&!p.throw&&!p.ground&&!p.jump){
      p.jump={index:p.selected,at:this.age,plant:p.selected>=6&&p.wall-Math.hypot(...this.fielders[p.selected])<2.35}
    }else if(k==='shift'&&p.holder<0&&!p.throw&&!p.dive){
      p.dive={start:this.age,index:p.selected,origin:this.fielders[p.selected].slice()}
      this.sound('slide',{x:this.ball?.[0]??0})
    }else if(/^[1234]$/.test(k)){
      p.turnTwo=false;p.queue=Number(k);p.manualThrow=p.queue
      if(p.holder>=0&&p.holdTime>=p.gather)this.throwTo(p.queue)
    }else if(k==='q'&&p.holder<0&&!p.throw){
      this.rankFielders()
      if(!p.switchOrder||this.age-p.switchAt>.85){
        p.switchOrder=[p.selected,...p.rank.filter(i=>i!==p.selected)].slice(0,3)
      }
      p.switchAt=this.age
      p.selected=p.switchOrder[(p.switchOrder.indexOf(p.selected)+1)%p.switchOrder.length]
      p.target=this.intercept(p.selected)
      p.nextBackupCheck=this.age+.45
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

  // Read a hit only once it is down. Estimate the race to the next bag
  // from the actual fielder's route and arm, including time to field the ball.
  readExtraBase(t){
    const p=this.play
    if(!p.ground||p.foul||p.caught||p.throw||t<(p.nextRead||0))return
    p.nextRead=t+.12
    const loose=p.holder<0,i=loose?p.selected:p.holder
    const spot=loose?p.target:this.fielders[i]
    if(Math.hypot(...spot)<39)return
    const retrieve=loose?gap(this.fielders[i],spot)/this.reachSpeed(i)+gatherTime:Math.max(0,p.gather-p.holdTime)
    const arm=this.defender(i).arm
    for(const r of p.runners){
      if(r.out||r.scored||r.retouch||r.slide||r.goal>=4||r.goal-r.pos>.98||r.goal<r.pos)continue
      const next=r.goal+1
      const distance=gap(spot,bases[next])
      const arrival=retrieve+throwSetup(distance,arm)+distance/(26+arm*.112)+.22*smooth((distance-64)/32)
      const rounding=next===2?.12:.18
      const run=runEstimate(r,next,this.wet)+rounding
      if(run+(this.outs===2?.03:.21)<arrival)r.goal=next
    }
  }

  needsReturn(){
    const p=this.play
    return p.holder>=0&&(p.holder>=6||Math.hypot(...this.fielders[p.holder])>43)&&!p.pickup?.base
  }

  liveStep(dt,keys,move){
    const p=this.play,t=this.age
    if(p.deadFoul){
      p.elapsed=t
      const distance=p.flight(t)
      p.pos=direction(p.angle,distance)
      this.ball=[p.pos[0]+p.sourceX*clamp(1-t*2),p.elev(t),p.pos[1]]
      if(t>=p.air||distance>=p.wall+.54){
        if(!this.cage&&this.strikes<2)this.strikes++
        return this.result('Foul ball',p.deadFoul,false)
      }
      return
    }
    if(this.cage){
      p.elapsed=t
      const distance=p.flight(t)
      p.pos=direction(p.angle,distance)
      this.ball=[p.pos[0],p.elev(t),p.pos[1]]
      if(distance>=p.wall||t>=p.air){
        const crossed=t-dt*clamp((distance-p.wall)/Math.max(.00001,distance-p.flight(t-dt)))
        if(!p.foul&&distance>=p.wall&&crossed<p.air&&p.elev(crossed)>wallPanel(this.opts.home,p.angle).height){
          this.overFence()
          this.sound('cheer')
          return this.result('Home run!',p.rangeFeet+' ft · '+Math.round(p.speed*2.237)+' MPH',false)
        }
        p.ground=true
        return this.result('In the park',p.rangeFeet+' ft',false)
      }
      return
    }
    if(p.dash)return dashStep(this,dt)
    p.elapsed=t
    p.clock=(p.clock||0)+dt
    const airborne=t<p.air&&!p.ground
    if(p.throw||p.holder>=0)supportThrow(this,dt)
    if(p.throw){
      const th=p.throw
      th.elapsed+=dt
      const target=th.destination
      if(th.carry){
        const loc=toward(this.fielders[th.from],target,dt*this.reachSpeed(th.from))
        this.fielders[th.from]=loc
        this.ball=[loc[0],1.36,loc[1]]
      }else{
        if(th.stride){
          const step=smooth((th.elapsed-th.setup+Math.min(th.motion??th.setup,.29))/Math.min(th.motion??th.setup,.29))
          this.fielders[th.from]=th.start.map((v,k)=>v+th.stride[k]*step)
        }
        const here=this.fielders[th.receiver]
        this.fielders[th.receiver]=receiveStep(here,target,this.reachSpeed(th.receiver),th.duration-th.elapsed+dt,dt)
        if(th.elapsed>=th.setup)this.ball=thrownBall(th)
      }
      if(th.elapsed>=th.duration){
        this.fielders[th.receiver]=target.slice()
        p.throw=null
        if(th.bag){
          // The pulled receiver must bring the ball back to the bag on foot.
          const gapToBag=gap(target,th.bag)
          p.throw={from:th.receiver,receiver:th.receiver,carry:true,elapsed:0,base:th.base,
            start:target,destination:th.bag,duration:.13+gapToBag/this.reachSpeed(th.receiver),setup:0}
          this.sound('mitt')
        }else{
          this.possess(th.receiver,th)
          if(th.relay)p.queue ||= (this.autoField&&this.bestThrow())||th.base
          else{
            // Estimate the instant of possession within this simulation step.
            p.pickup.at=t-Math.max(0,th.elapsed-th.duration)
            this.putout(th.base)
          }
        }
        if(!this.active)return
      }
    }else if(p.holder>=0){
      p.holdTime+=dt
      const beforeCoast=this.fielders[p.holder]
      if(p.coast&&p.holdTime<.36){
        const point=this.fielders[p.holder],scale=dt*(1-smooth(p.holdTime/.36))
        const next=point.map((x,i)=>x+p.coast[i]*scale)
        if(Math.hypot(...next)<p.wall-.93)this.fielders[p.holder]=next
      }
      const pt=this.fielders[p.holder]
      // Momentum and pursuit share a single step, including the pickup frame.
      const chased=this.rundown(Math.max(0,dt-gap(beforeCoast,pt)/this.reachSpeed(p.holder)))
      if(chased)p.coast=null
      const owner=this.fielders[p.holder]
      this.ball=[owner[0],1.36,owner[1]]
      if(!this.active)return
      if(p.queue&&p.holdTime>=p.gather)this.throwTo(p.queue)
      else if(!chased&&p.holdTime>p.gather+(this.autoField?.14-.045*this.opts.level:1.25)){
        // A settled runner is still free to advance while the ball is out.
        // Give the user first choice, then back up the play through second.
        const goal=this.bestThrow()
        if(this.needsReturn())this.throwTo(goal||2)
        else if(goal&&(this.autoField||p.holdTime>2.6))this.throwTo(goal)
      }
    }else{
      const previous=this.ball,travel=p.flight(t)
      let y=p.elev(t)
      if(p.badHop){
        const u=(t-p.badHop)/.46
        if(u>0&&u<1)y+=.93*4*u*(1-u)
      }
      if(p.foul&&(!airborne||travel>=p.wall+.54)){
        p.pos=direction(p.angle,travel)
        this.ball=[p.pos[0],y,p.pos[1]]
        if(this.strikes<2)this.strikes++
        return this.result('Foul ball','Into foul territory',false)
      }
      if(this.autoField&&!p.jump&&!p.foul&&airborne&&p.selected>=6&&p.wall-travel<16&&p.wall>travel){
        // Time the leap to the crossing, not a fixed distance from the fence.
        const eta=(p.wall-travel)*dt/Math.max(.00001,travel-p.flight(t-dt))
        const height=p.elev(t+eta)
        const separation=gap(this.fielders[p.selected],direction(p.angle,p.wall))
        if(eta<=.37&&t+eta<p.air&&height>2.38&&height<4.11&&separation<1.28+eta*this.reachSpeed(p.selected))
          p.jump={at:t,index:p.selected,plant:separation<2.35}
      }
      const jumpHeight=p.jump?.index===p.selected?wallReach(t,p.jump):0
      if(!p.foul&&travel>=p.wall&&!p.wallHit){
        const delta=Math.max(.00001,travel-p.flight(t-dt))
        const time=t-dt*clamp((travel-p.wall)/delta)
        const height=p.elev(time),panel=wallPanel(this.opts.home,p.angle)
        const rob=airborne&&p.selected>=6&&p.jump?.index===p.selected&&
          overWall(height,panel.height,gap(this.fielders[p.selected],direction(p.angle,p.wall)),p.jump,time)
        if(rob){
          p.looseUntil=0
          p.robbed=true
        }else if(time<p.air&&height>panel.height){
          const tally=p.runners.length
          for(const r of p.runners)this.scoreRun(r.player)
          this.score[this.half].hits++
          this.on=[null,null,null];this.sound('cheer')
          this.overFence()
          p.pos=direction(p.angle,travel)
          this.ball=[p.pos[0],y,p.pos[1]]
          return this.result(tally===4?'Grand slam!':'Home run!',Math.round(travel/.3048)+' FT to wall  ·  '+tally+' R  ·  '+Math.round(p.speed*2.237)+' MPH',true)
        }
        const down=airborne?Math.max(0,(p.elev(time-dt)-height)/dt)*.6:0
        // Reflect off the panel normal, retaining a tangential component.
        const turn=clamp((panel.normal-p.angle)*1.75,-1.17,1.17)
        p.impact={time,height,down,turn,material:panel.material,speed:delta/dt,land:(Math.sqrt(down*down+19.62*Math.max(0,height-ballRadius))-down)/9.81}
        p.wallHit=true;p.ground=!p.robbed;p.clock=1
      }
      const rebound=p.impact&&carom(p.wall,t,p.impact)
      p.pos=rebound?this.reboundPoint(rebound.range):direction(p.angle,p.range(t))
      this.ball=[p.pos[0]+p.sourceX*clamp(1-t*2),rebound?rebound.y:y,p.pos[1]]
      if(!airborne)p.ground=true
      if(p.ground)p.rollSpeed=gap([previous[0],previous[2]],p.pos)/Math.max(.0001,dt)
      // If a grounder gets through, let an outfielder charge it. A player
      // steering manually can still override the assist and keep chasing.
      if(p.ground&&p.selected<6&&t>=(p.nextBackupCheck||0)&&Math.hypot(...p.pos)>34&&
        Math.hypot(...p.pos)>Math.hypot(...this.fielders[p.selected])+2&&
        (this.hitting||t>8||(!move[0]&&!move[1]&&(this.opts.level===0||keys.has(' '))))){
        p.nextBackupCheck=t+.09
        this.rankFielders()
        const backup=p.rank.find(k=>k>=6)
        if(p.rank.indexOf(backup)<p.rank.indexOf(p.selected)){
          p.selected=backup;p.clock=1;p.handoffAt=t;this.revision++
        }
      }
      const i=p.selected,prior=this.fielders[i]
      const fly=p.flySpot&&!p.ground&&!p.impact&&!p.dive&&!(p.looseUntil>t)
      if(fly&&p.flyTime-t<1.35&&gap(prior,p.flySpot)<Math.max(1.42,(p.flyTime-t)*this.reachSpeed(i)+.78))p.planted=i
      if(fly&&p.planted===i)p.target=p.flySpot
      else if(p.clock>(p.ground&&i<6?.045:.081)||p.ground&&p.planted!=null){
        p.target=this.intercept(i);p.clock=0;p.planted=null
      }
      if(!p.ground&&i>=6&&p.air>3.1&&this.opts.time===0&&this.wet<.1&&this.time<305&&
         Math.abs(p.angle-Math.atan(-.32+.42*this.time/650))<.055&&this.defender(i).field<82&&t>p.air-1.46&&!p.glare){
        p.glare={index:i,at:t};p.looseUntil=Math.max(t+.48,p.looseUntil||0)
      }
      const manual=!this.autoField&&t<8&&(move[0]||move[1])
      const target=manual?[this.fielders[i][0]+move[0],this.fielders[i][1]+move[1]]:p.target
      if(!p.dive&&this.autoField&&!p.ground&&p.air-t<.38&&p.air>1.1&&this.ball[1]<2.35){
        const reach=gap(prior,p.dest)-this.reachSpeed(i)*(p.air-t)
        const range=clamp((this.defender(i).field-50)/45)
        if(p.air-t<.28+.09*range&&reach>.4&&reach<1.38+.36*range){
          p.dive={start:t,index:i,origin:prior.slice(),low:this.ball[1]<1.25}
          this.sound('slide',{x:this.ball?.[0]??0})
        }
      }
      if(p.dive?.index===i&&p.dive.backhand==null){
        p.dive.low??=this.ball[1]<1.25
        p.dive.backhand=(p.target[0]-prior[0])*(this.defender(i).throws==='L'?-1:1)<-.45
      }
      const dive=p.dive?.index===i?diveExtension(t-p.dive.start):0
      const diving=dive>0
      // Rookie chases by default. Direction keys always give the user direct control.
      const assisted=this.autoField||this.opts.level===0||keys.has(' ')||t>8||diving
      if(t>(this.hitting?.26:.18)&&(manual||assisted)){
        const slowed=p.glare?.index===i&&t-p.glare.at<.54||p.wallContact?.index===i&&t-p.wallContact.at<.36
        const speed=this.breakSpeed(i,t)*(1-.57*dive)*(slowed?.24:1)
        const spare=p.air-t-gap(prior,target)/Math.max(1,speed)
        // Take short adjustment steps under a routine fly. A sinking liner,
        // full extension dive or manual input still gets the entire stride.
        const plant=!manual&&!diving&&!p.ground&&spare>.24
        const proposed=fly&&p.planted===i&&!manual?receiveStep(prior,target,speed,p.flyTime-t+dt,dt):
          plant?closeOn(prior,target,speed,dt,2.1*smooth((spare-.23)/.4)):toward(prior,target,dt*speed)
        const angle=Math.atan2(proposed[0],-proposed[1])
        const limit=(p.foul?p.wall:fence(this.opts.home,clamp(angle,-.7854,.7854)))-.42
        const againstWall=Math.hypot(...proposed)>limit
        if(againstWall&&!p.wallContact&&i>=6&&gap(prior,target)>.24){
          const impact=clamp((Math.hypot(...proposed)-limit)/Math.max(.001,this.reachSpeed(i)*dt))
          p.wallContact={at:t,index:i,impact,angle}
          this.revision++
          this.sound('mitt')
        }
        const hit=p.wallContact
        const recoil=hit?.index===i?Math.sin(Math.PI*clamp((t-hit.at)/.47))*hit.impact*.64*(1-.85*jumpHeight/1.43):0
        this.fielders[i]=Math.hypot(...proposed)>limit-recoil?direction(angle,limit-recoil):proposed
      }
      if(!this.hitting&&t>8&&!p.rescue){
        p.rescue=true
        this.rankFielders();p.selected=p.rank[0]
      }
      const relay=i>=6&&Math.hypot(...p.target)>60?(p.target[0]>0?3:5):-1
      p.cutoff=relay
      let fieldedBy=i
      const starts=this.fielders.slice()
      for(let j=0;j<9;j++){
        if(j===i)continue
        if(j<=5){
          // A backup breaks toward the ball in their lane before covering a bag.
          const here=this.fielders[j],ray=direction(p.angle,1)
          const along=here[0]*ray[0]+here[1]*ray[1]
          const path=direction(p.angle,along)
          const ahead=along-Math.hypot(...p.pos)
          if(j!==1&&along>4&&ahead> -1.55&&ahead<32&&gap(path,here)<5.4&&
             (p.ground||p.air<1.6||p.air-t<.7)){
            // A backup waiting on a slow roller should not camp in a
            // runner's path. Shade the intercept to the same side of the
            // baseline as the defender, without leaving the ball's ray.
            let meet=path
            if(p.ground&&j>=2&&ahead>1.5){
              const side=Math.sign(ray[0])||1
              const leg=side>0?1:2
              if(p.runners.some(r=>!r.out&&!r.scored&&r.goal>leg&&r.pos<leg+1)){
                const normal=side*ray[0]-ray[1]
                const edge=-bases[2][1]
                const offset=along*normal-edge
                if(Math.abs(offset)<2){
                  const shade=side*here[0]-here[1]>edge?2:-2
                  meet=direction(p.angle,(edge+shade)/normal)
                }
              }
            }
            if(t>.21)this.fielders[j]=toward(here,meet,dt*this.breakSpeed(j,t))
            if(t>.25&&crossesGlove(previous,this.ball,here,this.fielders[j]))fieldedBy=j
            continue
          }
          if(this.path?.lock===j&&!this.hitting&&(move[0]||move[1])){
            const next=toward(here,[here[0]+move[0],here[1]+move[1]],dt*this.reachSpeed(j))
            if(Math.hypot(...next)<p.wall-1)this.fielders[j]=next
            continue
          }
          if(j===relay){
            // Keep the cutoff on the line to the most advanced threat, even
            // after the runner list changes order or a grounder skips by.
            let destination=2
            for(const r of p.runners)if(!r.out&&!r.scored&&!r.retouch&&r.goal>r.pos)
              destination=Math.max(destination,Math.min(4,Math.ceil(r.goal)))
            const bag=bases[destination]
            const pickup=p.ground&&Math.hypot(...p.pos)>Math.hypot(...p.target)?p.pos:p.target
            const cutoff=between(bag,pickup,clamp(.5+(this.defender(j).arm-this.defender(i).arm)*.0026,.41,.59))
            this.fielders[j]=closeOn(here,cutoff,this.reachSpeed(j)*smooth((t-.16)/.44),dt)
            continue
          }
          const cover=coverage(j,i,relay)
          if(!cover)continue
          const rate=j===1?coverPlate(t,dt)/dt:this.reachSpeed(j)*.96*smooth((t-(j===0?.32:.14))/.42)
          this.fielders[j]=closeOn(here,cover,rate,dt)
        }else if(j>=6){
          if(this.path?.lock===j&&!this.hitting&&(move[0]||move[1])){
            const here=this.fielders[j],next=toward(here,[here[0]+move[0],here[1]+move[1]],dt*this.reachSpeed(j))
            if(Math.hypot(...next)<p.wall-1)this.fielders[j]=next
            continue
          }
          if(!p.callOff&&i>=6&&!p.ground&&(p.flyTime??p.air)-t<2.1&&gap(this.fielders[j],p.target)<21&&gap(prior,p.target)<15){
            p.callOff={index:i,other:j,at:t,word:p.wall-gap(prior,[0,0])<8?'Wall!':i===7?'I got it!':p.glare?'Lost in the lights!':p.air>3.6?'Mine, back me up!':'Mine!'};this.revision++
          }
          // The adjacent outfielder can stop a ball that gets past the glove.
          const near=i>=6&&Math.abs(j-i)===1&&gap(positions[j],p.target)<65
          const backup=near&&p.callOff?.other!==j
            ?direction(p.angle+Math.sign(j-i)*.06*smooth((Math.hypot(...p.target)+11-p.wall)/9),
                Math.min(p.wall-2,Math.max(Math.hypot(...p.target),Math.hypot(...p.pos))+8))
            :between(positions[j],p.target,p.callOff?.other===j?.34:.52)
          this.fielders[j]=closeOn(this.fielders[j],backup,this.breakSpeed(j,t)*(near?.9:.68),dt)
        }
      }
      if(!p.dropped)avoidCollision(this,dt,starts)
      if(fieldedBy===i&&p.ground&&!(p.looseUntil>t)){
        // A backing outfielder can pick up a ball that slips past the
        // primary glove, even when the player still controls the first one.
        for(let j=6;j<=8;j++){
          if(j===i||gap(this.fielders[j],p.pos)>2)continue
          if(crossesGlove(previous,this.ball,starts[j],this.fielders[j])){fieldedBy=j;break}
        }
      }
      const arrive=gap(this.fielders[i],[this.ball[0],this.ball[2]])
      if(p.ground&&!p.badHop&&!p.hopChecked&&i<6&&arrive<3&&this.ball[1]<.35&&p.speed>30){
        p.hopChecked=true
        if(Math.random()<.045+(this.wet||0)*.08)p.badHop=t
      }
      const primary=p.robbed||catchable(arrive,this.ball[1]-jumpHeight,dive)||crossesGlove(previous,this.ball,prior,this.fielders[i],dive)
      const fielder=primary?i:fieldedBy
      if(t>.25&&!(p.looseUntil>t)&&(primary||fielder!==i)&&(p.recordedOut||p.robbed||!handlingError(this,fielder,primary?dive:0,this.ball[1]))){
        this.possess(fielder)
        if(fielder===i&&(i>=6||i>=2&&p.ground)&&!diving&&!p.robbed&&dt>0){
          const v=this.fielders[i].map((x,k)=>(x-prior[k])/dt)
          if(Math.hypot(...v)>1)p.coast=i>=6?v:v.map(n=>n*.52)
        }
        if(!p.ground){
          if(p.turnTwo){p.turnTwo=false;p.queue=p.manualThrow=0}
          ;(p.outTouches??=[]).push(p.touches.length)
          p.catchIndex=fielder;p.catchTime=t;p.caught=true;p.log.push(p.robbed?'Home run robbed!':p.foul?'Foul out':'Fly out');this.outs++;p.outs++
          for(const r of p.runners){
            if(r.start===0){
              r.out=true;r.outAt=t
              if(r===p.runners[p.focus])p.focus=-1
            }
            else{
              r.goal=r.min=r.start;r.forced=false;r.advancing=r.sent=false
              r.slide=null;r.turn=null;r.velocity=0
              r.retouch=r.pos>r.start+.001
              if(p.tagUp&&r.start===3){r.goal=4;r.sent=true}
              if(!this.opts.multiplayer&&this.autoBat&&r.start>=2){
                const depth=gap(p.pos,bases[r.start+1])
                const retouch=Math.max(0,r.pos-r.start)/r.rate
                const returnTime=p.gather+this.throwTime(r.start+1)
                const caution=r.start===3?.04:.29
                if(depth>58&&!this.on[r.start]&&returnTime>retouch+1/r.rate+caution)r.goal=r.start+1
              }
            }
          }
          if(this.outs>=3){p.runs=0;return this.endPlay()}
        }
      }
    }
    // Only a held advance carries a runner through the next bag. A tap
    // from a standstill commits to one leg, and repeated taps never stack.
    if(!this.autoBat||this.opts.multiplayer)for(const r of p.runners){
      if(!r.advancing||r.retouch||r.out||r.scored)continue
      if(this.opts.multiplayer?this.advanceHeld:keys.has('w')){
        if(!p.caught||r.pos>=r.start)r.goal=Math.min(4,Math.floor(r.pos)+2)
      }else{
        r.advancing=false
        if(!Number.isInteger(r.pos))r.goal=Math.max(r.min,Math.ceil(r.pos))
        else r.goal=Math.min(r.goal,r.pos+1)
      }
    }
    for(const r of p.runners){
      if(r.out||r.scored)continue
      if(!r.readHold&&!r.slide)readGrounder(this,p,r)
      releaseRead(p,r)
    }
    if(this.autoBat&&!this.opts.multiplayer)this.readExtraBase(t)
    this.spaceRunners()
    let cap=4,moving=false
    for(const r of p.runners){
      if(r.out||r.scored)continue
      const standby=!r.sent&&r.start>0&&!p.ground&&!p.caught&&p.air>1.16&&this.outs<2
      // Keep a late advance queued while the runner is down. Never
      // drag a prone runner to the next base or reuse an old slide.
      if(r.slide&&r.pos===r.slide.base&&t>=slideTiming(r.slide,t).ready){
        r.slide=null;r.slideStyle=null
      }
      const goal=Math.min(cap,r.retouch?r.start:r.slide?r.slide.base:standby?Math.min(r.goal,r.start+Math.max(.115,leadDistance(this,r.start))+.036*smooth((p.air-1.16)/1.7)):r.goal)
      const old=r.pos
      const corner=bendAt(r)
      if(corner&&r.bend!==corner){
        r.bend=corner
        r.bendWeight=smooth(Math.abs(old-corner)/.13)
      }
      const priorLane=corner?lanePoint(r):null
      // A defender away from the ball must yield the running lane. Track
      // sustained contact between bags rather than a crossing in one frame.
      if(!p.caught&&p.ground&&r.pos>1&&goal>r.pos&&r.pos%1>.16&&r.pos%1<.83){
        const at=priorLane??runnerPosition(r.pos)
        const blocker=this.fielders.findIndex((pos,k)=>k!==p.holder&&k!==p.selected&&k!==p.throw?.receiver&&
          k!==p.throw?.from&&gap(at,pos)<.61&&gap(pos,[this.ball[0],this.ball[2]])>3)
        r.blockTime=blocker<0?0:r.blocker===blocker?(r.blockTime||0)+dt:dt
        r.blocker=blocker
        if(r.blockTime>.08&&!r.protectedTo){
          r.protectedTo=Math.ceil(old)
          r.min=Math.max(r.min,r.protectedTo)
          p.log.push('Obstruction · '+atBase[r.protectedTo]+' awarded')
          this.revision++
        }
      }else r.blockTime=0
      if(r.protectedTo&&r.pos>=r.protectedTo)r.protectedTo=0
      const dir=Math.sign(goal-old)
      if(dir*(r.velocity||0)<0&&!r.retouch&&!r.forced){
        r.turnUntil=t+.19+.002*(100-r.player.speed)+.055*(this.wet||0)
        r.velocity=0
      }
      const traction=1-.12*(this.wet||0)
      const brakeRate=.94+.0024*r.player.speed
      const braking=r.slide||goal===4||goal===1&&r.start===0?1:Math.sqrt(2*brakeRate*traction*Math.abs(goal-old))
      const rounding=goal>Math.round(old)&&Math.round(old)>r.start&&Math.abs(old-Math.round(old))<.13
      const skid=r.slide&&r.slide.base===goal?smooth((t-r.slide.start)/r.slide.duration):0
      const curve=rounding?smooth(1-Math.abs(old-Math.round(old))/.13):0
      const topSpeed=r.turnUntil>t?0:Math.min(r.rate*(1-(.096+.046*(this.wet||0))*curve-.21*skid),braking)*dir
      const acceleration=traction*(Math.abs(topSpeed)<Math.abs(r.velocity||0)?brakeRate+.09:(.88+.0045*r.player.speed)*(.78+.22*smooth(Math.abs(r.velocity||0)/.1)))
      r.velocity=(r.velocity||0)+clamp(topSpeed-(r.velocity||0),-dt*acceleration,dt*acceleration)
      const previousTurn=r.firstStride&&runThroughFirst(r,t-dt)
      if(r.velocity*dir>0)r.pos+=dir*Math.min(Math.abs(r.velocity)*dt,Math.abs(goal-old))
      // Integrate path length in the simulation so the stride survives frame skips,
      // reversals and scrubbing backwards through a replay.
      // Include the actual path beyond first in the gait clock. Otherwise
      // advancing during the turn drops several metres from the leg cycle.
      let distance=priorLane?gap(priorLane,lanePoint(r)):Math.abs(r.pos-old)*27.432
      if(old<4&&r.pos===4)r.crossSpeed=Math.abs(r.velocity)*27.432
      if(previousTurn){
        if(old===1&&r.pos>1)r.firstStride={...r.firstStride,resume:t}
        const current=runThroughFirst(r,t)
        distance=gap(previousTurn.position,current?.position??runnerPosition(r.pos))
        if(!current)r.firstStride=null
      }
      r.meters=(r.meters||0)+distance
      if(Math.floor(old)<Math.floor(r.pos)&&r.pos<goal){
        r.turn={at:t,base:Math.floor(r.pos)}
        r.min=Math.max(r.min,Math.floor(r.pos))
        r.slide=null
      }
      if(r.start===0&&old<1&&r.pos===1&&goal===1&&!r.slide&&!p.dash&&!r.retouch&&!p.caught){
        // A runner trying to beat the throw runs through the front edge.
        // Only take a turn on a clear single. A held advance bypasses this stop.
        const race=p.throw?.base===1||p.pickup?.base===1||p.queue===1||
          p.holder>=0&&gap(this.fielders[p.holder],bases[1])<12||
          p.ground&&!p.throw&&p.holder<6&&Math.hypot(...p.pos)<36
        r.firstStride={at:t,speed:Math.max(.1,r.velocity)*27.432,meters:r.meters,straight:race}
      }
      if(r.pos===goal){
        if(r.slide&&goal===r.slide.base&&r.slide.contact==null){
          r.slide={...r.slide,contact:t}
          r.goal=Math.max(r.goal,goal)
        }
        r.velocity=0
        if(Number.isInteger(goal)&&goal>r.min)r.min=goal
      }
      if(r.retouch&&r.pos===r.start)r.retouch=false
      if(!standby&&!r.retouch&&(r.goal>1||r.slideStyle)&&r.goal>r.pos&&r.goal-r.pos<.145&&!r.slide&&(r.slideStyle||p.holder>=0||p.throw?.base===r.goal)){
        const crowded=this.fielders.some(loc=>gap(loc,bases[r.goal])<1.28)
        const style=r.slideStyle||(r.forced?'feet':crowded?'hook':r.goal===4||this.wet>.4?'feet':'head')
        r.slide={style,force:!!r.forced,start:t,base:r.goal,duration:Math.max(.12,1.11*(r.goal-r.pos)/r.rate),pace:r.velocity*27.432}
        this.sound('slide',{x:this.ball?.[0]??0})
      }
      if(!standby&&r.pos>old&&r.pos>=r.min)r.forced=false
      if(Math.abs(r.pos-r.goal)>.001||r.retouch)moving=true
      // Crossing home on a deep fly is provisional until it drops. A
      // catch sends the runner back, and a fence clearance scores once.
      if(r.pos>=4&&!r.retouch&&(p.ground||p.caught)){
        r.scored=true;r.scoredAt=t;p.runs++
        if(r===p.runners[p.focus])p.focus=-1
        p.lastRun=t;this.revision++
      }else cap=Math.max(0,r.pos-.15)
    }
    // A live-ball winning run needs to survive any outstanding force.
    // A ball over the wall is scored separately and counts every runner.
    if(this.canWalkOff&&this.score[1].runs+p.runs>this.score[0].runs&&
       !p.runners.some(r=>!r.scored&&!r.out&&(r.forced||r.retouch)))return this.endPlay()
    if(p.holder>=0&&!p.throw){
      for(let base=1;base<=4;base++){
        if(gap(this.fielders[p.holder],bases[base])<.63){
          this.putout(base)
          if(!this.active)return
        }
      }
      if(moving||p.queue||this.needsReturn())p.settled=0
      else{
        p.settled=(p.settled||0)+dt
        const delay=p.caught&&!p.pickup.base?1.38:this.hitting&&p.runners.some(r=>!r.out&&!r.scored)?.94:.52
        if(p.settled>delay)return this.endPlay()
      }
    }
  }
  rundown(dt){
    const p=this.play,i=p.holder,owner=this.fielders[i]
    if(p.queue||this.needsReturn())return false
    if(p.tag?.touch&&this.age-p.tag.at<.24)return true
    p.tag=null
    for(const r of p.runners){
      if(r.out||r.scored||r.retouch||r.forced||r.pos<1||Number.isInteger(r.pos))continue
      const pos=livePoint(r,this.age),dist=gap(owner,pos)
      const attempt=tagAttempt(p,this.fielders,r,this.age)
      if(attempt){
        p.tag=attempt
        if(attempt.touch){
          this.putout(Math.round(r.pos),r)
          return true
        }
      }
      if(p.holdTime<p.gather||dist>14.7)continue
      const base=r.goal>r.pos?Math.ceil(r.pos):Math.floor(r.pos)
      const closing=gap(owner,bases[base])<gap(pos,bases[base])
      if(!closing&&r.turnUntil>this.age&&dist>5&&this.throwTime(base)<Math.abs(base-r.pos)/r.rate)return false
      // Close the gap before releasing a short throw to the other end.
      if(!closing&&!(r.turnUntil>this.age)&&
         (dist>2.1||p.holdTime>p.gather+.19))continue
      this.fielders[i]=toward(owner,pos,dt*this.reachSpeed(i))
      if(dist<2.55){
        p.tag=tagAttempt(p,this.fielders,r,this.age)
        if(p.tag?.touch)this.putout(base,r)
      }
      return true
    }
    return false
  }
  possess(i,th){
    const p=this.play
    p.touches??=[];p.touches.push(i)
    if(th&&!th.carry)p.receivedAt??=this.age
    p.tag=null
    p.coast=null;p.holder=p.selected=i;p.holdTime=0;p.settled=0
    const exchange=gatherTime+.00078*(80-this.defender(i).field)+(th?.scoop?.048:0)+.029*(this.wet||0)
    const recovery=p.dive?.index===i?p.dive.start+.86-this.age:0
    const bare=!th&&p.ground&&i<6&&i!==1&&this.ball[1]<.32&&(p.rollSpeed??p.speed)<10.5
    const pivot=th&&!th.relay&&th.base===2&&[3,5].includes(i)&&!th.scoop
    p.gather=Math.max(bare?.087:pivot?.091+(100-this.defender(i).field)*.00069:exchange,recovery,p.wallContact?.index===i?p.wallContact.at+.52-this.age:0)
    p.pickup={bare,carry:th?.carry,scoop:th?.scoop,index:i,at:this.age,ball:this.ball.slice(),from:th?.start,base:th&&!th.relay?th.base:null}
    this.revision++
    if(!th?.carry)this.sound('mitt',{x:this.fielders[i][0],distance:Math.hypot(...this.fielders[i]),speed:th?32:p.speed})
  }
  routeTo(base){
    const i=this.play.holder,start=this.fielders[i].slice(),target=bases[base]
    const distance=gap(start,target),player=this.defender(i)
    const receiver=this.fielders.map((loc,k)=>({k,d:gap(loc,target)}))
      .filter(o=>o.k!==i).sort((a,b)=>a.d-b.d)[0]
    const setup=throwSetup(distance,player.arm)*(base===1&&this.play.pickup?.base===2&&[3,5].includes(i)?.84:1)
    const moving=Math.hypot(...(this.play.coast||[0]))*(1-smooth((this.play.holdTime||0)/.49))
    const slot=i===1?0:Math.max(this.play.pickup?.bare?.64:0,this.play.pivot?.84:0,smooth(moving/6.4)*.83)*(1-smooth((distance-22)/30))
    const speed=(26+player.arm*.112)*(1-.067*slot*smooth(moving/6))
    const carryRange=49+.29*player.arm
    const stretch=i>=6?smooth((distance-carryRange+8)/42):0
    const directSpeed=speed*(1-.21*stretch)
    if(i>=6&&this.play.route!=='direct'&&distance>(this.play.route==='cutoff'?28:carryRange-6)){
      // A middle infielder already in the throwing lane can cut off a long
      // throw. Don't pull the defender covering the destination off the bag.
      const cutoff=[3,5].filter(k=>k!==receiver.k).map(k=>{
        const loc=this.fielders[k]
        const d1=gap(start,loc),d2=gap(loc,target),arm=this.defender(k).arm
        const eta=d1/speed+gatherTime+throwSetup(d2,arm)+d2/(26+arm*.112)
        // Leave the pivot on second available for a redirected relay.
        const coversSecond=base!==2&&gap(loc,bases[2])<1.5
        return {k,loc,d1,d2,eta,cost:eta+.003*Math.abs(d1-d2)+(coversSecond?.38:0)}
      }).sort((a,b)=>a.cost-b.cost)
        .find(o=>this.play.route==='cutoff'?o.d1>2&&o.d2>2:Math.max(o.d1,o.d2)<distance*.77&&o.d1+o.d2<distance*1.13)
      // Skip the extra exchange when a direct throw has a chance at an out
      // and the relay would miss the runner. Respect an explicit cutoff call.
      const runner=this.play.runners?.find(r=>!r.out&&!r.scored&&r.goal>=base&&r.pos<base)
      const deadline=runner?(base-runner.pos)/runner.rate-setup:Infinity
      const direct=distance/directSpeed
      if(cutoff&&(this.play.route==='cutoff'||cutoff.eta<=direct||
        (stretch>.15&&cutoff.eta<direct+.32&&!(direct<=deadline&&deadline<cutoff.eta)))){
        const arm=this.defender(cutoff.k).arm
        return {base,start,elapsed:0,from:i,receiver:cutoff.k,relay:true,
          destination:cutoff.loc.slice(),setup,duration:setup+cutoff.d1/speed,
          relayTime:gatherTime+throwSetup(cutoff.d2,arm)+cutoff.d2/(26+arm*.112),
          slot,...throwPath(start,cutoff.loc,player.throws==='L'?-1:1,false,slot)}
      }
    }
    // Wait for coverage before winding up rather than floating a throw
    // for the entire time it takes the receiver to reach the bag.
    const flight=distance/(directSpeed*(.62+.38*smooth((distance-4)/18)))
    const duration=Math.max(setup+flight,receiver.d/this.reachSpeed(receiver.k))
    const runTime=distance/this.reachSpeed(i)
    const carry=runTime<duration
    return {base,start,elapsed:0,from:i,destination:target,carry,setup:duration-flight,motion:setup,duration:carry?runTime:duration,
      receiver:carry?i:receiver.k,slot,...throwPath(start,target,player.throws==='L'?-1:1,base===1&&!carry,slot)}
  }
  throwTime(base){
    const th=this.routeTo(base)
    return th.duration+(th.relayTime||0)
  }
  bestThrow(){
    const p=this.play
    let best=-100,target
    for(const r of p.runners){
      if(r.out||r.scored||!r.retouch&&Math.abs(r.goal-r.pos)<.001)continue
      let b=r.retouch?r.start:r.goal>r.pos?Math.floor(r.pos)+1:r.goal
      if(b<1||b>4)continue
      let lead=runEstimate(r,b,this.wet)-this.throwTime(b)
      // When the runner is rounding and the throw is already late, target
      // the next available tag instead of chasing them from behind.
      if(!r.retouch&&r.goal>b&&lead<-.06){
        b++
        lead=runEstimate(r,b,this.wet)-this.throwTime(b)
      }
      if(gap(this.fielders[p.holder],bases[b])<.65)continue
      if(lead<-.15&&!r.retouch)continue
      let pivot=false
      if(b===2&&r.forced&&this.outs<2&&lead>0){
        const hitter=p.runners.find(other=>!other.start&&!other.out&&other.pos<1)
        if(hitter){
          const firstLeg=this.routeTo(2)
          const fielder=this.defender(firstLeg.receiver)
          const secondLeg=.091+(100-fielder.field)*.00069+throwSetup(27.432,fielder.arm)*.84+27.432/(26+fielder.arm*.112)
          pivot=firstLeg.duration+secondLeg<(1-hitter.pos)/hitter.rate+.035
        }
      }
      const crucial=b===4&&this.outs<2&&this.runs[this.half]+p.runs>=this.runs[1-this.half]-1
      const makeable=lead>(r.forced?-.025:.095)
      const score=(pivot?4:0)+clamp(lead,-1.8,1.65)+(makeable?5:0)+b*.18+(r.forced?.22:0)
        +(crucial&&makeable?4.5:0)+(this.outs===2&&r.forced&&makeable?2:0)
      if(score>best){best=score;target=b}
    }
    return target
  }
  throwTo(base){
    const p=this.play,i=p.holder
    p.queue=0
    const start=this.fielders[i].slice(),target=bases[base]
    if(gap(start,target)<.65){this.putout(base);return}
    p.tag=null
    const th=p.throw=this.routeTo(base)
    if(!th.carry&&th.slot&&p.coast){
      const duration=Math.min(th.motion??th.setup,.29)
      th.stride=p.coast.map(v=>clamp(v*duration*.53*th.slot,-.64,.64))
      th.release[0]+=th.stride[0];th.release[2]+=th.stride[1]
    }
    throwFault(this,th)
    if(base===1&&!th.carry&&!th.relay&&!th.bag&&gap(start,target)>23&&
       (p.pivot||p.pickup?.bare||p.dive||this.defender(i).arm<66)){
      th.scoop=true;th.pocket[1]=.29
    }
    p.route=undefined
    p.routeChangedAt=undefined
    if(!th.carry)p.delivery={index:i,slot:th.slot,at:this.age+th.setup-(th.motion??th.setup),setup:th.motion??th.setup,destination:th.destination}
    p.holder=-1;p.selected=th.receiver
    this.revision++
  }
  putout(base,tagged){
    const p=this.play
    // A turn needs real possession at second. Even if the lead runner
    // beats the throw, the defense can still get the batter at first.
    if(p.turnTwo&&base===2&&!tagged&&!p.throw&&p.holder>=0&&gap(this.fielders[p.holder],bases[2])<.65){
      p.turnTwo=false
      p.queue=p.manualThrow=p.runners.some(r=>!r.start&&!r.out&&r.pos<1)?1:0
      this.revision++
    }
    const r=tagged||p.runners.find(r=>{
      if(r.out||r.scored||!r.retouch&&r.pos===r.goal)return false
      if(r.retouch)return r.start===base
      const force=r.forced&&base===r.min&&r.pos<base
      return force
    })
    if(!r||p.holder<0||p.throw||r.protectedTo&&r.pos<r.protectedTo&&base===r.protectedTo)return
    const force=r.forced&&base===r.min
    if(force||r.retouch){
      if(gap(this.fielders[p.holder],bases[base])>.65)return
    }else{
      const contact=tagAttempt(p,this.fielders,r,this.age)
      if(!contact?.touch)return
      p.tag=contact
    }
    if(force&&!r.retouch&&base>1&&!r.slide&&r.velocity>.15&&base>r.pos&&base-r.pos<.15){
      r.slide={base,force:true,start:this.age,style:r.slideStyle||'feet',duration:1.08*(base-r.pos)/r.velocity,pace:r.velocity*27.432}
    }
    if(force&&base===2&&!r.retouch&&r.pos>1.78&&this.outs<2){
      p.pivot={index:p.holder,at:this.age,start:r.start,pos:r.pos}
    }
    if(this.hitting&&base===1&&force&&!r.start&&p.ground&&!p.dropped&&p.error==null&&
        p.runners.length===1&&p.pickup?.base===1&&!p.caught&&r.velocity>0){
      // Runner position follows the hips. Measure the lead cleat at the front edge of the bag.
      const timeLeft=(1-r.pos)/r.velocity
      const toe=.21+.13*Math.cos((r.meters||0)*Math.PI/1.86)
      const margin=timeLeft-(toe+.19)/(27.432*r.velocity)-Math.max(0,p.pickup.at-(this.age-1/120))
      if(timeLeft<.145)beforeCall(this,'first',margin)
    }
    if(force&&base===1&&!r.start&&!r.retouch&&!p.caught)r.throughFirst=true
    if(r.start&&force&&!r.retouch)p.choice=true
    ;(p.outTouches??=[]).push(p.touches?.length||1)
    r.out=true;r.outAt=this.age;p.outs++;this.outs++
    if(r===p.runners[p.focus])p.focus=-1
    const ruling=(r.retouch?'Appeal at ':force?'Force at ':'Tag at ')+atBase[base]
    p.ruling={at:this.age,base,runner:r.start,appeal:!!r.retouch,tag:!force&&!r.retouch,label:ruling}
    p.log.push(ruling)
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
    p.finishPos=p.runners.at(-1).pos
    for(const r of p.runners){
      if(r.scored||r.out)continue
      if(this.canWalkOff&&this.score[1].runs+p.runs>this.score[0].runs)r.pos=Math.floor(r.pos)
      const b=Math.round(r.pos)
      if(b>=1&&b<=3)this.on[b-1]=r.player
    }
    if(this.canWalkOff)p.runs=Math.min(p.runs,Math.max(0,this.score[0].runs-this.score[1].runs+1))
    for(const r of p.runners.filter(r=>r.scored).slice(0,p.runs))this.scoreRun(r.player)
    const hitter=p.runners.at(-1)
    p.sacBunt=p.bunt&&hitter.out&&!p.caught&&p.outs===1&&this.outs<3&&p.runners.some(r=>r.start&&!r.out&&(r.scored||r.pos>=r.start+1))
    // A tag while stretching a hit does not erase a base already earned.
    // Do not round an unfinished advance up to a double or triple.
    const earned=Math.floor(hitter.pos)
    if(earned>=1&&!p.caught&&!p.choice&&!p.dropped&&p.error==null&&!p.sacBunt){
      p.hit=true;p.hitBases=earned;this.score[this.half].hits++
    }
    p.insideHomer=!!(p.hit&&hitter.scored&&p.runs)
    if(p.dropped)return this.result(hitter.out?'Strikeout · Thrown out':'Dropped third strike','Uncaught strike three',true)
    const msg=p.sacBunt?(p.squeeze&&p.runs?'Safety squeeze':'Sacrifice bunt'):p.insideHomer?'Inside-the-park home run!':p.caught&&p.runs&&p.outs===1?'Sacrifice fly':p.outs>1?(p.outs===3?'Triple play!':'Double play!'):p.log[0]||['Safe','Single','Double','Triple','Inside the park!'][Math.round(hitter.pos)]
    this.result(msg,(p.runs?p.runs+' run'+(p.runs===1?'':'s')+' scored  ·  ':'')+Math.round(p.speed*2.237)+' MPH off the bat',true)
  }
}
export {atBase,names}
