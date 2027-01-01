import {teams} from './data/teams.js'
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export const styles=['Balanced','Power','Small ball','Run prevention']
export function staffCard(s,i){
  return s.leadership?.[i]??{name:teams[i].manager,style:i%4,since:s.history[0]?.year??s.year,xp:0}
}
export function candidates(s,i){
  const used=new Set(teams.map(t=>staffCard(s,t.index).name))
  const names=teams.map(t=>t.manager.split(' '))
  return styles.map((_,k)=>{
    const a=(i*11+k*7+s.year)%50
    let b=(a+13+k)%50
    while(used.has(names[a][0]+' '+names[b][1]))b=(b+1)%50
    const name=names[a][0]+' '+names[b][1];used.add(name)
    return {name,style:k,since:s.year,xp:0}
  })
}
export function hireManager(s,i,k){
  const candidate=candidates(s,i)[k]
  if(!candidate)return false
  ;(s.leadership??={})[i]=candidate
  return true
}
export function clubhouse(s,i){
  const line=s.table[0][i],recent=line.last.reduce((a,b)=>a+b,0)
  const ids=s.clubs[i][0],mates=ids.map(id=>s.people[id])
  const continuity=mates.filter(p=>p.homeClub===i).length/ids.length
  const staff=staffCard(s,i)
  const chemistry=clamp(Math.round(44+continuity*22+Math.min(12,(s.year-staff.since)*3)+
    (recent-line.last.length/2)*3+Math.min(8,staff.xp/20)),20,98)
  return {chemistry,staff,grade:Math.min(5,1+Math.floor(staff.xp/70))}
}
export function morale(s,p,chemistry){
  const l=s.lines[p.uid]||{},playing=p.level===0&&p.pos!==9&&s.day>12&&!(l.g>s.day*.4)
  return clamp(Math.round(chemistry+(p.trait==='Leader'?5:0)+(s.streak[p.uid]||0)-Number(playing)*12-(p.request?.year===s.year&&p.request.club===p.club?8:0)-(p.injury?9:0)+(p.extended===s.year?8:0)),10,99)
}
export function coached(s,i,p,room){
  const {staff,grade,chemistry}=room
  const boost=1+Math.floor(grade/2),mood=morale(s,p,chemistry)
  const delta=mood>=78?1:mood<42?-2:0
  const change=(k,n)=>{p[k]=clamp(p[k]+n,32,99)}
  if(staff.style===1)change('power',boost)
  if(staff.style===2){change('speed',boost);change('contact',1)}
  if(staff.style===3){change('field',boost);if(p.pos===9)change('arm',1)}
  if(staff.style===0&&grade>1)change(p.pos===9?'arm':'contact',1)
  change(p.pos===9?'arm':'contact',delta)
  return p
}
export function developStaff(s,i,won){
  const staff=staffCard(s,i)
  staff.xp+=won?2:1
  ;(s.leadership??={})[i]=staff
}
export function tradeYears(s,sent,received){
  const total=(list,y)=>list.reduce((n,p)=>n+(p.years>y?p.salary:0),0)
  return [0,1,2].map(y=>({year:s.year+y,delta:Math.round((total(received,y)-total(sent,y))*10)/10}))
}
export function bestGames(s,id){
  const result=[]
  for(const season of [...s.history,s]){
    const boxes=season.boxes||[]
    for(const [day,slate] of boxes.entries())for(const game of slate){
      const row=game.players.find(p=>p[0]===id)
      if(!row)continue
      const [,side,ab,h,hr,rbi,outs,er,so]=row
      if(!outs&&!h&&!rbi)continue
      const score=outs?outs*.55+so*1.5-er*2:h*2+hr*4+rbi
      const text=outs?Math.floor(outs/3)+'.'+outs%3+' IP · '+so+' K · '+er+' ER':h+' for '+ab+' · '+hr+' HR · '+rbi+' RBI'
      result.push({year:season.year,day:day+1,score,text,vs:teams[side?game.a:game.b].id,runs:game.runs.join('–')})
    }
  }
  return result.sort((a,b)=>b.score-a.score).slice(0,8)
}
export function seasonBest(s,key){
  const rows=[]
  for(const h of s.history)for(const [id,club,line] of h.lines||[])if(line[key]>0)rows.push([h.year,id,club,line[key]])
  for(const [id,line] of Object.entries(s.lines))if(line[key]>0)rows.push([s.year,+id,s.people[id].club,line[key]])
  return rows.sort((a,b)=>b[3]-a[3]||a[0]-b[0]).slice(0,10)
}
