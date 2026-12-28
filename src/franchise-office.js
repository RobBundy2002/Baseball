import {teams,makeRoster,freshName,positionCodes} from './data/teams.js'
import {customize,originalRoster} from './rosters.js'
import {accumulate,statKeys,unpack,rates} from './franchise-stats.js'

export const traits=['contact','power','speed','field','arm']
// Retain the existing 0–499 IDs. Reserves and new draft cohorts have separate ranges.
// Only numeric IDs travel with a save. Club names and customized profiles resolve locally.
const pool=teams.flatMap(t=>t.roster).concat(teams.flatMap(t=>originalRoster(t).slice(10)))
const attributes=p=>traits.map(k=>p[k])
const usedNames=new Set(pool.map(p=>p.name))
function expand(count){
  while(pool.length<count){
    for(const p of makeRoster('Academy-'+pool.length,10)){
      p.name=freshName(p,usedNames)
      usedNames.add(p.name)
      pool.push({...p,hometown:'State League Academy'})
    }
  }
}
export const isReserve=id=>id>=500&&id<800
export const isPitcher=id=>isReserve(id)?(id-500)%6>=3:id%10===9
export const athlete=id=>customize(pool[id])
export const playerName=id=>athlete(id).name
export const role=(s,id)=>{
  if(isReserve(id))return isPitcher(id)?'RP':'BN'
  const slot=s.players[s.clubs[id]]?.indexOf(id)
  return positionCodes[slot]||(isPitcher(id)?'SP':'BAT')
}
export function overall(s,id){
  const weights=isPitcher(id)?[0,0,0,.15,.85]:[.3,.3,.18,.14,.08]
  return Math.round(s.ratings[id].reduce((sum,v,i)=>sum+v*weights[i],0))
}

export function payroll(s,club=s.club){
  return s.players[club].reduce((sum,id)=>sum+s.contracts[id][0],0)
}
export const quote=(s,id)=>Math.max(1,Math.round((overall(s,id)-46)/3))
export function offerCost(s,id,years){
  return Math.max(1,quote(s,id)+2-years)
}
export const officeOpen=s=>s.days.length<49||s.bracket.length===3
export function underCap(s,club,out,cost){
  return payroll(s,club)-s.contracts[out][0]+cost<=s.budgets[club]
}
export function extend(s,slot,years){
  const id=s.players[s.club][slot]
  if(id===undefined||!officeOpen(s)||s.contracts[id][1]!==1||![2,3].includes(years))return false
  const cost=offerCost(s,id,years)
  if(!underCap(s,s.club,id,cost))return false
  s.contracts[id]=[cost,years+(s.bracket.length===3?1:0)]
  return true
}

export function initOffice(s){
  expand(880)
  while(s.ratings.length<880)s.ratings.push(attributes(athlete(s.ratings.length)))
  s.box={};s.career={};s.awards=[];s.injuries={};s.records={}
  s.clubs=s.ratings.map((_,id)=>id<500?-1:id<800?Math.floor((id-500)/6):-1)
  s.players.forEach((roster,club)=>roster.forEach(id=>s.clubs[id]=club))
  s.contracts=s.ratings.map((_,id)=>[quote(s,id),1+id%3])
  s.budgets=teams.map((_,club)=>Math.max(95,payroll(s,club)+8))
  s.free=Array.from({length:80},(_,i)=>800+i)
  s.draft=[];s.draftLog=[];s.drafted=false
  for(const [id,line] of Object.entries(s.batting))accumulate(s,+id,unpack(line))
}
export function validOffice(s){
  if(s.ratings.length===500&&!s.box)initOffice(s)
  const count=s.ratings.length
  const validId=v=>Number.isInteger(v)&&v>=0&&v<count
  const n=(v,hi=100000000)=>Number.isInteger(v)&&v>=0&&v<=hi
  const indexed=(obj,check)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.entries(obj).every(([id,val])=>validId(+id)&&String(+id)===id&&check(val))
  const log=obj=>indexed(obj,a=>{
    // Pre-HBP seasons have two fewer counters. Keep their accumulated totals.
    if(Array.isArray(a)&&a.length===statKeys.indexOf('hbp'))a.push(0,0)
    // Older games have no location breakdown. Never assign those ABs to a side.
    if(Array.isArray(a)&&a.length===statKeys.indexOf('homeAB'))a.push(0,0,0,0)
    return Array.isArray(a)&&a.length===statKeys.length&&a.every(v=>n(v))
  })
  const players=s.players.flat()
  if(count<880||count>50000||count%10!==0||!log(s.box)||!log(s.career)||
    !s.players.every((list,c)=>list.length===10&&list.every((id,i)=>validId(id)&&!isReserve(id)&&isPitcher(id)===(i===9)&&s.clubs[id]===c))||
    !Array.isArray(s.free)||!Array.isArray(s.draft)||![...s.free,...s.draft].every(id=>validId(id)&&!isReserve(id))||
    new Set([...players,...s.free,...s.draft]).size!==players.length+s.free.length+s.draft.length||
    s.clubs.length!==count||!s.clubs.every(c=>c===-1||n(c,49))||
    s.contracts.length!==count||!s.contracts.every(c=>Array.isArray(c)&&c.length===2&&c.every(v=>n(v,500)&&v>0))||
    !indexed(s.injuries,v=>n(v,10))||s.budgets.length!==50||!s.budgets.every(v=>n(v,999))||
    !Array.isArray(s.awards)||!s.awards.every(a=>a.length===3&&a.every(validId))||
    !Array.isArray(s.draftLog)||!s.draftLog.every(a=>a.length===2&&n(a[0],49)&&validId(a[1]))||
    typeof s.drafted!=='boolean'||!s.records||!Object.entries(s.records).every(([key,r])=>statKeys.includes(key)&&Array.isArray(r)&&r.length===3&&validId(r[0])&&n(r[1])&&n(r[2])))return false
  expand(count)
  return true
}

