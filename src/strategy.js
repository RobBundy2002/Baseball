import {losingCommand} from './pitching-decisions.js'
import {catcherSign} from './scouting.js'
import {pitchBreak} from './batting.js'
import {appearanceSeed} from './appearance.js'

export const pitches=[
  {name:'Fastball',speed:96,dx:0,dy:.04},
  {name:'Slider',speed:86,dx:.35,dy:.13},
  {name:'Curveball',speed:78,dx:.18,dy:.43},
  {name:'Changeup',speed:82,dx:-.09,dy:.25},
  {name:'Sinker',speed:93,dx:-.28,dy:.2},
  {name:'Cutter',speed:91,dx:.22,dy:.09},
  {name:'Splitter',speed:87,dx:-.05,dy:.38},
  {name:'Sweeper',speed:82,dx:.5,dy:.19},
  {name:'Circle change',speed:82,dx:-.225,dy:.29},
  {name:'Slurve',speed:81,dx:.31,dy:.34},
  {name:'Two-seam',speed:94,dx:-.35,dy:.105},
  {name:'12-6 curve',speed:76,dx:0,dy:.54},
  {name:'Knuckle curve',speed:82,dx:.13,dy:.425},
  {name:'Gyro slider',speed:88,dx:.11,dy:.195},
  {name:'Forkball',speed:81,dx:-.04,dy:.47},
  {name:'Screwball',speed:78,dx:-.39,dy:.36},
  {name:'Palmball',speed:79,dx:-.14,dy:.31},
  {name:'Knuckleball',speed:71,dx:.03,dy:.2}
]
// Positive dx describes glove-side finish for a right-handed pitcher.
export function pitchDirection(p,hand){
  if(p.name==='Knuckleball')return 'Flutter'
  if(!p.dx)return p.dy>.3?'Down':'Straight'
  return p.dx*(hand==='L'?-1:1)>0?'Left':'Right'
}
const combinations=[
  [0,1,2,3],[4,5,2,6],[0,7,5,3],[4,1,6,3],[0,5,2,6],[0,7,2,4],[4,1,8,5],[0,9,6,8],
  [10,1,11,8],[0,13,12,6],[4,5,14,9],[10,7,15,5],[0,1,11,16],[4,13,8,12],[10,5,7,14],[0,5,17,2]
]
export function repertoire(player){
  const seed=appearanceSeed(player.id)
  const custom=player.pitchMix?.map?.(name=>pitches.findIndex(p=>p.name===name))
  const slots=custom?.length===4&&new Set(custom).size===4&&custom.every(i=>i>=0)
    ?custom:combinations[(seed>>>12)%combinations.length]
  return slots.map((n,i)=>{
    const p=pitches[n],grade=(seed>>>(i*5))%11-5
    return {...p,lateBreak:((seed>>>(i*4+3))%17-8)*.012,speed:p.speed+Math.round(grade*.45),dx:p.dx*(1+.04*grade),dy:p.dy*(1+.03*grade)}
  })
}

export function tunnelDeception(a,b){
  const middle=p=>{
    const [dx,dy]=pitchBreak(p,.55)
    return [p.x*.284*.55+dx,p.y*.432*.55+dy]
  }
  const [ax,ay]=middle(a),[bx,by]=middle(b)
  const early=Math.hypot(ax-bx,ay-by)
  const late=Math.hypot((a.x-b.x)*.284,(a.y-b.y)*.432)
  return Math.max(0,1-early/.105)*Math.min(1,Math.max(0,(late-early-.075)/.22))
}

