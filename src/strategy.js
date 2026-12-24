import {appearanceSeed} from './appearance.js'

export const pitches=[
  {name:'Fastball',speed:96,dx:0,dy:.04},
  {name:'Slider',speed:86,dx:.35,dy:.13},
  {name:'Curveball',speed:78,dx:-.18,dy:.43},
  {name:'Changeup',speed:82,dx:-.09,dy:.25},
  {name:'Sinker',speed:93,dx:-.28,dy:.2},
  {name:'Cutter',speed:91,dx:.22,dy:.09},
  {name:'Splitter',speed:87,dx:-.05,dy:.38},
  {name:'Sweeper',speed:82,dx:.5,dy:.19}
]
const combinations=[[0,1,2,3],[4,5,2,6],[0,7,5,3],[4,1,6,3],[0,5,2,6],[0,7,2,4]]
export function repertoire(player){
  const seed=appearanceSeed(player.id)
  return combinations[(seed>>>12)%combinations.length].map((n,i)=>{
    const p=pitches[n],grade=(seed>>>(i*5))%11-5
    return {...p,speed:p.speed+Math.round(grade*.45),dx:p.dx*(1+.04*grade),dy:p.dy*(1+.03*grade)}
  })
}

export function manageCPU(g){
  if(g.balls+g.strikes||g.opts.practice)return
  const late=g.inning>=Math.max(2,g.opts.innings-1), diff=g.runs[g.half]-g.runs[1-g.half]
  if(g.hitting){
    const staff=g.defense.pen
    const protect=late&&diff<=0&&diff>=-3
    const pressure=g.on.filter(Boolean).length>=2&&Math.abs(diff)<4
    const threshold=protect?55:pressure?41:25
    if(staff.length&&g.energy<threshold){
      const arm=staff.reduce((a,b)=>a.arm>b.arm?a:b)
      const selected=protect||pressure?arm:staff[0]
      staff.splice(staff.indexOf(selected),1)
      g.defense.roster[9]={...selected,relief:true}
      g.score[1-g.half].stint=0;g.confidence=64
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
export const jump=(g,i)=>(i===g.steal||i===1&&g.doubleSteal)&&g.pitch?Math.max(0,g.pitch.wind+g.pitch.travel-(g.stealAt??.55))*runnerRate(g.on[i-1]):0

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