export function sign(s,slot,id,years){
  const old=s.players[s.club][slot]
  if(!officeOpen(s)||!s.free.includes(id)||old===undefined||isPitcher(old)!==isPitcher(id)||
    ![1,2,3].includes(years)||s.injuries[id])return false
  const cost=offerCost(s,id,years)
  if(!underCap(s,s.club,old,cost))return false
  s.free.splice(s.free.indexOf(id),1,old)
  s.players[s.club][slot]=id
  s.clubs[id]=s.club
  s.contracts[id]=[cost,years+(s.bracket.length===3?1:0)]
  return true
}

// A reserve covers a player during a short injury. Injured players cannot be subbed in.
export function activeLineup(s,club){
  const roster=[...s.players[club]],reserves=Array.from({length:6},(_,i)=>500+club*6+i)
  roster.forEach((id,i)=>{
    if(!s.injuries[id])return
    const index=i<9?reserves.findIndex(n=>!isPitcher(n)):reserves.findIndex(isPitcher)
    if(index>=0)roster[i]=reserves.splice(index,1)[0]
  })
  return {roster,reserves}
}

export function medicalDay(s,results,rng){
  for(const id of Object.keys(s.injuries))if(--s.injuries[id]<=0)delete s.injuries[id]
  for(const [a,h] of results)for(const club of [a,h]){
    if(rng()>=.066)continue
    const roster=s.players[club]
    const id=roster[Math.floor(rng()*10)]
    if(id===undefined||s.injuries[id]||roster.filter(k=>s.injuries[k]).length>=2)continue
    s.injuries[id]=2+Math.floor(rng()*4)
  }
}

export function treat(s,id){
  if(!s.players[s.club].includes(id)||!s.injuries[id]||s.points<2)return false
  s.points-=2
  if(--s.injuries[id]===0)delete s.injuries[id]
  return true
}

// Match starter and reserve appearances by the stable string IDs carried into Game.
export function recordBox(s,away,home,{runs,stats}){
  if(!(stats instanceof Map))return
  for(const [index,club] of [away,home].entries()){
    const {roster,reserves}=activeLineup(s,club)
    const lines=[...roster,...reserves].map(id=>[id,stats.get(pool[id].id)]).filter(([,line])=>line)
    const arms=lines.filter(([,v])=>v.outs||v.pitches)
    const decision=arms.slice().sort((a,b)=>b[1].outs-a[1].outs)[0]
    const margin=runs[index]-runs[1-index]
    for(const [id,line] of lines){
      if(line.hr>0){
        // Preserve a compact highlight for seven rounds, using roster
        // indices only. Display names always come from the local club.
        const day=s.days.length+s.bracket.length
        s.weekly=(Array.isArray(s.weekly)?s.weekly:[]).filter(row=>Array.isArray(row)&&row[0]>day-7)
        s.weekly.push([day,id,club,line.hr,line.rbi||0,away,home,...runs])
      }
      const split=index?'home':'road'
      const values={...line,g:1,[split+'AB']:line.ab,[split+'Hits']:line.h}
      if(decision?.[0]===id)values[margin>0?'w':'l']=1
      else if(margin>0&&margin<=3&&arms.at(-1)?.[0]===id&&line.outs)values.sv=1
      accumulate(s,id,values)
    }
  }
}

