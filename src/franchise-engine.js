import {teams} from './data/teams.js'
import {customize} from './rosters.js'

export const rounds = teams.length - 1
export const stages = ['Quarterfinals','Semifinals','League championship']
export const traits = ['contact','power','speed','field','arm']
const pool = teams.flatMap(t => t.roster)
const battingKeys = ['ab','h','hr','bb','k']
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x))
const belongs = (s,fixture) => fixture[0]===s.club || fixture[1]===s.club
const winner = ([away,home,a,h]) => a>h ? away : home

// A circle rotation gives each club every opponent once. Reverse venues each year.
export function schedule(day,year=1){
  const order = [rounds,...Array.from({length:rounds},(_,i)=>(i+day+13*(year-1))%rounds)]
  return Array.from({length:teams.length/2},(_,i)=>{
    const a=order[i], b=order[rounds-i]
    const gap=(b-a+teams.length)%teams.length
    const hosts=gap===teams.length/2 ? a<b : gap<teams.length/2
    return hosts===(year%2===1) ? [b,a] : [a,b]
  })
}

export function newSeason(club,settings={},id=Date.now().toString(36)){
  return {
    id,club,year:1,days:[],bracket:[],history:[],points:3,trades:[],batting:{},
    level:settings.level??0, innings:settings.innings??3, time:settings.time??0,
    players:teams.map(t=>t.roster.map((_,i)=>t.index*10+i)),
    ratings:pool.map(p=>{const player=customize(p);return traits.map(k=>player[k])})
  }
}

// Persist player indices and skill values. Names and artwork always come from the original club data.
export function parseSeason(raw){
  try{
    const s=JSON.parse(raw)
    const ids=s.players.flat()
    s.batting??={}
    const ok=s.players.length===teams.length && s.players.every(list=>list.length===10&&list.every((id,i)=>(id%10===9)===(i===9))) &&
      new Set(ids).size===pool.length && ids.every(id=>Number.isInteger(id)&&pool[id]) &&
      s.ratings.length===pool.length && s.ratings.every(r=>r.length===5&&r.every(v=>Number.isInteger(v)&&v>0&&v<=99)) &&
      Number.isInteger(s.club)&&teams[s.club] && Number.isInteger(s.year) && Number.isInteger(s.points) &&
      [0,1,2].includes(s.time)&&[0,1,2].includes(s.level)&&[1,3,5,7,9].includes(s.innings) &&
      [s.days,s.trades,s.history,s.bracket].every(Array.isArray)&&s.days.length<=rounds&&s.bracket.length<=3 &&
      (!s.bracket.length||s.days.length===rounds)&&
      [...s.days,...s.bracket].every((day,i)=>
        day.length===(i<rounds?teams.length/2:4>>(i-rounds))&&
        new Set(day.flatMap(g=>g.slice(0,2))).size===day.length*2&&
        day.every(g=>g.length===4&&teams[g[0]]&&teams[g[1]]&&g[2]!==g[3]&&g.every(n=>Number.isInteger(n)&&n>=0))) &&
      s.trades.every(t=>t.length===3&&t.every(Number.isInteger)&&pool[t[0]]&&pool[t[1]]&&teams[t[2]])&&
      s.history.every(h=>h.length===4&&h.every(Number.isInteger)&&teams[h[1]])&&
      Object.values(s.batting).every(line=>Array.isArray(line)&&line.length===5&&line.every(v=>Number.isInteger(v)&&v>=0))
    return ok ? s : null
  }catch{return null}
}

export function teamFor(s,club){
  const used=new Set()
  const roster=s.players[club].map(id=>{
    const p=customize(pool[id])
    traits.forEach((k,j)=>p[k]=s.ratings[id][j])
    while(used.has(p.number))p.number=p.number%99+1
    used.add(p.number)
    return p
  })
  const avg=k=>Math.round(roster.slice(0,9).reduce((v,p)=>v+p[k],0)/9)
  return {...teams[club],roster,ratings:[avg('contact'),avg('power'),roster[9].arm,avg('speed')]}
}

export function standings(s){
  const rows=teams.map(t=>({club:t.index,w:0,l:0,rs:0,ra:0,diff:0}))
  for(const day of s.days)for(const [a,h,ar,hr] of day){
    rows[a].rs+=ar; rows[a].ra+=hr; rows[h].rs+=hr; rows[h].ra+=ar
    rows[ar>hr?a:h].w++; rows[ar>hr?h:a].l++
  }
  for(const r of rows)r.diff=r.rs-r.ra
  return rows.sort((a,b)=>b.w-a.w || b.diff-a.diff || b.rs-a.rs || a.club-b.club)
}

export function champion(s){
  return s.bracket.length===3 ? winner(s.bracket[2][0]) : null
}

export function fixtures(s){
  if(s.days.length<rounds)return schedule(s.days.length,s.year)
  if(champion(s)!==null)return []
  const ranked=standings(s).slice(0,8).map(r=>r.club)
  const field=s.bracket.length ? s.bracket.at(-1).map(winner) : [0,7,3,4,1,6,2,5].map(i=>ranked[i])
  const matchups=[]
  for(let i=0;i<field.length;i+=2)
    matchups.push(field.slice(i,i+2).sort((a,b)=>ranked.indexOf(b)-ranked.indexOf(a)))
  return matchups
}

