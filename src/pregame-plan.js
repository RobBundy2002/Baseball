import {teams} from './data/teams.js'
import {heritage} from './data/heritage.js'
import {playerName} from './pa.js'
import {positionAt} from './lineup.js'
import {innings} from './franchise-stats.js'
import {teamClip} from './broadcast.js'

// Hires recombine given and family names from the original staff pool.
export function managerCall(team){
  const name=team.manager??teams[team.index]?.manager
  const full=teams.find(t=>t.manager===name)
  if(full)return ['manager-'+full.index]
  const [first,last]=(name||'').split(' ')
  const a=teams.findIndex(t=>t.manager.split(' ')[0]===first)
  const b=teams.findIndex(t=>t.manager.split(' ')[1]===last)
  if(a>=0&&b>=0)return ['managerGiven-'+a,'managerFamily-'+b]
  return playerName({name})
}

export const flyoverAt=51
const positionCall={C:2,'1B':3,'2B':4,'3B':5,SS:6,LF:7,CF:8,RF:9,DH:10,SP:11}
export const anthemLength=62
export const entranceTime=13
const insertion=27.95
export function planFor(g,mode,variation,calls){
  if(mode==='Instant')return {duration:0,calls:[],segments:[]}
  const short=mode==='Abbreviated'
  const home=g.opts.home
  const flavor=(home.index??0)%4
  const angles=[[0,5,1],[0,1,4],[0,7,1],[0,11,5]][(variation+flavor)%4].slice()
  // Once the broadcast reaches the park, feature the local crowd,
  // visiting gate or team pennants before the autograph sequence.
  angles[3]=[24,7,29,23][flavor]
  if(g.opts.home.id==='VA')angles[2]=variation%2?6:9
  else if(!angles.includes(11))angles[2]=11
  const segments=[{at:0,part:'tour',offset:0}]
  if(short)return {duration:17.3,calls:calls.slice(0,2),angles,segments}
  const schedule=calls.filter(([time])=>time<27)
  let at=insertion
  segments.push({at,part:'firstPitch'})
  at+=5.6
  for(let side=0;side<2;side++){
    if(side){
      segments.push({at,part:'meeting'})
      schedule.push([at+.34,['visitor-12']]);at+=7.6
      segments.push({at,part:'anthem'});at+=anthemLength
      segments.push({at,part:'field'});schedule.push([at+9.6,['host-28']]);at+=entranceTime
    }
    const team=g.teams[side]
    const cards=side&&teamClip(team)==='matchup-50'
    segments.push({at,part:'team',side})
    schedule.push([at+.05,cards?['lineupPASolo-12']:['lineupPASolo-'+side,teamClip(team)]])
    at+=cards?2.4:5.25
    for(let i=0;i<10;i++){
      const name=playerName(team.roster[i])
      const pos=positionCall[positionAt(team,i)]
      const featured=!!side&&name.length>0
      segments.push({at,part:'lineup',side,i,featured})
      if(side&&i===9&&!name.length)schedule.push([at+.08,['host-29']])
      if(name.length){
        const label=pos<4?'lineupPASolo-'+pos:'visitor-'+(pos-2)
        schedule.push([at+.08,[label,...name]])
      }
      at+=name.length?3.84:2.32
    }
    segments.push({at,part:'manager',side})
    const manager=managerCall(team)
    if(manager.length)schedule.push([at+.08,['visitor-'+(10+side),...manager]])
    at+=4.12
  }
  segments.push({at,part:'throwdown',side:1})
  schedule.push([at+.1,['opening-'+(14+(variation>>1)%2)]])
  return {duration:at+5.2,calls:schedule,segments,angles}
}
export function frameAt(plan,elapsed){
  const segment=plan.segments.findLast(s=>s.at<=elapsed)||plan.segments[0]
  const age=elapsed-segment.at
  const source=segment.offset==null?null:age+segment.offset
  return {...segment,age,elapsed,source,angles:plan.angles}
}
export function pitcherLine(p){
  const s=p.season
  return s?.outs?innings(s.outs)+' IP · '+s.era.toFixed(2)+' ERA · '+s.so+' K':
    (p.throws==='L'?'Left':'Right')+' arm · '+p.arm+' arm strength'
}
export function ceremonyCard(g,c){
  if(c.part==='firstPitch'){
    const team=g.teams[1],h=heritage[team.id]
    return [team,'Ceremonial first pitch',h.legend,team.city+' · Founding captain · #'+h.number]
  }
  if(c.part==='throwdown')return [g.defense,'Last warmup','Down to second',g.defender(1).lastName+' to '+g.defender(5).lastName]
  if(c.part==='team'){
    const team=g.teams[c.side]
    const lead=['Starting for your','Taking the field for your','The home lineup'][team.index%3]
    return [team,c.side?lead:'Visiting lineup',team.state+' '+team.nickname,team.city+' · Starting lineup']
  }
  if(c.part==='manager'){
    const team=g.teams[c.side]
    return [team,c.side?'Your manager':'Visiting manager',team.manager,team.state+' '+team.nickname]
  }
  if(c.part==='meeting'){
    const [away,home]=g.teams
    return [home,'At home plate','Meeting the umpire',away.nickname+' · '+home.nickname]
  }
  if(c.part==='lineup'){
    const team=g.teams[c.side],p=team.roster[c.i]
    return [team,team.nickname+' · '+(c.i===9?'Starting pitcher':'Batting '+(c.i+1)),p.name,
      '#'+p.number+' · '+positionAt(team,c.i)+' · '+(c.i===9?pitcherLine(p):p.hometown||team.city)]
  }
  if(c.part==='anthem')return [g.defense,'National anthem','The Star-Spangled Banner','1918 Service Version · John Stafford Smith']
  if(c.part==='field')return [g.defense,'Taking the field',g.defense.nickname,g.defense.stadium]
}