export function leaders(s,career=false){
  return Object.entries(career?s.career:s.box).map(([id,line])=>({id:+id,...rates(unpack(line))}))
}
export function closeSeason(s){
  const rows=leaders(s)
  const best=fn=>rows.slice().sort((a,b)=>fn(b)-fn(a))[0].id
  s.awards.push([
    best(v=>v.h+v.hr*4+v.bb*.7+v.rbi+v.r+v.sb*.8-v.cs-v.k*.1),
    best(v=>v.outs+v.so+v.w*3-v.er*3-v.bba-v.ha),
    best(v=>v.assists*2+v.po*.5+v.dp*2-v.errors*5)
  ])
  for(const key of ['hr','h','rbi','sb','w','so','po','assists']){
    const id=best(v=>v[key]),score=rows.find(r=>r.id===id)[key]
    if(score>(s.records[key]?.[2]??-1))s.records[key]=[id,s.year,score]
  }
}

function select(s,club,slot,id){
  const old=s.players[club][slot]
  s.players[club][slot]=id
  s.clubs[id]=club
  s.free.push(old)
  s.contracts[id]=[1,4] // The first year comes off the books at rollover.
  s.draft.splice(s.draft.indexOf(id),1)
  s.draftLog.push([club,id])
}
function computerDraft(s,club){
  const low=s.players[club].slice(0,9).sort((a,b)=>overall(s,a)-overall(s,b))[0]
  const pitcher=s.players[club][9]
  const fits=s.draft.map(id=>({id,old:isPitcher(id)?pitcher:low}))
  fits.sort((a,b)=>(overall(s,b.id)-overall(s,b.old))-(overall(s,a.id)-overall(s,a.old)))
  const {id,old}=fits[0]
  select(s,club,s.players[club].indexOf(old),id)
}

export function draftDay(s,rows){
  s.drafted=false
  s.draftLog=[]
  const start=s.ratings.length
  expand(start+80)
  for(let i=0;i<80;i++){
    const id=start+i
    s.draft.push(id);s.contracts.push([1,4]);s.clubs.push(-1)
    s.ratings.push(attributes(pool[id]))
  }
  for(const row of rows.slice().reverse()){
    if(row.club===s.club)break
    computerDraft(s,row.club)
  }
}

export function draftPlayer(s,slot,id,rows){
  if(!s.draft.includes(id)||s.drafted||s.bracket.length!==3||s.players[s.club][slot]===undefined||isPitcher(id)!==(slot===9))return false
  select(s,s.club,slot,id)
  for(const row of rows.slice().reverse().slice(s.draftLog.length))computerDraft(s,row.club)
  s.drafted=true
  return true
}

export function rollover(s,rows){
  if(!s.drafted){
    computerDraft(s,s.club)
    for(const row of rows.slice().reverse().slice(s.draftLog.length))computerDraft(s,row.club)
  }
  s.free.push(...s.draft)
  s.draft=[];s.drafted=false;s.injuries={}
  for(const [club,roster] of s.players.entries())roster.forEach((id,i)=>{
    const deal=s.contracts[id]
    if(--deal[1]>0)return
    if(club!==s.club){deal[1]=2;return}
    // Expiring players enter free agency. Fill vacant slots within the team's remaining budget.
    const choices=s.free.filter(n=>isPitcher(n)===isPitcher(id)&&quote(s,n)<=deal[0]).sort((a,b)=>overall(s,b)-overall(s,a))
    const next=choices[0]??s.free.find(n=>isPitcher(n)===isPitcher(id))
    deal[1]=1
    if(next===undefined)return
    s.free[s.free.indexOf(next)]=id
    s.contracts[next]=[Math.min(deal[0],quote(s,next)),2]
    s.clubs[next]=club
    roster[i]=next
  })
  s.box={}
}
