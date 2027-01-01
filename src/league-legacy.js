import {teams} from './data/teams.js'

// Normalize against the run environment in the season a player actually played.
// Higher is better for hitters. Lower is better for pitchers.
export function eraIndex(p,line,league){
  const pitch=p.pos===9,n=pitch?'er':'h',d=pitch?'outs':'ab'
  if(!(line?.[d]>0&&league?.[d]>0&&league[n]>0))return null
  return Math.round(100*line[n]*league[d]/(line[d]*league[n]))
}
export function seasonContext(s){
  const total={h:0,ab:0,er:0,outs:0}
  for(const row of Object.values(s.lines))for(const k of Object.keys(total))total[k]+=row[k]||0
  return total
}
export function playerHistory(s,id){
  const p=s.people[id],mates=new Map(),years=[]
  for(const h of [...s.history,s]){
    const now=h===s
    const row=now?s.lines[id]&&[id,p.club,s.lines[id]]:h.lines?.find(r=>r[0]===id)
    const trades=[]
    for(const [day,a,b,left,right,L,R] of h.deals||[]){
      if((L??[a]).includes(id))trades.push([day+1,left,right])
      if((R??[b]).includes(id))trades.push([day+1,right,left])
    }
    const badge=(h.awards||[]).filter(r=>r[1]===id).map(r=>r[0])
    if(p.debut===h.year)badge.unshift('Debut')
    if(p.inducted===h.year)badge.push('Hall of Fame')
    if(p.retired===h.year)badge.push('Retired')
    if(p.managerSince!=null&&p.managerSince===h.year)badge.push('Manager · '+teams[p.managerClub].id)
    const ring=h.winner!=null&&(h.champions??(now?s.clubs[h.winner][0]:[])).includes(id)
    if(ring)badge.push('States Cup')
    if(!row&&!badge.length&&!trades.length)continue
    const club=row?.[1]??p.club,line=row?.[2]
    const index=eraIndex(p,line,now?seasonContext(s):h.leagueTotals)
    years.push({year:h.year,club,line,index,badge,trades})
    if(!line)continue
    const peers=now?(s.clubs?.[club]?.[0]||[]).filter(uid=>s.lines[uid]):h.lines.filter(r=>r[1]===club).map(r=>r[0])
    for(const uid of peers){
      if(uid===id)continue
      const m=mates.get(uid)??{id:uid,years:[],titles:0}
      m.years.push(h.year)
      if(ring&&(h.champions??peers).includes(uid))m.titles++
      mates.set(uid,m)
    }
  }
  return {years,mates:[...mates.values()].sort((a,b)=>b.years.length-a.years.length||b.titles-a.titles)}
}

export function alumniPool(s,team){
  const used=new Set(Object.values(s.leadership||{}).map(x=>x.alumnus))
  return s.people.filter(p=>p.retired&&p.retired<s.year&&!used.has(p.uid)&&
    !Object.values(s.trainers||{}).includes(p.uid)&&!Object.values(s.coaches||{}).includes(p.uid))
    .map(p=>{
      const l=s.career[p.uid]||{},style=p.pos===9?3:l.hr>l.sb*1.5?1:p.speed>=73?2:0
      return {name:p.name,alumnus:p.uid,style,since:s.year,xp:Math.min(160,Math.floor((l.g||0)/14)),
        score:(p.club===team?1200:0)+(p.inducted?800:0)+(l.g||0)}
    }).sort((a,b)=>b.score-a.score)
}
export function signAlumnus(s,club,id){
  const candidate=alumniPool(s,club).find(p=>p.alumnus===id)
  if(!candidate||!teams[club])return false
  ;(s.leadership??={})[club]=candidate
  const p=s.people[id]
  if(!p.managerSince){p.managerSince=s.year;p.managerClub=club}
  return true
}

// Rank all major-league careers, including active players. Use the same
// career evaluation as the ballot, scaled to the bar for each role.
export function allTimeTeam(s,evaluate,minimum){
  const ranked=[]
  for(const p of s.people){
    const l=s.career[p.uid]
    if(!l||!(p.pos===9?l.outs:l.ab))continue
    const score=evaluate(p,l)/minimum(p)
    ranked.push({id:p.uid,pos:p.pos,score,g:l.g||0,starts:l.gs??(l.outs>=9*(l.g||1)?l.g:0)})
  }
  ranked.sort((a,b)=>b.score-a.score||b.g-a.g||a.id-b.id)
  const lineup=Array.from({length:8},(_,i)=>ranked.find(r=>r.pos===i))
  lineup.push(ranked.find(r=>r.pos!==9&&!lineup.includes(r)))
  const rotation=ranked.filter(r=>r.pos===9&&r.starts>0).slice(0,3)
  return {top:ranked.slice(0,10),lineup,rotation}
}

export function reviewRoles(s,notify){
  for(const [club,org] of s.clubs.entries()){
    const active=org[0].map(id=>s.people[id])
    for(const p of active){
      if(p.request&&p.request.year===s.year&&p.request.club===club&&
        ((s.lines[p.uid]?.g||0)-p.request.g>=5||p.extended===s.year)){
        delete p.request
        notify(p,'withdraws a trade request','The club found a larger role.')
      }
    }
    if(s.day<29||s.day>=74||active.some(p=>p.request?.year===s.year))continue
    const candidate=active.filter(p=>p.pos!==9&&p.age>=23&&!p.injury&&!(p.missed>4)&&
      p.manualYear!==s.year&&p.extended!==s.year&&p.asked!==s.year&&
      Math.max(p.contact,p.power)>=77&&(s.lines[p.uid]?.g||0)<(s.day+1)*.24)
      .sort((a,b)=>b.contact+b.power-a.contact-a.power)[0]
    if(!candidate||((candidate.uid+s.year+Math.floor(s.day/10))%4)!==0)continue
    const g=s.lines[candidate.uid]?.g||0
    candidate.request={club,year:s.year,day:s.day,g}
    candidate.asked=s.year
    notify(candidate,'asks for a trade',g+' appearances in '+(s.day+1)+' games. Give them five more appearances or negotiate a move.')
  }
}
