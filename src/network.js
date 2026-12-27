import {wordmark} from './club-type.js'
import {rivalry,heritage} from './data/heritage.js'
import {teams} from './data/teams.js'
import {rival} from './showcase.js'

// A shared Monday-to-Sunday schedule in UTC, independent of the player's save.
export function weeklyMatch(now=Date.now()){
  const week=Math.floor((now-4*86400000)/604800000)
  const h=((week%teams.length)+teams.length)%teams.length
  const home=teams[h]
  let away=teams[(h+13)%teams.length]
  if(away.id===rival(home.id))away=teams[(h+14)%teams.length]
  return [away,home]
}
export function telecast(opts,now){
  if(opts.practice)return ''
  if(opts.championship)return 'State League Championship'
  if(rival(opts.away.id)===opts.home.id)return 'Rivalry Series'
  const [away,home]=weeklyMatch(now)
  if(!opts.franchise&&away.id===opts.away.id&&home.id===opts.home.id)return 'Game of the Week'
  return 'State League Baseball'
}

export const network='<span class="slb-mark"><b>SLB</b><i>Sports</i></span>'
export const stations=['Auto','SLB Sports','Coastline','Night Shift']
export function stationFor(opts,choice){
  if(stations.slice(1).includes(choice))return choice
  if(opts.championship||opts.practice)return 'SLB Sports'
  return opts.time===2?'Night Shift':opts.time===1?'Coastline':'SLB Sports'
}
export function ident(station){
  if(station==='Coastline')return '<span class="slb-mark coast-mark"><b>Coast</b><i>Line</i></span>'
  if(station==='Night Shift')return '<span class="slb-mark night-mark"><b>Night</b><i>Shift</i></span>'
  return network
}
function matchupStrip(g){
  if(!g?.teams||g.opts?.practice)return ''
  const [away,home]=g.teams
  const last=g.lastMeeting
  const notes=[]
  if(g.rivalry){
    const key=[away.id,home.id].sort().join('-')
    let scores
    try{scores=JSON.parse(localStorage.getItem('slb:rivals:'+key))}catch{}
    const wins=t=>Number.isSafeInteger(scores?.[t.id])?scores[t.id]:0
    notes.push(rivalry(home.id)?.trophy)
    if(wins(away)+wins(home)>0)notes.push('Exhibitions · '+away.id+' '+wins(away)+' – '+wins(home)+' '+home.id)
  }
  if([home.id,away.id].includes(last?.winner)&&Number.isSafeInteger(last.margin)&&last.margin>0)
    notes.push('Last game · '+last.winner+' won by '+last.margin)
  if(!notes.length)notes.push(home.city+' · '+(heritage[home.id]?.slogan??home.stadium))
  return `<div class="slb-pair" style="--visitor:${away.primary};--host:${home.primary}">
    ${wordmark(away)}<b>AT</b>${wordmark(home)}<span>${notes.join(' &nbsp; / &nbsp; ')}</span></div>`
}
export function openingGraphic(event,network=ident(),game){
  return `<div class="slb-open">
    <div class="slb-ident">${network}<strong>${event}</strong>${matchupStrip(game)}</div>
  </div>
  <div class="slb-corner">${network}<em>${event}</em></div>`
}
export function replayHeader(clip,index,total,network=ident()){
  const tonight=total>0
  const sponsor=tonight?'High Tide':network.includes('Coast')?'Seabird':network.includes('Night')?'Neon Rail':'Northline'
  return `<div class="film-header">
    <div class="film-network">${tonight?'<b>SLB <i>Tonight</i></b>':network}
      <small>${tonight?'Highlight '+index+' / '+total:'Replay'} &nbsp; · &nbsp; Presented by ${sponsor}</small>
    </div><div class="replay-title">${clip.label}</div>
  </div>`
}
