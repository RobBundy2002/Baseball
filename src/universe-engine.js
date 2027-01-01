import {pitchingBook,pitchingDecisions} from './pitching-decisions.js'
import {trainingDay,facilityLevel} from './development.js'
import {teams,makeRoster,freshName,positionCodes,isLocalStarter} from './data/teams.js'
import {rosterFor,hasEdits,skills} from './rosters.js'
import {simulateGame,newStatLine,rates,statKeys} from './franchise-stats.js'
import {groups,conference,calendar,needed,affiliate,occasions,stages} from './universe-data.js'
import {clubhouse,coached,developStaff,tradeYears,morale} from './universe-staff.js'
import {snapshotSeasonArchive} from './universe-archive.js'

import {reviewRoles} from './league-legacy.js'
import {scouting} from './scouting.js'
export const range=n=>Array.from({length:n},(_,i)=>i)
const cap=x=>Math.min(99,Math.max(32,Math.round(x)))
const rand=s=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296)
const pick=(s,n)=>Math.floor(n*rand(s))
const debuts=[['First hit','h'],['First home run','hr'],['First strikeout pitched','so'],['First win','w']]
const add=(a,b)=>{for(const k of statKeys)if(b[k])a[k]=(a[k]||0)+b[k];if(b.gs)a.gs=(a.gs||0)+b.gs}
const empty=()=>({w:0,l:0,rf:0,ra:0,streak:0,last:[]})
export const value=p=>p.pos===9?Math.round(p.arm*.85+p.field*.15):Math.round((p.contact*3+p.power*2+p.speed+p.field+p.arm)/8)
export const role=p=>p.pos===9&&isReserve(p.slot)?'RP':positionCodes[p.pos]
export const stats=(s,id,log='lines')=>rates({...newStatLine(),...s[log][id]})
export const rating=a=>(a.h||0)+(a.hr||0)*2+(a.rbi||0)*.55+(a.r||0)*.5+(a.sb||0)*.5-(a.ab||0)*.15+
  (a.outs||0)*.26+(a.so||0)*.41-(a.er||0)*1.7