// Sequence off the last pitches to this hitter. Stay away from a recently
// punished location, mix speeds and look for a grounder with a force at second.
export function pitchPlan(g,random=Math.random){
  const arsenal=g.arsenal
  const history=g.heat.slice(-48).filter(p=>p.id===g.hitter.id&&p.pitcherId===g.pitcher.id)
  const last=history.at(-1),contact=history.findLast(p=>p.hit)
  const behind=g.balls>g.strikes,finish=g.strikes===2&&!behind
  const doublePlay=!!g.on[0]&&g.outs<2
  const previousLow=last?.y<-.38&&last.mph<88
  const previousHigh=last?.y>.38&&last.mph>=90
  const sign=catcherSign(g)
  const weights=arsenal.map((p,i)=>{
    let score=i===0?(behind?6:finish?1:3):1.35
    if(sign.pitch.name===p.name)score*=g.hitter.spray?1.68:1.12
    if(doublePlay&&['Sinker','Two-seam','Splitter','Changeup','Circle change','Forkball'].includes(p.name))score*=1.74
    if(p.name==='Knuckleball')score*=behind?.65:1.85
    if(finish&&p.dy>.3)score*=1.44
    if(last?.type===p.name)score*=history.at(-2)?.type===p.name?.12:.45
    if(last?.mph>92&&p.speed<85)score*=1.4
    if(!behind){
      if(previousHigh&&p.dy>.18)score*=1.45
      if(previousLow&&!doublePlay&&p.speed>=90&&p.dy<.18)score*=1.65
      if(finish&&history.some(h=>h.chased&&h.type===p.name))score*=1.38
      if(history.filter(h=>h.hit&&h.type===p.name).length>=2)score*=.52
    }
    if(last&&finish&&Math.abs(last.mph-p.speed)>10)score*=1.23
    if(behind&&g.balls===3&&p.dy>.28)score*=.69
    if(last?.hit&&last.type===p.name)score*=.54
    if(g.pitcher.throws===g.hitter.bats&&['Slider','Sweeper','Gyro slider','Slurve'].includes(p.name))score*=1.31
    return score
  })
  let draw=random()*weights.reduce((sum,v)=>sum+v,0)
  const index=Math.max(0,weights.findIndex(w=>(draw-=w)<=0))
  const pitch=arsenal[index],away=g.hitter.bats==='L'?-1:1
  const low=doublePlay||pitch.dy>.18
  const zone=contact&&Math.abs(contact.x)>.32?-Math.sign(contact.x):random()<(sign.away?.82:.65)?away:-away
  const elevate=finish&&!low&&previousLow&&pitch.speed>=90
  return {pitch,zone,low,finish,behind,elevate}
}
export function stealChance(g){
  if(g.opts.multiplayer||!g.stealBase||g.opts.practice)return 0
  const runner=g.on[g.stealBase-1],catcher=g.defender(1)
  const diff=g.runs[g.half]-g.runs[1-g.half]
  if(runner.speed<72||diff>=4||diff< -2||g.on[2]||g.balls===3&&g.strikes<2)return 0
  const margin=runner.speed-catcher.arm+(g.pitcher.throws==='L'?-9:3)
  return Math.max(.004,Math.min(.23,.055+margin*.004))*(g.stealBase===2?.38:1)*(g.offense.approach===2?1.6:g.offense.approach===1?.67:1)
}
export function manageCPU(g){
  if(g.balls+g.strikes||g.opts.practice)return
  const late=g.inning>=Math.max(2,g.opts.innings-1), diff=g.runs[g.half]-g.runs[1-g.half]
  if(g.hitting){
    const staff=g.defense.pen
    const protect=late&&diff<=0&&diff>=-3
    const pressure=g.on.filter(Boolean).length>=2&&Math.abs(diff)<4
    const mound=g.score[1-g.half]
    const trouble=Math.max(0,55-(g.confidence??64))
    const workload=Math.min(10,(g.pitcher.load||0)*.22)
    const threshold=(protect?55:pressure?41:25)+(g.defense.approach===3?9:g.defense.approach===1?-4:0)+workload+trouble*(pressure?.46:.22)
    const struggling=losingCommand(g.stats.get(g.pitcher.id),g.pitcher.relief,g.inning)
    if(staff.length&&(struggling||g.energy<threshold)){
      const upcoming=[0,1,2].map(i=>g.offense.roster[(g.score[g.half].order+i)%9])
      const role=protect?(g.inning>=g.opts.innings?'Closer':'Setup'):late||pressure?'Middle':'Long relief'
      const matchup=arm=>arm.arm+.095*arm.field+
        upcoming.reduce((v,h,i)=>v+(h?.bats===arm.throws?4-i:0),0)+
        (arm.penRole===role?8:arm.penRole==='Closer'?-9:0)-.29*(arm.load||0)
      const rested=staff.filter(arm=>(arm.load||0)<35)
      const selected=(rested.length?rested:staff).reduce((a,b)=>matchup(a)>=matchup(b)?a:b)
      staff.splice(staff.indexOf(selected),1)
      g.defense.roster[9]={...selected,relief:true}
      mound.stint=0;mound.exposure=0;mound.cold=0;mound.traffic=0;g.confidence=64
      g.events.unshift({name:selected.name,inning:g.label,what:'New pitcher'})
    }
  }else if(late&&diff<=0&&g.offense.bench.length){
    const value=p=>p.contact+(diff<-1?.85:.52)*p.power+(p.bats!==g.pitcher.throws?4:0)
    const sub=g.offense.bench.reduce((a,b)=>value(a)>value(b)?a:b)
    if(value(sub)>value(g.hitter)+5){
      g.offense.roster[g.score[g.half].order%9]=sub
      g.offense.bench.splice(g.offense.bench.indexOf(sub),1)
      g.events.unshift({name:sub.name,inning:g.label,what:'Pinch hitter'})
    }
  }
}

