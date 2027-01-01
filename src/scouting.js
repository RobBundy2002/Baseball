import {careerHitLocations} from './universe-archive.js'

import {teams} from './data/teams.js'
import {fence} from './data/parks.js'

// Scale each ray to its own park fence. Gold dots always clear the chalk arc,
// including hits from older archives without a recorded park.
export function sprayPoint([bases,angle,feet,park]){
  const radians=Math.max(-45,Math.min(45,angle))*Math.PI/180
  const wall=teams[park]?fence(teams[park],radians)/.3048:400-65*(Math.abs(radians)*4/Math.PI)**2
  const r=bases===4?Math.min(156,133+Math.max(0,feet-wall)*.16):Math.max(0,Math.min(122,feet*127/wall))
  return [160+r*Math.sin(radians),169-r*Math.cos(radians)]
}

export function scouting(s,person){
  if(person.pos===9)return
  const rows=careerHitLocations(s,person.uid)
  if(!rows.length)return
  let angle=0,deep=0
  for(const [,a,d] of rows){angle+=a;deep+=d>290}
  const n=rows.length
  return {n,pull:angle*Math.PI/180/(n+10),deep:deep/n}
}

export function gamePressure(g){
  if(g.opts.practice||g.opts.derby||g.opts.multiplayer)return 0
  const men=g.on.filter(Boolean).length
  const close=g.inning>=g.opts.innings-2&&Math.abs(g.runs[0]-g.runs[1])<=2
  const wobble=Math.max(0,58-g.confidence)/40
  return Math.min(1,.16*men+(close&&men?.17:0)+(g.balls===3?.11:0)+wobble*.5)
}
export function tippedPitch(g,pitch,draw=Math.random){
  if(!g.hitting||g.opts.multiplayer||g.opts.practice||g.opts.derby||g.energy>48)return ''
  const chance=(49-g.energy)/49*(.12+.17*gamePressure(g))
  if(draw()>=chance)return ''
  return pitch.speed>=91?'High hands · Hard stuff':pitch.dy>.22?'Deep grip · Off-speed':'Open glove · Breaking ball'
}
export function gameHistory(g){
  const a=g.hitter,b=g.pitcher
  const [trips,hits,hr]=a.duels?.[b.uid]||[]
  if(!trips)return ''
  return 'vs. '+b.lastName+' · '+hits+' H in '+trips+' PA'+(hr?' · '+hr+' HR':'')
}
// Keep the sign deterministic so a redraw can never change the recommendation.
export function catcherSign(g){
  const arm=g.arsenal,h=g.hitter
  const prev=g.heat?.findLast(p=>p.id===h.id&&p.pitcherId===g.pitcher.id)
  const damage=h.duels?.[g.pitcher.uid]?.[2]
  const waste=g.strikes===2&&g.balls<3
  const away=(h.spray?.pull||0)*(h.bats==='L'?1:-1)>.08||damage
  const pitch=g.balls===3?arm[0]:waste||prev?.mph>=90||damage?
    arm.reduce((a,b)=>b.dy>a.dy?b:a):arm[0]
  return {pitch,away:!!away,low:waste||pitch.dy>.18,
    label:pitch.name+' · '+(waste?'Below the zone':away?'Outer edge':pitch.dy>.18?'Down':'Up')}
}
export function signature(p){
  return ({'Point skyward':1,'Fist pump':7,'Salute':5,'Bat toss':3})[p.celebration]??
    [1,7,4,8,5][(p.uid??p.number??0)%5]
}
