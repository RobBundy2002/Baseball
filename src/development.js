import {teams} from './data/teams.js'

export const facilities={contact:'Batting cages',power:'Strength room',speed:'Sprint track',field:'Fielding lab',arm:'Pitching lab',medical:'Sports medicine'}
export const facilityLevel=(s,club,key)=>s.facilities?.[club]?.[key]??0
export const credits=(s,club)=>3-(s.facilities?.[club]?.season===s.year?s.facilities[club].spent:0)
export function upgrade(s,club,key){
  if(!s.clubs[club]||!Object.hasOwn(facilities,key)||credits(s,club)<=0||facilityLevel(s,club,key)>=3)return false
  const f=(s.facilities??={})[club]??={}
  if(f.season!==s.year){f.season=s.year;f.spent=0}
  f.spent++;f[key]=(f[key]||0)+1
  return true
}
export function assign(s,club,id,skill){
  const p=s.people[id]
  if(!p||p.club!==club||p.level<0||!s.clubs[club][p.level].includes(id)||skill==='medical'||!facilityLevel(s,club,skill)||!Object.hasOwn(facilities,skill))return false
  const slots=(s.training??={})[club]??={}
  for(const k in slots)if(slots[k]===id)delete slots[k]
  slots[skill]=id
  return true
}
export function trainingDay(s,random){
  for(const [club,slots] of Object.entries(s.training||{})){
    for(const [skill,id] of Object.entries(slots)){
      const p=s.people[id]
      if(!p||p.club!==+club||p.level<0||!Object.hasOwn(facilities,skill)||skill==='medical'){delete slots[skill];continue}
      if(p.injury||p[skill]>=Math.min(99,p.potential+6))continue
      // Gradual gains for consistent training. Rest players through rehab.
      if(p.recovered!=null&&s.day-p.recovered<4)continue
      const sessions=(p.trainingLog||[]).filter(row=>row.year===s.year&&row.skill===skill).length
      const room=Math.max(0,p.potential-p[skill])
      const gain=(1+Math.min(.35,room*.012))/(1+sessions*.32)
      if(random()<facilityLevel(s,club,skill)*.085*gain){
        p[skill]++
        const log=p.trainingLog??=[]
        log.unshift({skill,year:s.year,day:s.day+1,grade:p[skill]})
        log.length=Math.min(12,log.length)
      }
    }
  }
}

// Aggregate archived player seasons. A player traded during the year still
// has a single line for that year. Include current season once.
export function careerLeaders(s,key){
  const rows=new Map()
  const record=(year,id,line)=>{
    const tally=rows.get(id)||{id,start:year,end:year,sum:0,ab:0,h:0,outs:0,er:0,seasons:0}
    tally.end=year;tally.sum+=line[key]||0;tally.seasons++
    for(const k of ['ab','h','outs','er'])tally[k]+=line[k]||0
    rows.set(id,tally)
  }
  for(const season of s.history)for(const [id,,line] of season.lines||[])record(season.year,+id,line)
  for(const [id,line] of Object.entries(s.lines))record(s.year,+id,line)
  const era=key==='era',avg=key==='avg'
  return [...rows.values()].filter(p=>era?p.outs>=900:avg?p.ab>=1000:p.sum>0).map(p=>({
    ...p,score:era?p.er*27/p.outs:avg?p.h/p.ab:p.sum
  })).sort((a,b)=>(era?1:-1)*(a.score-b.score)||b.seasons-a.seasons||a.id-b.id).slice(0,20)
}

export function clubStories(s,club){
  const titles=s.history.filter(row=>row.winner===club)
  const last=s.history.at(-1)?.standings?.[club],now=s.table[0][club]
  const items=[]
  if(titles.length)items.push(titles.at(-1).year===s.year-1?'Defending States Cup champions':titles.length+' titles · Last won in '+titles.at(-1).year)
  if(last)items.push('Last season · '+last.w+' wins and '+last.l+' losses')
  if(Math.abs(now.streak)>=3)items.push(Math.abs(now.streak)+(now.streak>0?' straight wins':' consecutive losses'))
  if(last&&now.w>last.w)items.push((now.w-last.w)+' wins above last season’s total')
  if(now.last.length>=5)items.push('Last '+now.last.length+' · '+now.last.filter(Boolean).length+' wins')
  return items
}

// Feed league careers and this head-to-head matchup to the same booth as
// Play Now, without blending results across local league slots.
export function matchupMemory(s,away,home){
  const pair=g=>g.a===away&&g.b===home||g.a===home&&g.b===away
  for(const season of [s,s.history?.at(-1)]){
    const game=season?.boxes?.findLast(day=>day.some(pair))?.find(pair)
    if(game)return {winner:teams[game.runs[0]>game.runs[1]?game.a:game.b].id,
      margin:Math.abs(game.runs[0]-game.runs[1]),year:season.year}
  }
}

// Use the latest move for each player, even when a package had several names.
export function transactionNotes(s,away,home){
  const notes={},seen=new Set()
  function visit(ids,from,to,label){
    for(const id of ids){
      if(seen.has(id))continue
      seen.add(id)
      const p=s.people[id]
      if(!p||p.club!==to||![away,home].includes(to))continue
      notes[id]=[away,home].includes(from)?'Facing former club · '+teams[from].nickname:
        label+' from '+teams[from].state
    }
  }
  for(const [day,x,y,a,b,left,right] of (s.deals||[]).slice().reverse()){
    visit(left||[x],a,b,'Traded on day '+(day+1))
    visit(right||[y],b,a,'Traded on day '+(day+1))
  }
  const previous=s.history?.at(-1)
  for(const [id,a,b] of previous?.signings||[])visit([id],a,b,'Offseason signing')
  for(const r of (s.rounds||[]).at(-1)||[]){
    if(![away,home].includes(r.high)||![away,home].includes(r.low))continue
    const lines=new Map()
    for(const [a,b,,,day] of r.results||[]){
      const game=s.boxes[day]?.find(g=>g.a===a&&g.b===b)
      for(const [id,,ab,h,hr] of game?.players||[]){
        if(!ab)continue
        const line=lines.get(id)||{ab:0,h:0,hr:0}
        line.ab+=ab;line.h+=h;line.hr+=hr;lines.set(id,line)
      }
    }
    for(const [id,{ab,h,hr}] of lines)notes[id]='This series · '+h+' for '+ab+(hr?' · '+hr+' HR':'')
  }
  return notes
}
export function broadcastNotes(s,away,home){
  const notes={}
  for(const club of [away,home])for(const id of s.clubs[club][0]){
    const now=s.lines[id]||{},career=s.career[id]||{}
    if(s.streak[id]>=5)notes[id]=s.streak[id]+'-game hitting streak'
    for(const [key,step,label] of [['h',100,'hits'],['hr',50,'home runs'],['rbi',100,'RBI']]){
      const n=career[key]||0,remaining=step-n%step
      if(n&&remaining<=2)notes[id]=remaining+' away from '+(n+remaining)+' career '+label
    }
    if(notes[id])continue
    const previous=s.history.at(-1)
    if(previous?.champions?.includes(id))notes[id]=previous.year+' States Cup champion'
    if(now.hr&&now.hr===s.records?.['Season homers']?.amount)notes[id]='Tied the league record with '+now.hr+' home runs'
    if(s.people[id].debutClub===(club===away?home:away))notes[id]='Facing the club that gave them their debut'
  }
  return notes
}
