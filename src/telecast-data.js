import {teams} from './data/teams.js'
import {schedule,teamFor} from './franchise-engine.js'
import {simulateGame} from './franchise-stats.js'
import {athlete} from './franchise-office.js'
import {random} from './ground.js'

// A separate seeded exhibition slate never advances a franchise or consumes game RNG.
export const dayNumber=()=>Math.floor(Date.now()/86400000)
export function lookIn(game,day=dayNumber()){
  const n=game.inning*2+game.half
  const pairs=schedule(day%49).filter(pair=>!pair.some(i=>game.teams.some(t=>t.index===i)))
  const [a,h]=pairs[(n+day)%pairs.length].map(i=>teams[i])
  const plays=[]
  const box=simulateGame(a,h,9,random(day*71+a.index),event=>plays.push(event))
  const play=plays.filter(p=>p.inning<=game.inning+1).sort((x,y)=>y.distance-x.distance||y.inning-x.inning)[0]??plays[0]
  return {away:a,home:h,play,runs:play?.score??box.runs}
}
export function roundup(season,day=dayNumber()){
  const history=season?[...season.days,...season.bracket]:[]
  const saved=history.length>0
  const games=history.slice(-7).flat(),leaders=[]
  let feature
  function candidate(batter,club,hr,rbi,game){
    if(hr&&(!feature||hr*10+rbi>feature.hr*10+feature.rbi))feature={batter,club,hr,rbi,game,distance:4}
  }
  if(saved){
    for(const row of Array.isArray(season.weekly)?season.weekly:[]){
      if(!Array.isArray(row)||row.length!==9||!row.every(n=>Number.isSafeInteger(n)&&n>=0))continue
      const [d,id,club,hr,rbi,a,h,x,y]=row
      if(d<history.length-7||d>=history.length||!teams[a]||!teams[h]||!teams[club]||id>=season.ratings.length)continue
      candidate(athlete(id).name,club,hr,rbi,[a,h,x,y])
    }
    for(const club of teams){
      const team=teamFor(season,club.index,true)
      for(const player of team.roster)if(player.season?.ab)leaders.push({club,name:player.name,...player.season})
    }
  }else{
    const totals=new Map()
    for(let d=day-6;d<=day;d++)for(const [a,h] of schedule((d%49+49)%49)){
      const result=simulateGame(teams[a],teams[h],9,random(d*71+a))
      games.push([a,h,...result.runs])
      for(const club of [teams[a],teams[h]])for(const player of club.roster.slice(0,9)){
        const line=result.stats.get(player.id)
        if(!line)continue
        candidate(player.name,club.index,line.hr,line.rbi,[a,h,...result.runs])
        const row=totals.get(player.id)??{club,name:player.name,h:0,hr:0,rbi:0}
        for(const k of ['h','hr','rbi'])row[k]+=line[k]
        totals.set(player.id,row)
      }
    }
    leaders.push(...totals.values())
  }
  const top=leaders.sort((a,b)=>b.hr-a.hr||b.rbi-a.rbi||b.h-a.h).slice(0,3)
  const score=g=>g[2]+g[3]
  const slugfest=games.slice().sort((a,b)=>score(b)-score(a))[0]
  const close=games.filter(g=>g!==slugfest).sort((a,b)=>Math.abs(a[2]-a[3])-Math.abs(b[2]-b[3])||score(b)-score(a))[0]
  return {saved,feature,slugfest,close,top,count:games.length,days:saved?Math.min(history.length,7):7}
}
export function segment(g){
  if(g.phase!=='change'||g.opts.practice)return null
  if(g.inning===7&&g.half)return 'ritual'
  if(!g.half)return g.inning%2===0?'scores':'field'
  return g.inning%2===0?'spot':'field'
}
export function analysisCall(g){
  if(g.phase!=='result'||g.done||g.outs>=3||g.walkoff)return null
  if(g.strikes===2&&g.balls<3)return 'analyst-2'
  if(g.balls===3)return 'analyst-3'
  if(g.on[0]&&g.outs<2)return 'analyst-0'
  return null
}
export function micLine(p){
  if(p.throw)return p.throw.relay&&p.throw.base===4?1:([11,3,2,4,11][p.throw.base]??11)
  if(p.pickup)return p.caught?6:p.pickup.base?8:11
  return p.air>2.6&&p.rangeFeet<295?0:p.rangeFeet>310?5:null
}
const local={
  AL:'Forge',AK:'Aurora',AZ:'Mesa',AR:'Delta',CA:'Pacific',CO:'Summit',CT:'Harbor',DE:'Diamond',
  FL:'Suncoast',GA:'Peach',HI:'Island',ID:'Pine',IL:'Windy City',IN:'Speedway',IA:'Cornfield',
  KS:'Sunflower',KY:'Bluegrass',LA:'Bayou',ME:'Lighthouse',MD:'Chesapeake',MA:'Beacon',MI:'Motor City',
  MN:'North Star',MS:'Magnolia',MO:'Gateway',MT:'Big Sky',NE:'Prairie',NV:'Neon',NH:'Granite',
  NJ:'Boardwalk',NM:'Desert',NY:'Empire',NC:'Carolina',ND:'Bison',OH:'Buckeye',OK:'Thunder',
  OR:'Timber',PA:'Keystone',RI:'Ocean',SC:'Palmetto',SD:'Badlands',TN:'Music City',TX:'Lone Star',
  UT:'Canyon',VT:'Maple',VA:'Blue Ridge',WA:'Rain City',WV:'Mountain',WI:'Lakefront',WY:'Saddle'
}
export function tradition(t){
  const i=t.index%5
  return {name:local[t.id]+' '+['Stomp','Light Show','Wave','Towel Rally','Clap'][i],i,tempo:.38+(t.seed%23)*.012}
}