// Re-evaluate only between plate appearances. Never change a pitch in flight.
export function adjustChallenge(g){
  if(!g.opts.adaptive||!g.done||g.opts.practice)return
  const success=!!g.play?.hit||g.msg==='Walk'
  g.form=(g.form||0)*.81+(g.hitting?1:-1)*((success?1:0)-.33)
  if(Math.abs(g.form)>1.2){
    g.opts.level=Math.max(0,Math.min(2,g.opts.level+Math.sign(g.form)))
    g.form=0
  }
}
export const runnerRate=player=>(6.78+player.speed*.025)/27.432
export function leadDistance(g,i,time=Infinity){
  if(!g.on[i-1]||i!==g.stealBase&&!(g.doubleSteal&&i===1))return 0
  const base=(g.lead||0)/27.432
  if(!g.pitch||g.steal===i||g.doubleSteal)return base
  const f=Math.min(1,Math.max(0,(time-g.pitch.wind)/g.pitch.travel))
  return base+(.52+.006*g.on[i-1].speed)*f*f*(3-2*f)/27.432
}
export function jump(g,i,time=Infinity){
  if(!(i===g.steal||i===1&&g.doubleSteal)||!g.pitch)return 0
  const runner=g.on[i-1]
  const age=Math.max(0,Math.min(time,g.pitch.wind+g.pitch.travel)-(g.stealAt??.55))
  const ramp=.19+.002*(100-runner.speed)
  return (age<ramp?.5*age*age/ramp:age-ramp*.5)*runnerRate(runner)
}

export function handlingError(g,i,dive,height){
  const p=g.play
  if(p.error!=null||p.checked)return false
  p.checked=true
  if(p.speed<27&&dive===0&&height<2)return false
  const risk=(100-g.defender(i).field)*.00043+(p.badHop&&g.age-p.badHop<.5?.17:0)+dive*.036+(height>2?.016:0)
  if(Math.random()>=risk)return false
  p.error=i;p.looseUntil=g.age+.42;p.ground=true
  g.score[1-g.half].errors++
  p.log.push((p.badHop?'Bad hop':height>1.6?'Dropped ball':'Bobble')+' · '+g.defender(i).lastName)
  g.revision++
  return true
}

export function loosePitch(g,edge){
  if(!g.on.some(Boolean)||g.steal||g.outs>=3)return
  const missed=g.pitch.y< -1.48||edge>1.66
  const chance=missed?.16+Math.max(0,edge-1.66)*.15:edge>1.15?(100-g.defender(1).field)*.00035:0
  const block=g.pitch.y< -1.48&&Math.abs(g.pitch.x)<1.25
  if(!chance||Math.random()>=chance*(block?1.28-g.defender(1).field*.009:1)){
    if(block)g.pitch.blocked=true
    return
  }
  g.escape=missed?'Wild pitch':'Passed ball'
  for(let i=2;i>=0;i--){
    const runner=g.on[i]
    if(!runner)continue
    if(i===2){
      g.scoreRun(runner);g.stat(runner).r++;g.stat(g.pitcher).ra++
      if(missed)g.stat(g.pitcher).er++
    }else g.on[i+1]=runner
    g.on[i]=null
  }
}

// Read the game situation before rolling the CPU's timing and aim errors.
export function battingPlan(g,edge,seen){
  const protect=g.strikes===2, take=g.balls===3&&!g.strikes
  const discipline=(g.hitter.contact-70)*.002
  const late=g.inning>=g.opts.innings-1
  const margin=g.score[g.half].runs-g.score[1-g.half].runs
  const drive=!!g.on[2]&&g.outs<2&&Math.abs(margin)<=1
  const rally=late&&margin< -1
  const ahead=g.balls>=2&&g.strikes<2&&g.balls>g.strikes
  const zone=edge<=1, middle=edge<.64
  const base=edge>1.34?(protect?.145:.083)-discipline:!zone?(take?.075:protect?.47:.29)-discipline:protect?.95:take?.21:.76
  const select=!protect&&(ahead||rally)&&!middle
  const level=g.opts.level??1
  const chase=zone?1:[1.42,1,.68][level]??1
  const reach=zone?1:Math.max(.14,1-Math.max(0,edge-1.36)*1.4)
  const chance=(base+(middle?Math.min(.1,seen*.03)+(drive?.09:0):select?-.105:0))*chase*reach
  const power=.29+(g.hitter.power-75)*.005+(ahead&&middle?.18:0)-(rally?.11:0)
  const approach=protect?'protect':drive?'sacrifice':rally?'rally':ahead?'attack':'normal'
  return {approach,chance:Math.max(.018*chase*reach,Math.min(.985,chance)),
    power:protect?.09:Math.max(.05,Math.min(.62,power-(zone?0:.17))),
    spread:protect?.9:rally?.95:1, lift:drive&&!protect?.059:0}
}