export function myGames(s){
  return [...s.days,...s.bracket].map(day=>day.find(g=>belongs(s,g))).filter(Boolean)
}

export function nextMatch(s){
  const fixture=fixtures(s).find(g=>belongs(s,g))
  if(!fixture)return null
  const [a,h]=fixture
  const fixtureId=[s.id,s.year,s.days.length,s.bracket.length,a,h].join('-')
  return {away:teamFor(s,a),home:teamFor(s,h),user:s.club===a?0:1,level:s.level,innings:s.innings,time:s.time,
    franchise:true,fixtureId}
}

// Simulated games use a run distribution weighted by both lineups, pitching and defense.
function simulate(s,a,h,rng){
  const away=teamFor(s,a),home=teamFor(s,h)
  function runs(offense,defense){
    const [contact,power,,speed]=offense.ratings
    const field=defense.roster.reduce((sum,p)=>sum+p.field,0)/10
    const rate=.5+(contact-70)*.009+(power-68)*.008+(speed-70)*.004-(defense.ratings[2]-70)*.004-(field-70)*.003
    const threshold=Math.exp(-clamp(rate,.17,1)*s.innings*(offense===home?1.07:1))
    let n=0,draw=rng()
    while(draw>threshold && n<40){draw*=rng();n++}
    return n
  }
  let ar=runs(away,home),hr=runs(home,away)
  if(ar===hr){if(rng()<.475)ar++;else hr++}
  return [ar,hr]
}

// One day is atomic. A completed live game replaces only its own simulated score.
export function advance(s,live=null,rng=Math.random){
  const slate=fixtures(s)
  if(!slate.length)return false
  if(live && (!live.fixtureId||nextMatch(s)?.fixtureId!==live.fixtureId||
    !Array.isArray(live.runs)||live.runs.length!==2||live.runs[0]===live.runs[1]||
    !live.runs.every(v=>Number.isInteger(v)&&v>=0)))return false
  const results=slate.map(pair=>{
    const score=live&&belongs(s,pair)?live.runs:simulate(s,...pair,rng)
    return [...pair,...score]
  })
  // Keep real box scores separate from score-only simulations.
  if(live?.stats instanceof Map){
    const pair=slate.find(g=>belongs(s,g))
    for(const id of pair.flatMap(t=>s.players[t])){
      const line=live.stats.get(pool[id].id)
      if(!line)continue
      const totals=s.batting[id]??=[0,0,0,0,0]
      battingKeys.forEach((key,i)=>totals[i]+=line[key]??0)
    }
  }
  if(s.days.length<rounds)s.days.push(results)
  else s.bracket.push(results)
  if(results.some(g=>belongs(s,g)))s.points+=live?2:1
  if(champion(s)!==null){
    const own=standings(s).find(r=>r.club===s.club)
    s.history.push([s.year,champion(s),own.w,own.l])
  }
  return true
}

export function train(s,slot,attribute){
  const id=s.players[s.club][slot]
  if(s.points<1||!traits[attribute]||id===undefined||s.ratings[id][attribute]>=99)return false
  s.ratings[id][attribute]++
  s.points--
  return true
}

export function moveBatter(s,slot,step){
  if(!Number.isInteger(slot)||![-1,1].includes(step)||slot<0||slot>8||slot+step<0||slot+step>8)return false
  const r=s.players[s.club]
  const moving=r[slot]
  r[slot]=r[slot+step]
  r[slot+step]=moving
  return true
}

export const playerName=id=>customize(pool[id]).name
export function overall(s,id){
  const weights=id%10===9?[0,0,0,.15,.85]:[.3,.3,.18,.14,.08]
  return Math.round(s.ratings[id].reduce((sum,v,i)=>sum+v*weights[i],0))
}

export function canTrade(s){
  return (s.days.length<rounds||champion(s)!==null)&&s.trades.length<3
}

export function tradeAllowed(s,slot,other,end){
  if(!canTrade(s)||other===s.club||!s.players[other]||!Number.isInteger(slot)||!Number.isInteger(end)||(slot===9)!==(end===9))return false
  const give=s.players[s.club][slot],get=s.players[other][end]
  return give!==undefined&&get!==undefined&&overall(s,give)+2>=overall(s,get)
}

export function trade(s,slot,other,end){
  if(!tradeAllowed(s,slot,other,end))return false
  const give=s.players[s.club][slot],get=s.players[other][end]
  s.trades.push([give,get,other])
  s.players[s.club][slot]=get
  s.players[other][end]=give
  return true
}

export function nextSeason(s,rng=Math.random){
  if(champion(s)===null)return false
  // Training and trades carry over. All clubs have a small offseason skill adjustment.
  for(const skills of s.ratings)for(let i=0;i<skills.length;i++){
    skills[i]=clamp(skills[i]+Math.floor(rng()*5)-2,35,99)
  }
  s.points+=6
  s.year++
  s.days=[];s.bracket=[];s.trades=[];s.batting={}
  return true
}