const skillTier=p=>p.pos===9?'arm':'contact'
export const salary=p=>Math.max(.7,Math.round((value(p)-43)**2/120*10)/10)
export function log(s,title,detail,club=null,player=null,kind='News'){
  s.news.unshift({day:s.day,year:s.year,title,detail,club,player,kind})
  if(s.news.length>600)s.news.pop()
}
function person(s,original,club,slot,level,custom=false){
  const id=s.people.length
  const pos=slot>12?9:slot>=10?slot-10:slot
  const [firstName,...rest]=original.name.split(' ')
  // Store identities and playing attributes locally. Private likenesses,
  // roster files and walk-up recordings never enter a save.
  const p={...original,firstName,lastName:rest.join(' '),uid:id,club,slot,pos,level,custom,
    homeClub:club,age:level?18+pick(s,7):22+pick(s,12),years:1+pick(s,5),
    hometown:original.hometown||affiliate(club,Math.min(level,3)).city+', '+teams[club].id,
    trait:['Steady','Workhorse','Showman','Captain','Competitor'][pick(s,5)],injury:0}
  delete p.race
  if(custom)p.age=24
  if(level)for(const k of skills)p[k]=cap(p[k]-level*6)
  p.potential=cap(value(p)+(level?5+Math.floor(21*rand(s)**1.6):pick(s,10)))
  p.salary=level?.7:salary(p)
  s.people.push(p)
  if(custom)s.watch.push(id)
  return id
}
// Preserve the first use of each name and every user-created identity.
// Keep the numeric keys that own box scores, contracts and career histories.
export function uniqueNames(s){
  const taken=new Set(s.people.filter(p=>p.custom).map(p=>p.name))
  let edits=0
  for(const p of s.people){
    if(p.custom)continue
    if(taken.has(p.name)){
      p.name=freshName(p,taken)
      ;[p.firstName,p.lastName]=p.name.split(' ')
      edits++
    }
    taken.add(p.name)
  }
  return edits
}
const academies=['Santo Domingo, Dominican Republic','Osaka, Japan','Maracaibo, Venezuela','Seoul, South Korea','Monterrey, Mexico','Windsor, Canada']
export const programs=[
  ['Balanced','Domestic scouting','Global scouting'],
  ['All skills','Contact','Power','Speed','Fielding','Arm strength']
]
export function assignStaff(s,club,desk,choice){
  if(!s.clubs[club]||!programs[desk]?.[choice])return false
  const office=(s.staff??={})[club]??=[0,0]
  office[desk]=choice
  return true
}
// One pending arbitration filing per club. A traded or extended player
// cannot take an award from the former club at rollover.
export function hearings(s,club){
  return s.clubs[club][0].filter(id=>{
    const p=s.people[id]
    return p.level===0&&p.years===1&&p.age<28&&!p.arbitrated
  })
}
export function fileHearing(s,club,id){
  if(!hearings(s,club).includes(id))return false
  const cases=s.filings??={}
  if(cases[club]===id)delete cases[club]
  else cases[club]=id
  return true
}
export function awardSalary(s,id){
  const p=s.people[id],production=Math.min(1,Math.max(0,rating(s.lines[id]||{}))/95)
  return Math.round(10*Math.max(.7,p.salary*.72,salary(p)*(.78+production*.27)))/10
}
export function rivalryRecord(s,club){
  const series={}
  for(const day of s.boxes)for(const {a,b,runs} of day){
    if(a!==club&&b!==club)continue
    const side=Number(b===club),other=side?a:b
    const row=series[other]??={other,w:0,l:0,oneRun:0,diff:0}
    const margin=runs[side]-runs[1-side]
    row[margin>0?'w':'l']++
    if(Math.abs(margin)===1)row.oneRun++
    row.diff+=margin
  }
  return Object.values(series).sort((a,b)=>b.oneRun-a.oneRun||b.w+b.l-a.w-a.l||Math.abs(a.diff)-Math.abs(b.diff))
}
function rookieClass(s){
  s.draft=[]
  for(const t of teams){
    const pool=makeRoster(t.id+'-class-'+s.year)
    for(let j=0;j<2;j++){
      const k=(t.index*2+j)%10
      const id=person(s,pool[k],t.index,k,3)
      s.people[id].potential=Math.max(value(s.people[id]),68+Math.floor(32*rand(s)**2.5))
      const origin=t.index*2+j
      if((origin+s.year)%4===0){
        const city=academies[(Math.floor(origin/4)+s.year)%academies.length]
        Object.assign(s.people[id],{international:true,hometown:city})
      }
      s.draft.push(id)
    }
  }
}
// Keep an opening-day measurement so the farm report compares like with like.
function opening(s){
  s.openingGrades=Object.fromEntries(s.clubs.flat(2).map(id=>[id,value(s.people[id])]))
  Object.assign(s,{day:0,date:0,workload:{},lines:{},post:{},farm:{},meet:{},hits:{},streak:{},boxes:[],news:[],stars:null,
    scheduleVersion:2,votes:{},rounds:[],winner:null,awards:[],draft:[],block:[],table:range(3).map(()=>teams.map(empty)),minor:[],deals:[]})
  const projection=teams.map(t=>s.clubs[t.index][0].slice(0,10).reduce((a,id)=>a+value(s.people[id]),0))
  s.forecast=range(50).sort((a,b)=>projection[b]-projection[a])
  const fav=s.forecast[0]
  log(s,teams[fav].nickname+' enter Opening Day on top','The preseason ratings favor '+teams[fav].state+' in a field of 50.',fav)
}
export function createWorld(seed=Date.now(),year=2026){
  const s={version:1,customAges:1,year,seed:seed>>>0,clubs:[],people:[],watch:[],history:[],career:{},hall:[],records:{},coaches:{},free:[]}
  for(const team of teams){
    const i=team.index
    const first=rosterFor(team).map((p,k)=>person(s,p,i,k,0,isLocalStarter(team,k)||hasEdits(p)))
    s.clubs.push([first,...[1,2,3].map(l=>makeRoster(team.id+'-farm-'+l).map((p,k)=>person(s,p,i,k,l)))])
  }
  opening(s)
  updateRotation(s)
  uniqueNames(s)
  return s
}
export function rank(s,ids=range(50),level=0){
  const board=s.table[level]
  return [...ids].sort((a,b)=>{
    const x=board[a],y=board[b]
    return y.w-x.w||(y.rf-y.ra)-(x.rf-x.ra)||y.rf-x.rf||s.forecast.indexOf(a)-s.forecast.indexOf(b)
  })
}
export function seeds(s,side){
  const clubs=groups.slice(side*5,side*5+5)
  const winners=rank(s,clubs.map(g=>rank(s,g)[0]))
  return winners.concat(rank(s,clubs.flat().filter(i=>!winners.includes(i))).slice(0,3))
}
const calendars=new Map()
export function fixtures(s){
  if(s.winner!==null)return []
  if(s.day<100){
    const version=s.scheduleVersion??1,key=s.year+':'+version
    if(!calendars.has(key))calendars.set(key,calendar(s.year,version))
    return calendars.get(key)[s.day]
  }
  return s.rounds.at(-1).filter(m=>m.winner==null).map(m=>{
    const home=[0,1,4,6].includes(m.a+m.b)
    return home?[m.low,m.high]:[m.high,m.low]
  })
}
function bracket(s){
  const index=s.rounds.length
  const pairs=[]
  for(const side of [0,1]){
    const q=seeds(s,side)
    if(!index)for(const n of [0,3,1,2])pairs.push([q[n],q[7-n]])
    else if(index<3){
      const wins=s.rounds.at(-1).map(m=>m.winner).filter(i=>conference(i)===side)
      for(let i=0;i<wins.length;i+=2)pairs.push(wins.slice(i,i+2).sort((a,b)=>q.indexOf(a)-q.indexOf(b)))
    }
  }
  if(index===3)pairs.push(rank(s,s.rounds.at(-1).map(m=>m.winner)))
  s.rounds.push(pairs.map(([high,low])=>({high,low,a:0,b:0,winner:null})))
  log(s,stages[index]+' field set',pairs.length*2+' clubs remain. First to '+needed[index]+' wins advances.')
}
const rotation=[9,13,14]
export const hallThreshold=600
export const hallYears=5
export const hallRequired=75
export function hallPoints(player,line={}){
  if(player.pos!==9){
    const rate=rates({...newStatLine(),...line})
    const pa=rate.pa||0
    return Math.round((rate.ops==null?0:(rate.ops-.700)*pa*.85)+
      (rate.avg==null?0:(rate.avg-.250)*(line.ab||0)*.55)+
      (line.h||0)*.12+(line.hr||0)*.45+(line.rbi||0)*.10+
      (line.r||0)*.08+(line.sb||0)*.08)
  }
  const innings=(line.outs||0)/3
  const era=innings?(line.er||0)*9/innings:null
  const runValue=era==null?0:(3.8-era)*.65*innings
  return Math.round(innings*.1+(line.w||0)*2.5+(line.so||0)*.12+(line.sv||0)*1.1+runValue)
}
function hallAwards(s){
  const result=new Map()
  // The completed season is already archived when voting takes place.
  for(const season of s.history)for(const [title,id] of season.awards||[]){
    const row=result.get(id)||{all:0,glove:0,slugger:0,mvp:0,cy:0,rookie:0,leader:0}
    row.all++
    if(title.startsWith('Gold Glove'))row.glove++
    else if(title.startsWith('Silver Slugger'))row.slugger++
    else if(title==='Most Valuable Player')row.mvp++
    else if(title==='Cy Young Award')row.cy++
    else if(title==='Rookie of the Year')row.rookie++
    else row.leader++
    result.set(id,row)
  }
  return result
}
// A previous loader filtered inductees by points. Recover the actual
// election results from those saves without rerunning any votes.
export function restoreHallVotes(s){
  if(s.hallRules!==2)return false
  const members=new Set(s.hall)
  for(const report of s.history)for(const [id,votes] of report.ballot||[]){
    const player=s.people[id]
    if(!player||votes<hallRequired)continue
    members.add(id)
    player.inducted=Math.min(player.inducted??report.year,report.year)
  }
  s.hall=[...members].sort((a,b)=>(s.people[a].inducted??s.people[a].retired)-(s.people[b].inducted??s.people[b].retired))
  delete s.hallRules
  return true
}
export function cardFor(s,club){
  return s.cards?.[club]??{batting:range(9),pitching:rotation.slice()}
}
export function editCard(s,club,key,from,to){
  if(!s.clubs[club]||!['batting','left','pitching'].includes(key))return false
  const card=cardFor(s,club)
  if(key==='left')card.left??=card.batting.slice()
  const slots=card[key]
  if(!Number.isInteger(from)||!Number.isInteger(to)||slots[from]==null||slots[to]==null)return false
  slots.splice(to,0,slots.splice(from,1)[0])
  ;(s.cards??={})[club]=card
  return true
}
export function gamesPlayed(s,club){
  return s.table[0][club].w+s.table[0][club].l+
    s.rounds.flat().reduce((n,m)=>n+([m.high,m.low].includes(club)?m.a+m.b:0),0)
}
export function syncLocalStarters(s){
  let count=0
  for(const team of teams){
    const roster=rosterFor(team)
    for(const [k,p] of roster.entries()){
      if(!isLocalStarter(team,k)&&!hasEdits(p))continue
      const id=s.clubs[team.index][0][k],old=s.people[id]
      if(!old||old.custom||s.people.some(q=>q.custom&&(q.localId??q.id)===p.id))continue
      // A new local name takes over an existing slot. Preserve the slot's
      // results and contract and leave the original game statistics intact.
      const {race,...fields}=p
      Object.assign(old,fields,{id:old.id,localId:p.id,custom:true,age:24,homeClub:team.index})
      if(!s.watch.includes(id))s.watch.push(id)
      count++
    }
  }
  return count
}
export function updateRotation(s){
  if(s.rotation===3)return
  for(const [i,[roster]] of s.clubs.entries()){
    const bullpen=makeRoster(teams[i].id+'-reserve',18)
    while(roster.length<18){
      const slot=roster.length
      roster.push(person(s,bullpen[slot],i,slot,0))
    }
  }
  // Old box scores retain real appearances. The first pitcher in each
  // team's box is the scheduled starter, even when the pen finished it.
  for(const [j,slate] of s.boxes.entries())for(const g of slate)for(const side of [0,1]){
    const row=g.players.find(r=>r[1]===side&&s.people[r[0]].pos===9)
    if(!row)continue
    for(const book of j<100?[s.lines,s.career]:[s.post]){
      const line=book[row[0]]
      if(line)line.gs=(line.gs||0)+1
    }
  }
  s.rotation=3
}
export function workload(s,id){
  const row=s.workload?.[id]
  return row?Math.max(0,row.load-Math.max(0,s.day-row.day-1)*23):0
}
// Temporary penalties belong to the game-day lineup. The saved skill
// grades remain the player's healthy ratings.
export function readiness(s,p){
  const easing=p.recovered==null?0:Math.max(0,4-(s.day-p.recovered))
  const load=workload(s,p.uid)
  const strain=p.pos===9?Math.min(5,Math.max(0,Math.floor((load-42)/9))):0
  return {load,easing,penalty:Math.max(strain,easing)}
}
function dressForGame(s,p){
  const {penalty}=readiness(s,p)
  if(penalty){
    const skill=p.pos===9?'arm':p.diagnosis==='Hamstring strain'?'speed':'contact'
    p[skill]=cap(p[skill]-penalty)
  }
  return p
}
export function scout(s,p,club){
  const confidence=Math.min(1,((s.farm[p.uid]?.g||0)+s.day*.12)/50)
  const region=s.staff?.[club]?.[0]
  const bonus=!region?0:region===(p.international?2:1)?2:-1
  const range=Math.max(1,Math.round(8-6*confidence)-bonus)
  const bias=Math.sin(57.2*p.uid+club*27.79+s.year*.32)
  const grade=cap(Math.round(p.potential+range*bias*.7))
  const focus=s.reports?.[club]?.includes(p.uid)
  const uncertainty=focus?Math.max(1,Math.ceil(range/2)):range
  const projected=focus?Math.round((grade+p.potential)/2):grade
  const tools=skills.slice().sort((a,b)=>p[b]-p[a])
  return {grade:projected,low:cap(projected-uncertainty),high:cap(projected+uncertainty),
    strength:tools[0],weakness:tools.at(-1),focus,eta:Math.max(0,Math.round((79-value(p))/4))}
}
export function draftBoard(s,club){
  const strategy=s.plans?.[club]||'Balanced'
  const starters=s.clubs[club][0].slice(0,10).map(id=>value(s.people[id]))
  const rank=id=>{
    const p=s.people[id],need=Math.max(0,80-starters[p.slot])
    const upside=scout(s,p,club).grade
    return upside*.73+.27*value(p)+need*(strategy==='Needs'?.91:.19)
      +(strategy==='Pitching'&&p.pos===9?12:strategy==='Bats'&&p.pos!==9?8:0)
  }
  return s.draft.map(id=>[id,rank(id)]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(([id])=>id)
}
export function scoutVisit(s,club,id){
  if(!s.clubs[club]||!s.draft.includes(id))return false
  const ids=(s.reports??={})[club]??=[]
  if(ids.length>=5||ids.includes(id))return false
  ids.push(id);return true
}
export function recruit(s,club,id){
  if(!s.clubs[club]||!s.draft.includes(id)||!s.people[id].international||s.recruits?.[club]!=null)return false
  const p=s.people[id],academy=s.clubs[club][3]
  const out=academy[p.slot]
  s.people[out].level=-1
  p.club=club;academy[p.slot]=id
  ;(s.recruits??={})[club]=id
  s.draft.splice(s.draft.indexOf(id),1)
  log(s,p.name+' signs with '+teams[club].nickname,'International academy signing · '+p.hometown,club,id,'Contract')
  return true
}
// Reduce the weight of very small samples when negotiating and trading.
function performance(s,p){
  const l=(p.level?s.farm:s.lines)?.[p.uid]
  if(!l)return 0
  const r=rates({...newStatLine(),...l})
  const grade=p.pos===9?((4.05-(r.era??4.05))*.53+(1.32-(r.whip??1.32))*1.4)*r.outs/(r.outs+140):
    ((r.ops??.73)-.73)*6*r.pa/(r.pa+125)
  return Math.max(-1,Math.min(1,grade))
}
export function extensionTerms(s,p,years){
  const mood=morale(s,p,clubhouse(s,p.club).chemistry)
  const base=salary(p)*(1.13-.035*(years-2))
  const ask=Math.max(.7,Math.round(base*(1+(65-mood)*.002+(p.age<27?.04:0)+performance(s,p)*.12)*10)/10)
  const reason=years>2&&p.age+years>38?'Prefers a shorter contract':
    years>2&&p.age<27&&p.potential>value(p)+5?'Wants to reach free agency sooner':''
  return {ask,reason,total:Math.round(ask*years*10)/10}
}
export function extend(s,id,years,offer){
  const p=s.people[id]
  if(!p||p.level||p.years!==1||![2,3,4].includes(years))return 'Unavailable'
  const {ask,reason}=extensionTerms(s,p,years)
  if(reason)return reason
  if(offer!=null&&(!Number.isFinite(offer)||offer<.7||offer>55))return 'Offer must be between $0.7M and $55M.'
  const annual=Math.round((offer??ask)*10)/10
  if(annual<ask)return 'Counteroffer · $'+ask+'M per year for '+years+' years ($'+(ask*years).toFixed(1)+'M total).'
  const total=s.clubs[p.club][0].reduce((n,uid,k)=>n+(uid===id?annual:s.offers?.[p.club+'-'+k]?.amount??s.people[uid].salary),0)
  const limit=payrollLimit(s)
  if(total>limit)return 'Offer exceeds the club payroll limit by $'+(total-limit).toFixed(1)+'M.'
  p.years+=years
  p.salary=annual
  p.extended=s.year
  if(s.offers)delete s.offers[p.club+'-'+p.slot]
  s.block=s.block.filter(pair=>!pair.includes(id))
  if(s.filings?.[p.club]===id)delete s.filings[p.club]
  log(s,p.name+' signs an extension',years+' more years at $'+annual+'M per season.',p.club,id,'Contract')
  return 'Extended through '+(s.year+years)+' at $'+annual+'M a year.'
}
export function nextArm(s,i){
  const k=cardFor(s,i).pitching[gamesPlayed(s,i)%3]
  const arm=s.people[s.clubs[i][0][k]]
  return arm.injury?s.people[s.clubs[i][1][9]]:arm
}
export function depth(s,club,k,used=new Set()){
  const pool=s.clubs[club][0].map(id=>s.people[id])
  const candidates=pool.filter(p=>!p.injury&&isReserve(p.slot)&&!pitcher(p)&&!used.has(p.uid))
  return candidates.sort((a,b)=>Number(b.pos===k)-Number(a.pos===k)||b.field-a.field)[0]??s.people[s.clubs[club][1][k]]
}
export function milestones(s,id){
  const p=s.people[id],events=[]
  const add=(year,title,detail)=>events.push({year,title,detail})
  if(p.debut)add(p.debut,'Major league debut',teams[p.debutClub??p.homeClub].nickname)
  for(const [type,event] of Object.entries(p.firsts||{}))add(event.year,type,'Game '+event.game+' · '+teams[event.club].nickname)
  for(const report of [...s.history,s]){
    for(const [name,winner] of report.awards||[])if(winner===id)add(report.year,name,'League award')
    if(report.champions?.includes(id)||report===s&&s.winner===p.club&&!p.level)add(report.year,'States Cup',teams[report.winner].nickname)
    for(const [pick,[i,draftee]] of (report.picks||[]).entries())if(draftee===id)add(report.year,'Drafted',teams[i].nickname+' · Pick '+(pick+1))
    for(const [who,club,amount] of report.hearings||[])if(who===id)add(report.year,'Arbitration',teams[club].nickname+' · $'+amount+'M')
    for(const [who,a,b] of report.signings||[])if(who===id)add(report.year,'Signed',teams[a].nickname+' → '+teams[b].nickname)
    for(const [day,a,b,from,to,left=[a],right=[b]] of report.deals||[])if(left.includes(id)||right.includes(id))
      add(report.year,'Traded','Game '+day+' · To '+teams[left.includes(id)?to:from].nickname)
    const row=report===s?s.lines[id]:report.lines.find(([who])=>who===id)?.[2]
  }
  if(p.retired)add(p.retired,'Retired',teams[p.club].nickname)
  if(s.hall.includes(id))add(p.inducted??p.retired,'Hall of Fame','No. '+p.number+' retired')
  return events.sort((a,b)=>a.year-b.year)
}
export const ballotMinimum=p=>p.pos===9?500:hallThreshold
export function ballot(s){
  return s.people.filter(p=>p.retired&&p.retired<s.year&&!s.hall.includes(p.uid)&&s.year-p.retired<=hallYears&&hallPoints(p,s.career[p.uid]||{})>=ballotMinimum(p))
    .map(p=>({p,points:hallPoints(p,s.career[p.uid]),vote:!!s.hallVotes?.[p.uid],attempt:s.year-p.retired}))
    .sort((a,b)=>b.points-a.points)
}
function election(s,report){
  // Compare a player's best years with peers at the same position group.
  const honors=hallAwards(s),topSeasons=new Map()
  for(const year of s.history){
    const hitters=[],arms=[]
    for(const [id,,line] of year.lines){
      const pool=s.people[id].pos===9?arms:hitters
      pool.push([id,hallPoints(s.people[id],line)])
    }
    for(const pool of [hitters,arms]){
      pool.sort((a,b)=>b[1]-a[1])
      for(const [id,score] of pool.slice(0,Math.ceil(pool.length/10))){
        if(score>0)topSeasons.set(id,(topSeasons.get(id)||0)+1)
      }
    }
  }
  report.ballot=ballot(s).map(({p,points,vote,attempt})=>{
    // An independent stream keeps election results reproducible without
    // changing the league schedule, draft or future game simulations.
    const rng={seed:s.seed^Math.imul(p.uid+1,2654435761)^s.year}
    // In 100-game seasons even elite hitters finish around 2,000–2,400
    // points. Use the same career scale for both groups, then weigh each
    // against its own peers and rate stats. Eligibility alone earns no seat.
    const career=Math.min(1,points/2500)
    const peak=Math.min(1,(topSeasons.get(p.uid)||0)/6)
    const record=honors.get(p.uid)||{}
    const recognition=Math.min(.26,(record.glove||0)*.03+(record.slugger||0)*.02+
      (record.mvp||0)*.035+(record.cy||0)*.035+(record.rookie||0)*.015+(record.leader||0)*.006)+(attempt-1)*.012
    const line=stats(s,p.uid,'career')
    const quality=p.pos===9?Math.max(.48,Math.min(1,1-((line.era??4.1)-3.55)*.86)):
      Math.max(.54,Math.min(1,1-(.825-(line.ops??.7))*3))
    let committee=0
    for(let i=0;i<99;i++){
      const weight=.58+rand(rng)*.36
      // A few award seasons cannot erase a long run of below-average
      // results. Points qualify a candidate, the committee still votes.
      const support=(career*weight+peak*(1-weight)+recognition)*quality
      if(rand(rng)<Math.min(.97,support))committee++
    }
    return [p.uid,committee+Number(vote),vote,committee,points,topSeasons.get(p.uid)||0]
  })
  for(const [id,share] of report.ballot)if(share>=hallRequired&&!s.hall.includes(id)){s.hall.push(id);s.people[id].inducted=s.year}
  s.hallVotes={}
}
// The other games start with the same random stream advanceDay uses when
// a live box replaces the selected fixture. Reveal only completed half-innings.
export function leagueTicker(s,away){
  const scratch={...s}
  return fixtures(s).filter(([a])=>a!==away).map(([a,b])=>{
    const {innings,runs,hits,book}=runMatch(scratch,a,b)
    const reports={}
    for(const [id,,bases,n,side] of hits){
      const half=2*(n-1)+side+1
      if(bases===4)reports[half]=s.people[id].name+' homers'
    }
    const play=book?.lead?.play
    if(play?.side===1&&play.inning>=9&&runs[1]>runs[0])
      reports[play.inning*2]=(s.people[play.batter]?.name||teams[b].id)+' · Walk-off '+play.type.toLowerCase()
    return {a,b,away:teams[a].id,home:teams[b].id,innings,runs,reports}
  })
}

// A simulation never renders faces, equipment, or a player's biography.
// Keep a detached card so coach, injury and workload adjustments stay local.
function simCard(p,contact,relief){
  return {uid:p.uid,id:p.id,name:p.name,pos:p.pos,slot:p.slot,club:p.club,level:p.level,
    contact,relief,power:p.power,field:p.field,speed:p.speed,arm:p.arm,throws:p.throws,
    injury:p.injury,recovered:p.recovered,diagnosis:p.diagnosis,trait:p.trait,extended:p.extended,
    load:0,penRole:''}
}
export function lineup(s,club,level=0,versus='R',compact=false){
  const pool=s.clubs[club][level]
  const used=new Set(),players=pool.map(id=>s.people[id])
  const room=level?null:clubhouse(s,club)
  const games=gamesPlayed(s,club),card=cardFor(s,club)
  const active=players.slice(0,10).map((p,k)=>{
    if(!level){
      if(k===9)p=nextArm(s,club)
      if(p.injury){
        const alt=k===9?null:depth(s,club,k,used)
        p=alt??s.people[s.clubs[club][1][k]]
      }
    }
    used.add(p.uid)
    const hot=Math.min(3,Math.floor((s.streak[p.uid]||0)/4))
    const contact=cap(p.contact+hot)
    const dressed=compact?simCard(p,contact,false):{...p,contact,relief:false}
    return room?dressForGame(s,coached(s,club,dressed,room)):dressed
  })
  const reserves=players.filter(p=>!p.injury&&!used.has(p.uid)&&!rotation.includes(p.slot)).map(p=>compact?simCard(p,p.contact,p.pos===9):({...p,relief:p.pos===9}))
  if(!level){
    for(const p of reserves)if(p.recovered!=null)dressForGame(s,p)
    const pen=reserves.filter(p=>p.relief),start=games%(pen.length||1)
    const order=[...pen.slice(start),...pen.slice(0,start)]
    for(const p of order){
      p.load=workload(s,p.uid)
      p.arm=cap(p.arm-Math.min(12,Math.max(0,Math.floor((p.load-15)/3))))
    }
    order.sort((a,b)=>Math.floor(a.load/18)-Math.floor(b.load/18))
    reserves.splice(0,reserves.length,...reserves.filter(p=>!p.relief),...order)
  }
  if(level)return {...affiliate(club,level),roster:active,reserves}
  for(const p of reserves)if(p.relief)p.penRole=card.roles?.[p.slot]||'Middle'
  const order=(versus==='L'&&card.left||card.batting).slice()
  return {...affiliate(club,level),manager:room.staff.name,approach:room.staff.style,roster:[...order.map(k=>active[k]),active[9]],fielders:active,order,reserves}
}
// Only a game being played or watched needs the board's pregame snapshot.
// lineup() already creates detached players, including pinch hitters and
// injury replacements. Use the current world's regular season by player ID.
export function broadcastLineup(s,club,opponent){
  const team=lineup(s,club,0,nextArm(s,opponent).throws)
  const titles=s.history.filter(row=>row.winner===club).map(row=>row.year)
  team.titleSeason=titles.at(-1)
  team.titleCount=titles.length
  team.defendingChampion=team.titleSeason===s.year-1
  team.titleOpener=team.defendingChampion&&!s.boxes.some(day=>day.some(game=>game.b===club))
  if(team.titleOpener)team.ringRecipients=(s.history.at(-1)?.champions||[]).map(id=>s.people[id]).filter(Boolean)
  for(const player of [...team.roster,...team.reserves]){
    const line=s.lines?.[player.uid]
    const season=line&&stats(s,player.uid)
    if(player.pos!==9){
      player.spray=scouting(s,player)
      player.duels=s.meet?.[player.uid]
    }
    if(season?.pa>0||season?.outs>0)player.season=season
  }
  team.seasonMarks=Object.fromEntries([['h','hits'],['hr','homers'],['sb','steals'],['rbi','RBI']]
    .map(([key,label])=>[key,s.records?.['Season '+label]?.amount??0]))
  return team
}
// Rate production against the actual major-league talent pool. Save a
// consistent reference through the day's fixtures, including resumed games.
// New season tables invalidate the cache even if the schedule repeats.
const baselines=new WeakMap()
export function leagueBaseline(s){
  const cached=baselines.get(s)
  if(cached?.day===s.day&&cached?.lines===s.lines)return cached.offset
  let contact=0,power=0,arm=0,arms=0,bats=0
  for(const [major] of s.clubs){
    for(let k=0;k<major.length;k++){
      const p=s.people[major[k]]
      if(k<9){contact+=p.contact;power+=p.power;bats++}
      if(rotation.includes(k)){arm+=p.arm;arms++}
    }
  }
  const offset={contact:contact/bats-71,power:power/bats-70,arm:arm/arms-70}
  baselines.set(s,{lines:s.lines,day:s.day,offset})
  return offset
}

export function runMatch(s,a,b,level=0,stopAfter,compact=false){
  const teamsInGame=[lineup(s,a,level,nextArm(s,b).throws,compact),lineup(s,b,level,nextArm(s,a).throws,compact)]
  // Reproducible hot and cold seasons on detached lineups. Do not
  // change roster ratings or advance the league's random stream.
  if(!level)for(const team of teamsInGame)for(const p of [...team.roster,...team.reserves]){
    const seed=Math.imul(p.uid+37,0x45d9f3b)^Math.imul(s.year,0x9e3779b1)
    const hash=Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0
    const form=((hash&255)+(hash>>>8&255)-255)/255
    if(p.pos===9)p.arm=cap(p.arm+form*3)
    else {p.contact=cap(p.contact+form*8);p.power=cap(p.power+form*4)}
  }
  const hits=[],innings=[[],[]],duels=[]
  const home=teamsInGame[1]
  const tracking={stopAfter,book:level?null:pitchingBook(),baseline:level?null:leagueBaseline(s),park:level?.003:(390-home.dims[1])*.00027,
    plate:(h,p)=>{if(!level)duels.push([h.uid,p.uid,0])},
    hit:(h,p,d,n,side)=>{
      if(level)return
      duels.at(-1)[2]=d
      const angle=pick(s,85)-42
      const distance=d===4?Math.round(teams[b].dims[Math.abs(angle)<20?1:angle<0?0:2]+3+pick(s,34)+pick(s,Math.max(1,h.power-56))):Math.min(370,42+d*68+pick(s,113))
      hits.push([h.uid,p.uid,d,n,side,angle,distance])
    }}
  const result=simulateGame(...teamsInGame,level?7:9,()=>rand(s),null,
    (n,side,score)=>{innings[side].push(score[side]-innings[side].reduce((a,b)=>a+b,0))},tracking)
  return {...result,teams:teamsInGame,innings,hits,duels,book:tracking.book}
}
function board(s,level,a,b,runs){
  for(const [side,i] of [a,b].entries()){
    const line=s.table[level][i],won=runs[side]>runs[1-side]
    line[won?'w':'l']++
    line.rf+=runs[side];line.ra+=runs[1-side]
    line.streak=won?Math.max(0,line.streak)+1:Math.min(0,line.streak)-1
    line.last.push(+won)
    if(line.last.length>10)line.last.shift()
  }
}
function record(s,key,amount,id){
  if(amount>(s.records[key]?.amount??0))s.records[key]={amount,id,year:s.year,day:s.day+1}
}
function finish(s,a,b,res,level=0){
  const {runs,stats:box,teams:clubs,innings,hits,duels}=res
  const post=s.day>=100
  if(!post)board(s,level,a,b,runs)
  const win=Number(runs[1]>runs[0]),winner=[a,b][win]
  if(!level){
    developStaff(s,a,a===winner);developStaff(s,b,b===winner)}
  const game={a,b,runs,innings,players:[],hits}
  if(res.book?.lead?.play?.side===win&&(post||win&&innings[1].length>=9))game.decisive={...res.book.lead.play}
  if(post&&res.book?.lastPlay)game.lastPlay={...res.book.lastPlay}
  if(!level&&win===1)game.walkoff=!!res.walkoff||!!(game.decisive?.side===1&&game.decisive.inning>=9)
  const decision=pitchingDecisions(res.book,box,win)
  for(const side of [0,1]){
    const club=clubs[side]
    const participants=club.pen||club.bench?[...club.roster,...(club.reserves||[]),...(club.pen||[]),...(club.bench||[])]:club.roster.concat(club.reserves||[])
    const fallback=level?club.roster[9]:!decision&&participants.filter(p=>p.pos===9&&box.has(p.id)).sort((p,q)=>box.get(q.id).outs-box.get(p.id).outs)[0]
    for(const p of participants){
      const st=box.get(p.id)
      if(!st)continue
      // The in-game stats screen also queries unused substitutes. Reading
      // an empty line must not count as a bullpen appearance.
      if(p.pos===9&&res.book&&!res.book.arms[side].some(arm=>arm.id===p.id)&&!st.pitches&&!st.outs)continue
      const id=p.uid
      st.g=1
      if(p.id===(res.book?.arms[side][0]?.id??club.roster[9].id))st.gs=1
      if(decision){
        st.w=Number(p.id===decision.win)
        st.l=Number(p.id===decision.loss)
        st.sv=Number(p.id===decision.save)
      }else if(p===fallback)st[side===win?'w':'l']=1
      if(side){st.homeAB=st.ab;st.homeHits=st.h}else{st.roadAB=st.ab;st.roadHits=st.h}
      const logbook=level?s.farm:post?s.post:s.lines
      const total=logbook[id]??={}
      add(total,st)
      if(level)continue
      if(p.pos===9&&(st.pitches||st.outs)){
        const carried=Math.max(0,workload(s,id)-12)
        ;(s.workload??={})[id]={day:s.day,load:Math.min(110,carried+(st.pitches||st.outs*5))}
      }
      game.players.push([id,side,st.ab,st.h,st.hr,st.rbi,st.outs,st.er,st.so,st.bb,st.k,st.r,st.ha,st.bba,p.pos===9])
      if(p.pos===9)game.players.at(-1).push(st.w?'W':st.l?'L':st.sv?'SV':'')
      if(post)continue
      const person=s.people[id]
      if(!person.debut){person.debut=s.year;person.debutClub=person.club}
      for(const [title,key] of debuts){
        if(st[key]&&!s.career[id]?.[key])
          (person.firsts??={})[title]={year:s.year,club:person.club,game:s.day+1}
      }
      add(s.career[id]??={},st)
      if(st.ab)s.streak[id]=st.h?(s.streak[id]||0)+1:0
      const streak=s.streak[id]
      record(s,'Game hits',st.h,id)
      record(s,'Game homers',st.hr,id)
      record(s,'Game strikeouts',st.so,id)
      record(s,'Season hits',total.h,id)
      record(s,'Season homers',total.hr,id)
      record(s,'Season strikeouts',total.so,id)
      record(s,'Hit streak',streak,id)
      record(s,'Career hits',s.career[id].h,id)
      record(s,'Career homers',s.career[id].hr,id)
      record(s,'Career strikeouts',s.career[id].so,id)
      record(s,'Career wins',s.career[id].w,id)
      record(s,'Season RBI',total.rbi,id)
      record(s,'Season steals',total.sb,id)
      if(st.h>=5||st.hr>=3||st.so>=13||st.outs>=27&&!st.ra||streak>=10&&streak%5===0||
         st.hr&&total.hr%10===0||st.h&&total.h>=100&&total.h%50===0){
        const milestone=st.so>=13?st.so+' strikeouts':st.outs>=27&&!st.ra?'Complete game shutout':
          st.hr>=3?st.hr+' home runs':st.h>=5?st.h+' hits':streak>=10&&streak%5===0?streak+' straight games with a hit':st.hr&&total.hr%10===0?total.hr+' home runs this season':total.h+' hits this season'
        log(s,p.name+' · '+milestone,teams[winner].nickname+' win '+runs[win]+'–'+runs[1-win]+' at '+teams[b].stadium,[a,b][side],id,'Milestone')
      }
    }
  }
  if(!level&&!post){
    for(const [id,arm,d] of duels){
      const line=(s.meet[id]??={})[arm]??=[0,0,0]
      line[0]++;if(d)line[1]++;if(d===4)line[2]++
    }
    for(const [id,,d,,,angle,distance] of hits)(s.hits[id]??=[]).push([d,angle,distance,b])
  }
  if(post){
    const m=s.rounds.at(-1).find(m=>m.high===a||m.low===a)
    m[m.high===winner?'a':'b']++
    ;(m.results??=[]).push([a,b,runs[0],runs[1],s.day])
    if(Math.max(m.a,m.b)===needed[s.rounds.length-1]){
      m.winner=winner
      log(s,teams[winner].nickname+' win the '+stages[s.rounds.length-1],Math.max(m.a,m.b)+'–'+Math.min(m.a,m.b)+' against '+teams[winner===a?b:a].state,winner)
    }
  }
  return game
}

// Assign incoming talent without turning a pitcher into a hitter. Vacancies
// go first to matching positions, then the best available reserve.
export const isReserve=k=>k>=10&&!rotation.includes(k)
const pitcher=p=>p.pos===9
const required=k=>k===9||rotation.includes(k)
const worth=(s,p,contending)=>{
  const overall=value(p),control=Math.max(0,Math.min(4,p.years)-1)
  const upside=Math.max(0,p.potential-overall)
  const form=performance(s,p)*(contending?6:3)
  const age=Math.max(-9,Math.min(6,(28-p.age)*.95))
  return Math.max(2,Math.pow(Math.max(1,overall-43),1.45)/5+
    upside*(contending?.36:.72)+age*(contending?.6:1.2)+form+
    control*1.5+(salary(p)-p.salary)*.6-(p.request?.year===s.year&&p.request.club===p.club?2.5:0)-(p.level?(contending?6:2)*p.level:0)-Math.min(6,p.injury*.65))
}
function rearrange(s,club,outgoing,incoming){
  const org=s.clubs[club].map(row=>row.slice())
  const holes=outgoing.map(p=>[p.level,p.slot])
  for(const [l,k] of holes)org[l][k]=null
  const pool=incoming.slice()
  const delta=pool.length-holes.length
  const majors=org[0]
  if(majors.length+delta<16||majors.length+delta>20)return null
  // Flexible slots on the active roster absorb uneven packages.
  for(let i=0;i<delta;i++){holes.push([0,majors.length]);majors.push(null)}
  for(let i=0;i>delta;i--){
    const slot=majors.length-1,id=majors.pop()
    if(id!=null)pool.push(s.people[id])
    else holes.splice(holes.findIndex(([l,k])=>!l&&k===slot),1)
  }
  const reserve=()=>majors.flatMap((id,k)=>id!=null&&isReserve(k)?[s.people[id]]:[])
  for(const [level,slot] of holes.filter(([,k])=>!isReserve(k))){
    const fits=p=>pitcher(p)===required(slot)
    const ability=p=>value(p)+(p.pos===slot?6:0)-(p.injury?25:0)
    const eligible=pool.filter(fits)
    const best=(eligible.length?eligible:reserve().filter(fits)).sort((a,b)=>ability(b)-ability(a))[0]
    if(!best)return null
    if(pool.includes(best))pool.splice(pool.indexOf(best),1)
    else majors[majors.indexOf(best.uid)]=null
    org[level][slot]=best.uid
  }
  for(const [k,id] of majors.entries())if(id==null)majors[k]=pool.shift()?.uid
  if(pool.length||majors.some(id=>id==null)||!reserve().some(pitcher)||!reserve().some(p=>!pitcher(p)))return null
  return org
}
export function assessTrade(s,left,right){
  const fail=reason=>({accepted:false,reason})
  if(!left.length||!right.length||left.length>2||right.length>2)return fail('Choose one or two players from each club.')
  const ids=[...left,...right]
  if(new Set(ids).size!==ids.length)return fail('Select each player only once.')
  const a=s.people[left[0]]?.club,b=s.people[right[0]]?.club
  if(a==null||b==null||a===b)return fail('Choose two different teams.')
  if(s.day>=75&&s.winner==null)return fail('The window reopens after the States Cup.')
  const players=ids=>ids.map(id=>s.people[id])
  const outgoing=players(left),incoming=players(right)
  const valid=(team,p)=>p?.club===team&&s.clubs[team][p.level]?.[p.slot]===p.uid
  if(!outgoing.every(p=>valid(a,p))||!incoming.every(p=>valid(b,p)))return fail('The rosters changed. Choose the players again.')
  const ours=rearrange(s,a,outgoing,incoming),theirs=rearrange(s,b,incoming,outgoing)
  if(!ours||!theirs)return fail(teams[ours?b:a].nickname+' need 16–20 active players with a full lineup, three starters, a reliever and a bench bat.')
  const row=s.table[0][b],contending=row.w+row.l<15?s.forecast.indexOf(b)<20:row.w>=row.l
  const sum=(list,fn)=>list.reduce((n,p)=>n+fn(p),0)
  const payroll=org=>sum(players(org[0]),p=>p.salary)
  const strength=org=>sum(players(org[0].filter((id,k)=>!isReserve(k))),p=>value(p)-(p.injury?6:0))
  const gain=strength(theirs)-strength(s.clubs[b])
  const cost=payroll(theirs)-payroll(s.clubs[b])
  const score=list=>sum(list,p=>worth(s,p,contending))
  const offered=score(outgoing),asking=score(incoming)
  const fit=Math.min(10,Math.max(-12,gain*(contending?.68:.22)))
  const committed=sum(outgoing,p=>Math.max(0,p.salary-salary(p))*Math.max(0,p.years-1))
  const financial=Math.max(0,cost-(contending?9:4))*.75+Math.min(8,committed*.19)
  const projection=tradeYears(s,incoming,outgoing)
  const longCost=projection.slice(1).reduce((n,p)=>n+Math.max(-14,Math.min(14,p.delta))*.13,0)
  // A replacement at a weak position is worth more than a redundant
  // reserve. A club chasing the postseason pays a premium at the deadline.
  const needs=range(10).filter(k=>{
    const starter=s.people[s.clubs[b][0][k]]
    return starter.injury>6||value(starter)<70
  })
  const fills=needs.filter(k=>{
    const p=s.people[theirs[0][k]],old=s.people[s.clubs[b][0][k]]
    return !p.injury&&p.uid!==old.uid&&(old.injury>6||value(p)>value(old))
  })
  const timing=contending&&s.day>=60&&s.day<75&&s.winner==null
  const urgency=Math.min(5,fills.length*(timing?2.5:1.35))+(timing?Math.max(-3,Math.min(3,gain*.2)):0)
  const margin=offered-asking+fit+urgency-financial-longCost-(outgoing.length>incoming.length?5:0)
  const accepted=margin>=0
  const reason=accepted?(gain>0?'The deal improves their starting group.':cost<0?'They like the return and the payroll relief.':'The return meets their asking price.'):
    financial>3?'Too much added payroll. Offer a cheaper player.':
    fit<-3?'They would lose too much from the starting group. Include a ready replacement.':
    contending?'They want more immediate impact. Try a stronger starter.':'They want more long-term value. Include a younger player with upside.'
  return {accepted,reason,ours,theirs,contending,offered,asking,fit,financial,margin,projection,needs,fills,urgency,timing,
    change:[payroll(ours)-payroll(s.clubs[a]),cost],gain}
}
// Find the smallest improvement that satisfies the other club's actual
// roster, payroll and contention constraints. Never execute a counter here.
export function counterOffer(s,left,right){
  const initial=assessTrade(s,left,right)
  if(!initial.ours||initial.accepted)return null
  const ids=s.clubs[s.people[left[0]].club].flat()
  let best=null
  for(const id of ids){
    if(left.includes(id))continue
    const proposals=left.map((_,j)=>left.map((old,k)=>j===k?id:old))
    if(left.length===1)proposals.push([...left,id])
    for(const players of proposals){
      const candidate=assessTrade(s,players,right)
      if(!candidate.accepted)continue
      const cost=candidate.margin+Math.max(0,candidate.change[0])*.4+(players.length>left.length?1:0)
      if(!best||cost<best.cost)best={players,cost}
    }
  }
  return best?.players??null
}

export function trade(s,left,right){
  const proposal=assessTrade(s,left,right)
  if(!proposal.accepted)return false
  const a=s.people[left[0]].club,b=s.people[right[0]].club
  const names=ids=>ids.map(id=>s.people[id].name).join(' and ')
  for(const [club,org] of [[a,proposal.ours],[b,proposal.theirs]]){
    s.clubs[club]=org
    org.forEach((row,level)=>row.forEach((id,slot)=>{
      const p=s.people[id]
      p.club=club;p.slot=slot;p.level=level
      if(!isReserve(slot))p.pos=required(slot)?9:slot
    }))
  }
  for(const club of [a,b])if(s.filings?.[club]!=null&&s.people[s.filings[club]].club!==club)delete s.filings[club]
  s.block=s.block.filter(pair=>!pair.some(id=>left.includes(id)||right.includes(id)))
  for(const id of [...left,...right])delete s.people[id].request
  s.deals.push([s.day,left[0],right[0],a,b,left,right])
  log(s,teams[a].nickname+' acquire '+names(right),teams[b].nickname+' receive '+names(left)+'.',a,right[0],'Trade')
  return true
}


export function swap(s,id,other,manual=false){
  const p=s.people[id],q=s.people[other]
  if(!p||!q||id===other)return false
  if(p.club!==q.club)return trade(s,[id],[other])
  if([p,q].some(x=>s.clubs[x.club][x.level]?.[x.slot]!==x.uid||x.injury))return false
  const org=s.clubs[p.club]
  org[p.level][p.slot]=other;org[q.level][q.slot]=id
  if(manual)p.manualYear=q.manualYear=s.year
  for(const key of ['level','slot','pos']){
    const v=p[key];p[key]=q[key];q[key]=v
  }
  log(s,p.name+' changes assignment',q.name+' and '+p.name+' switch roles at '+teams[p.club].nickname+'.',p.club,id,'Farm report')
  return true
}
function develop(s){
  for(const t of teams){
    const org=s.clubs[t.index]
    for(const level of [1,2,3]){
      for(const id of org[level]){
        const p=s.people[id]
        const coach=s.trainers?.[t.index]
        const specialty=coach==null?0:pitcher(s.people[coach])===pitcher(p)?.062:.021
        const academy=p.international&&s.staff?.[t.index]?.[0]===2?.042:0
        const odds=.26+specialty+academy+Math.min(.048,(s.leadership?.[t.index]?.xp||0)*.00017)+.012*Math.min(14,p.potential-value(p))+.018*Math.max(-5,26-p.age)
        if(value(p)<p.potential&&rand(s)<odds){
          const focus=skills[(s.staff?.[t.index]?.[1]||0)-1]
          const skill=rand(s)<.5?(focus||skillTier(p)):skills[pick(s,skills.length)]
          p[skill]=cap(p[skill]+1+(s.coaches[t.index]!=null&&rand(s)<.24?1:0))
        }
      }
      // Evaluate the whole depth chart, including starters, before making
      // one promotion. Avoid undoing a manual move or bumping an injured vet.
      let best=null
      for(const [slot,id] of org[level].entries()){
        const p=s.people[id],q=s.people[org[level-1][slot]]
        if(!q||p.injury||q.injury||p.manualYear===s.year||q.manualYear===s.year||
           pitcher(p)!==pitcher(q)||p.age>33&&level>1)continue
        const edge=value(p)-value(q)
        const readiness=performance(s,p)-performance(s,q)
        const upside=Math.min(2,Math.max(0,p.potential-value(p))*.08)
        const priority=edge+upside+Math.min(1,(s.farm[id]?.g||0)/45)+readiness*2
        if(edge>=1&&priority>=3&&(!best||priority>best.priority))best={id,other:q.uid,priority}
      }
      if(best)swap(s,best.id,best.other)
    }
  }
}
function frontOffice(s){
  const order=rank(s),buyer=order[pick(s,14)],seller=order[36+pick(s,14)]
  // Protect manual moves and evaluate both rosters before proposing a swap.
  const open=p=>p&&!p.injury&&p.extended!==s.year&&p.manualYear!==s.year
  const buyers=s.clubs[buyer][0].map(id=>s.people[id])
  let best
  for(const id of s.clubs[seller][0]){
    const p=s.people[id],q=buyers[p.slot]
    if(!open(p)||!open(q)||isReserve(p.slot)&&p.request?.year!==s.year||pitcher(p)!==pitcher(q))continue
    if(q.age>=p.age&&p.years>1&&q.potential<=p.potential)continue
    const gain=value(p)-value(q)
    if(gain<1||gain>13)continue
    const deal=assessTrade(s,[q.uid],[id])
    if(!deal.accepted)continue
    const fit=gain+(p.request?.year===s.year?4:0)+Math.max(0,73-value(q))*.4-(p.salary-q.salary)*.18-deal.margin*.23
    if(fit>0&&(!best||fit>best.fit))best={p,q,fit}
  }
  if(!best)return
  const {p,q}=best
  log(s,teams[buyer].nickname+' pursue '+p.name,teams[seller].city+' are exploring a deal for '+q.name+'.',buyer,p.uid,'Trade watch')
  s.block.push([q.uid,p.uid])
}
function festival(s){
  function classic(farm){
    const pool=s.people.filter(p=>farm?p.level===1:p.level===0)
    const selected=[0,1].map(side=>range(10).map(slot=>{
      const score=p=>rating((farm?s.farm:s.lines)[p.uid]||{})+(farm?p.potential*.24:s.votes[p.uid]?10:0)
      return pool.filter(p=>p.slot===slot&&conference(p.club)===side).sort((a,b)=>score(b)-score(a))[0]
    }))
    const {runs}=simulateGame(...selected.map(roster=>({roster})),9,()=>rand(s))
    return {teams:selected.map(side=>side.map(p=>p.uid)),runs}
  }
  const derby=s.people.filter(p=>p.level===0&&p.slot<9).sort((a,b)=>(s.lines[b.uid]?.hr||0)-(s.lines[a.uid]?.hr||0)).slice(0,8)
    .map(p=>{let outs=0,hr=0;while(outs<10)if(rand(s)<p.power*.0062)hr++;else outs++
      return [p.uid,hr]}).sort((a,b)=>b[1]-a[1])
  s.stars={all:classic(false),future:classic(true),derby}
  // An All-Star selection is a season honor even when the player's
  // conference loses the exhibition. Store it with the other awards so it
  // appears in player timelines and the souvenir shelf.
  const addSelections=(title,event)=>forEachUnique(event.teams.flat(),id=>{
    if(!s.awards.some(([award,winner])=>award===title&&winner===id))
      s.awards.push([title,id])
  })
  const forEachUnique=(ids,fn)=>[...new Set(ids)].forEach(fn)
  addSelections('All-Star Selection',s.stars.all)
  addSelections('Futures Selection',s.stars.future)
  const champ=s.people[derby[0][0]]
  log(s,champ.name+' wins the Derby',derby[0][1]+' homers before ten outs. All-Star final · American '+s.stars.all.runs[0]+', National '+s.stars.all.runs[1]+'.',champ.club,champ.uid,'All-Star break')
}
function awardNight(s){
  const ids=Object.keys(s.lines).map(Number)
  const line=id=>stats(s,id)
  const choose=(title,eligible,score)=>{
    const choices=ids.filter(id=>eligible(s.people[id],line(id))).map(id=>[id,score(s.people[id],line(id),id)])
      .filter(([,score])=>Number.isFinite(score)).sort((a,b)=>b[1]-a[1]||a[0]-b[0])
    if(choices.length&&choices[0][1]>0)s.awards.push([title,choices[0][0]])
  }
  const hitter=(p,l)=>p.pos<9&&l.ab>=250
  const pitcher=(p,l)=>p.pos===9&&l.outs>=180
  choose('Most Valuable Player',hitter,(p,l)=>rating(l))
  choose('Cy Young Award',pitcher,(p,l)=>110-(l.era||0)*10+(l.so||0)*.018-(l.whip||0)*2)
  choose('Rookie of the Year',(p,l)=>p.debut===s.year&&(p.pos===9?l.outs>=90:l.ab>=120),(p,l)=>rating(l))
  choose('Batting Champion',hitter,(p,l)=>(l.avg||0)*100)
  for(const [title,key] of [['Home Run Leader','hr'],['Hits Leader','h'],['RBI Leader','rbi'],['Stolen Base Leader','sb']])
    choose(title,(p,l)=>p.pos<9&&l[key]>0,(p,l)=>l[key])
  choose('ERA Leader',pitcher,(p,l)=>120-(l.era||0)*12)
  choose('Strikeout Leader',pitcher,(p,l)=>l.so||0)
  choose('Wins Leader',(p,l)=>p.pos===9&&l.w>0,(p,l)=>l.w||0)
  choose('Saves Leader',(p,l)=>p.pos===9&&l.sv>0,(p,l)=>l.sv||0)
  for(let pos=0;pos<=8;pos++){
    const code=positionCodes[pos]
    choose('Silver Slugger · '+code,(p,l)=>p.pos===pos&&l.ab>=200,(p,l)=>(l.ops||0)*100)
    if(pos<8)choose('Gold Glove · '+code,(p,l)=>p.pos===pos&&l.chances>=45,(p,l)=>(l.fld||0)*100+l.chances*.00001)
  }
  rookieClass(s)
  uniqueNames(s)
}
export function advanceDay(s,live=null){
  if(s.winner!==null||s.fantasy)return false
  const schedule=fixtures(s),post=s.day>=100,day=s.day
  if(live&&!schedule.some(([a,b])=>a===live.a&&b===live.b))throw Error('That game is no longer on the schedule.')
  const division=live?.division??0
  if(![0,1,2].includes(division)||division&&(post||day%2))throw Error('No affiliate game scheduled today.')
  const result=(a,b,level)=>live&&division===level&&live.a===a?live:runMatch(s,a,b,level,undefined,true)
  const completed=schedule.map(([a,b])=>finish(s,a,b,result(a,b,0)))
  s.boxes.push(completed)
  if(!post){
    if(day%2===0){
      s.minor.push(schedule.map(([a,b])=>[a,b,...[1,2].map(level=>finish(s,a,b,result(a,b,level),level).runs)]))
    }
    for(const [i,org] of s.clubs.entries()){
      for(const id of org[0]){
        const p=s.people[id]
        if(p.injury>0){
          p.injury--
          p.missed=(p.missed||0)+1
          if(!p.injury&&!p.rehab)p.recovered=s.day
          if(p.rehab&&p.injury===0){
            if(p.rehab==='fast'&&rand(s)<.22-.045*facilityLevel(s,i,'medical')){
              p.injury=3;p.rehab='rest'
              log(s,p.name+' needs three more games','Medical staff paused the accelerated return.',i,id,'Medical')
              continue
            }
            p.rehab=false
            p.recovered=s.day
            log(s,p.name+' cleared for return','Completed a supervised rehab assignment.',i,id,'Medical')
          }
        }
        else if(p.slot<10||rotation.includes(p.slot)||s.workload?.[id]?.day===day){
          const stress=p.pos===9?Math.max(0,workload(s,id)-60)/70:0
          const risk=.00094*(1+stress+.025*Math.max(0,p.age-30))*(1-.06*facilityLevel(s,i,'medical'))
          if(rand(s)>=risk)continue
          p.injury=2+pick(s,12)
          p.diagnosis=p.pos===9?['Elbow soreness','Sore shoulder','Back tightness'][pick(s,3)]:
            ['Wrist strain','Sore shoulder','Hamstring strain'][pick(s,3)]
          log(s,p.name+' to miss '+p.injury+' games',p.diagnosis+' · '+teams[i].nickname,i,id,'Medical')
        }
      }
    }
    if(day%10===9){
      trainingDay(s,()=>rand(s));develop(s)
      reviewRoles(s,(p,what,note)=>log(s,p.name+' '+what,teams[p.club].nickname+' · '+note,p.club,p.uid,'Playing time'))
    }
    if(day>20&&day<74&&day%4===1)frontOffice(s)
    else if(s.block.length&&day<75){const [a,b]=s.block.shift();if(rand(s)<.78&&s.people[a].club!==s.people[b].club)trade(s,[a],[b])}
    if(day%7===6){
      const leader=rank(s)[0],line=s.table[0][leader]
      log(s,teams[leader].nickname+' lead the league',line.w+'–'+line.l+' overall, '+line.last.reduce((a,b)=>a+b,0)+' wins in the last '+line.last.length+'.',leader,null,'Weekly report')
    }
  }
  const best=completed.flatMap(g=>g.players.map(p=>[g,p,p[3]+p[4]*2+p[5]+p[6]*.22+p[8]*.43-p[7]])).sort((a,b)=>b[2]-a[2])[0]
  const [game,line]=best,star=s.people[line[0]]
  log(s,star.name+' leads the daily highlights',teams[game.a].id+' '+game.runs[0]+' · '+teams[game.b].id+' '+game.runs[1]+'   /   '+
    (line[6]?line[8]+' strikeouts and '+line[7]+' earned runs':line[3]+' for '+line[2]+' with '+line[5]+' RBI'),line[1]?game.b:game.a,line[0],occasions[day]||'Around the league')
  s.day++;s.date++
  if(s.day===50)festival(s)
  if(s.day===100)bracket(s)
  if(post&&s.rounds.at(-1).every(m=>m.winner!==null)){
    if(s.rounds.length===4){s.winner=s.rounds.at(-1)[0].winner;awardNight(s)}
    else bracket(s)
  }
  return true
}
export function rehab(s,club,id,plan='normal'){
  if(!['normal','fast'].includes(plan))return false
  const p=s.people[id]
  if(!p||p.club!==club||p.level!==0||p.injury<3||p.rehab||s.day>=100)return false
  if(s.clubs[club][0].some(uid=>s.people[uid].rehab))return false
  p.rehab=plan==='fast'?'fast':true
  p.injury=Math.max(1,p.injury-Math.max(1,Math.floor(p.injury/4))-(plan==='fast'?2:0)-Math.floor(facilityLevel(s,club,'medical')/2))
  log(s,p.name+' starts rehab',p.injury+' games until reevaluation.',club,id,'Medical')
  return true
}
export function hireTrainer(s,club,id){
  const p=s.people[id]
  if(!s.clubs[club]||!p?.retired||Object.values(s.trainers||{}).includes(id)||Object.values(s.coaches).includes(id))return false
  ;(s.trainers??={})[club]=id
  log(s,teams[club].nickname+' appoint '+p.name,(pitcher(p)?'Pitching':'Hitting')+' development specialist.',club,id,'Farm report')
  return true
}
export function marketEligible(s,club,id){
  if(s.winner==null||!s.clubs[club])return false
  const p=s.people[id]
  if(!p||p.club===club||p.level!==0)return false
  const own=s.people[s.clubs[club][0][p.slot]]
  // Don't promise a vacancy that can disappear because of retirement.
  return own!=null&&pitcher(p)===pitcher(own)&&[p,own].every(q=>q.years===1&&q.age<35&&
    s.filings?.[q.club]!==q.uid)
}
// Deterministic demand means reopening the front office doesn't reroll bids.
export function rivalBids(s){
  if(s.winner==null)return []
  const limit=payrollLimit(s),bids=[]
  const pool=s.clubs.flatMap(([ids])=>ids.map(id=>s.people[id])).filter(p=>p.years===1&&p.age<35)
  for(const [club,[ids]] of s.clubs.entries()){
    if(club===s.favorite)continue
    const payroll=ids.reduce((sum,id)=>sum+s.people[id].salary,0)
    let best
    for(const p of pool){
      if(s.offers?.[club+'-'+p.slot]||!marketEligible(s,club,p.uid))continue
      const own=s.people[ids[p.slot]],gain=value(p)-value(own)
      const fit=gain+(s.table[0][club].w<48?(own.age-p.age)*.55:0)+.18*(p.potential-own.potential)
      if(fit<2)continue
      const years=p.age<29?3:p.age<32?2:1,ask=marketQuote(s,p,years)
      const amount=Math.round(ask*(1+Math.min(.13,fit*.007))*10)/10
      if(payroll-own.salary+amount>limit||amount>55)continue
      const priority=fit-.35*(amount-own.salary)
      if(!best||priority>best.priority)best={club,id:p.uid,years,amount,ask,priority,cpu:true}
    }
    if(best)bids.push(best)
  }
  return bids
}
export function marketQuote(s,p,years){
  const production=Math.min(1,Math.max(0,rating(s.lines[p.uid]||{}))/100)
  return Math.max(.7,Math.round(salary(p)*(1.14+.13*production-.035*years)*10)/10)
}
export function payrollLimit(s){
  const payrolls=s.clubs.map(([ids])=>ids.reduce((n,id)=>n+s.people[id].salary,0)).sort((a,b)=>a-b)
  return Math.max(100,Math.ceil(payrolls[24]*1.25))
}
export function offerContract(s,club,id,years,amount){
  if(!marketEligible(s,club,id)||![1,2,3].includes(years)||!Number.isFinite(amount)||amount<.7||amount>55)return false
  const p=s.people[id],offers=s.offers??={}
  const key=club+'-'+p.slot
  const total=s.clubs[club][0].reduce((sum,uid,k)=>sum+(k===p.slot?amount:offers[club+'-'+k]?.amount??s.people[uid].salary),0)
  if(total>payrollLimit(s))return false
  offers[key]={club,id,years,amount:Math.round(amount*10)/10,ask:marketQuote(s,p,years)}
  return true
}
export function nextYear(s){
  if(s.winner===null)return false
  const order=rank(s).reverse()
  const report={year:s.year,winner:s.winner,standings:s.table[0],awards:s.awards,rounds:s.rounds,
    lines:Object.entries(s.lines).map(([id,l])=>[+id,s.people[id].club,l]),picks:[],retired:[],signings:[],hearings:[]}
  const totals={ab:0,h:0,hr:0,outs:0,er:0,ha:0,bba:0}
  for(const line of Object.values(s.lines))for(const k in totals)totals[k]+=line[k]||0
  report.leagueTotals=totals
  Object.assign(report,snapshotSeasonArchive(s))
  report.champions=s.clubs[s.winner][0].slice();report.deals=s.deals
  report.market=[]
  report.recruits=s.recruits||{}
  report.payroll=s.clubs.map(([ids])=>Math.round(ids.reduce((n,id)=>n+s.people[id].salary,0)*10)/10)
  const markets=Object.values(s.offers||{}).filter(o=>marketEligible(s,o.club,o.id)&&
    s.offers[o.club+'-'+s.people[o.id].slot]===o)
  const rivals=rivalBids(s)
  markets.push(...rivals)
  report.bids=markets.map(({club,id,years,amount,cpu})=>({club,id,years,amount,cpu:!!cpu}))
  s.history.push(report)
  // The draft replaces one academy player per club. Keep every level full.
  for(const i of order){
    // Preserve this winter's international signing at its academy position.
    const protectedSlot=s.people[s.recruits?.[i]]?.slot
    const choices=draftBoard(s,i)
    const id=choices.find(uid=>s.people[uid].slot!==protectedSlot)??choices[0]
    const p=s.people[id],org=s.clubs[i]
    const out=org[3][p.slot]
    s.people[out].level=-1
    org[3][p.slot]=id;p.club=i
    s.draft.splice(s.draft.indexOf(id),1)
    report.picks.push([i,id])
  }
  for(const id of s.draft)s.people[id].level=-1
  s.draft=[]
  const agents=range(20).map(()=>[])
  const eligible=new Set(teams.flatMap(({index:i})=>hearings(s,i).filter(id=>s.filings?.[i]===id)))
  s.filings={}
  for(const p of s.people.slice()){
    if(p.level<0)continue
    p.age++;p.years--;p.injury=0;p.rehab=false;delete p.recovered
    const experience=(s.lines[p.uid]?.g||0)+(s.farm[p.uid]?.g||0)
    const before=value(p),prior=Object.fromEntries(skills.map(k=>[k,p[k]]))
    const form=performance(s,p)
    const primary=skillTier(p)
    const room=p.potential-before
    const growth=p.age>32?-1-pick(s,p.age>35?3:2):
      p.age<28&&room>0?Math.min(room,pick(s,p.age<24?3:2)+(room>12?1:0)):0
    // Speed declines earlier than pitch command and contact. Season
    // experience and a gradual ceiling keep veterans from aging in lockstep.
    // Distinguish late bloomers from early peaks. Workload and time missed
    // affect recovery, without spending additional random draws on cosmetic traits.
    const careerType=Math.imul(p.uid+73,0x45d9f3b)>>>0
    const peak=26+(careerType%6)+(pitcher(p)?1:0)
    const durable=p.trait==='Workhorse'||(careerType>>>8)%6===0
    const late=p.age>=27&&p.age<peak&&room>4&&experience>22&&form>0
    for(const skill of skills){
      let change=growth
      if(late&&skill===primary&&change===0)change++
      if(change<0&&durable&&skill===primary&&p.age<36&&p.missed<8)change++
      if(p.age>peak&&p.missed>=22&&(skill==='speed'||skill==='arm'))change--
      // Extended injuries cost training time, even for high-upside prospects.
      if(change>0&&p.missed>=10&&skill!==primary)change--
      if(skill===primary&&experience>=20){
        if(form>.38&&p.age<peak+2&&room>0)change++
        if(form<-.38&&p.age>peak+2)change--
      }
      if(skill==='speed'&&p.age>=peak+1)change-=p.age>34?2:1
      if((skill==='contact'||skill==='arm'&&pitcher(p))&&p.age<peak+6&&change<0)change++
      if(experience>(pitcher(p)?15:40)&&p.age<peak&&value(p)<p.potential)change+=pick(s,2)
      // Players specialize as they mature. Secondary skills do not all
      // increase at the same rate as a prospect's strongest tool.
      if(change>0&&skill!==primary&&((p.uid+skills.indexOf(skill)+p.age)%3===0||value(p)>=p.potential))change--
      if(p.age>peak+4&&skill==='field'&&p.age%2===0)change--
      p[skill]=cap(p[skill]+change)
    }
    const changes=skills.filter(k=>p[k]!==prior[k]).map(k=>[k,p[k]-prior[k]])
    p.lastDevelopment={year:s.year,from:before,to:value(p),changes,missed:p.missed||0}
    delete p.missed
    if(p.age>peak+2)p.potential=Math.max(value(p),p.potential-2)
    else if(p.age<=25&&experience>35&&p.potential-value(p)<6&&rand(s)<.22)p.potential=cap(p.potential+1)
    if(p.level){
      p.years=Math.max(1,p.years)
      // Farm veterans must age out too. Refill just their own affiliate
      // slot, preserving IDs for career totals, awards and saved profiles.
      if(p.age>=39){
        const level=p.level,slot=p.slot
        const fresh=makeRoster('affiliate-'+p.uid+'-'+s.year,20)[slot]
        s.clubs[p.club][level][slot]=person(s,fresh,p.club,slot,level)
        p.level=-2;p.retired=s.year
        if(s.career[p.uid]?.g)report.retired.push(p.uid)
      }
      continue
    }
    const retirementRisk=Math.max(.08,Math.min(.6,.18+.07*(p.age-36)+(experience<10?.12:0)-(durable?.07:0)-Math.max(-.1,Math.min(.1,form*.08))))
    if(p.age>=39||p.age>=36&&rand(s)<retirementRisk){
      const org=s.clubs[p.club],k=p.slot
      p.level=-2;p.retired=s.year
      report.retired.push(p.uid)
      if(rating(s.career[p.uid]||{})>150)s.coaches[p.club]=p.uid
      for(let j=0;j<3;j++){
        const incoming=org[j+1][k]
        if(incoming==null)break
        org[j][k]=incoming
        const promoted=s.people[incoming]
        promoted.level=j
        if(!j)promoted.years=3
      }
      const level=k<10?3:0
      const fresh=makeRoster('intake-'+p.id+'-'+s.year,20)[k]
      org[level][k]=person(s,fresh,p.club,k,level)
    }else if(eligible.has(p.uid)){
      p.years=1;p.arbitrated=true;p.salary=awardSalary(s,p.uid)
      report.hearings.push([p.uid,p.club,p.salary])
    }else if(p.years<=0){
      p.years=1+pick(s,5);p.salary=salary(p)
      agents[p.slot].push(p)
    }
  }
  for(const pool of agents.flatMap(group=>[group.filter(pitcher),group.filter(p=>!pitcher(p))])){
    if(pool.length<2)continue
    pool.sort((a,b)=>value(b)-value(a))
    const buyers=pool.map(p=>p.club).sort((a,b)=>order.indexOf(a)-order.indexOf(b))
    // Both clubs must have a vacancy in the same role. Assign winning
    // offers first, leaving a one-to-one matching of the remaining slots.
    const placed=new Set(),filled=new Set()
    for(const bid of markets.filter(o=>pool.some(p=>p.uid===o.id)&&buyers.includes(o.club))
      .sort((a,b)=>b.amount-a.amount||order.indexOf(a.club)-order.indexOf(b.club))){
      const p=s.people[bid.id]
      const ask=Math.max(.7,bid.ask)
      if(placed.has(p.uid)||filled.has(bid.club)||bid.amount<ask)continue
      const i=pool.indexOf(p),j=buyers.indexOf(bid.club)
      ;[buyers[i],buyers[j]]=[buyers[j],buyers[i]]
      p.years=bid.years;p.salary=bid.amount
      placed.add(p.uid);filled.add(bid.club)
      report.market.push({...bid})
    }
    for(const [i,p] of pool.entries()){
      if(p.club!==buyers[i])report.signings.push([p.uid,p.club,buyers[i],p.salary])
      p.club=buyers[i];s.clubs[p.club][0][p.slot]=p.uid
    }
  }
  election(s,report)
  s.offers={};s.recruits={};s.reports={}
  s.year++
  uniqueNames(s)
  opening(s)
  log(s,teams[report.winner].nickname+' return as champions',report.signings.length+' off-season signings and '+report.retired.length+' retirements.',report.winner)
  return true
}
