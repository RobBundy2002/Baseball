import {playerName} from './pa.js'
import {positionCodes} from './data/teams.js'
import {innings} from './franchise-stats.js'
import {introDuration} from './broadcast.js'

const introStep=2.18
export const anthemLength=62
export const entranceTime=13
const insertion=27.95
export function planFor(g,mode,variation,calls){
  if(mode==='Instant')return {duration:0,calls:[],segments:[]}
  const short=mode==='Abbreviated'
  const angles=[[7,5,1],[7,1,4],[5,7,1],[7,11,5]][variation%4].slice()
  if(g.opts.home.id==='VA')angles[2]=variation%2?6:9
  const segments=[{at:0,part:'tour',offset:0}]
  if(short)return {duration:17.3,calls:calls.slice(0,2),angles,segments}
  const schedule=calls.filter(([time])=>time<27)
  let at=insertion
  for(let side=0;side<2;side++)for(let i=0;i<10;i++){
    const person=g.teams[side].roster[i]
    segments.push({at,part:'lineup',side,i})
    const name=playerName(person)
    if(name.length)schedule.push([at+.16,name])
    at+=introStep
  }
  segments.push({at,part:'anthem'});at+=anthemLength
  segments.push({at,part:'field'});at+=entranceTime
  segments.push({at,part:'warmup',offset:insertion})
  for(const [time,keys] of calls)if(time>=27)schedule.push([at+time-insertion,keys])
  return {duration:at+introDuration-insertion,calls:schedule,segments,angles}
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
  if(c.part==='lineup'){
    const team=g.teams[c.side],p=team.roster[c.i]
    return [team,team.nickname+' · '+(c.i===9?'Starting pitcher':'Batting '+(c.i+1)),p.name,
      '#'+p.number+' · '+positionCodes[c.i]+' · '+(c.i===9?pitcherLine(p):p.hometown||team.city)]
  }
  if(c.part==='anthem')return [g.defense,'National anthem','The Star-Spangled Banner','1918 Service Version · John Stafford Smith']
  if(c.part==='field')return [g.defense,'Taking the field',g.defense.nickname,g.defense.stadium]
}
