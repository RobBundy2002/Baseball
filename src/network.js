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
export function openingGraphic(event){
  return `<div class="slb-open">
    <div class="slb-ident">${network}<strong>${event}</strong></div>
  </div>
  <div class="slb-corner">${network}<em>${event}</em></div>`
}
export function replayHeader(clip,index,total){
  const tonight=total>0
  const sponsor=tonight?'High Tide':'Northline'
  return `<div class="film-header">
    <div class="film-network">${tonight?'<b>SLB <i>Tonight</i></b>':network}
      <small>${tonight?'Highlight '+index+' / '+total:'Replay'} &nbsp; · &nbsp; Presented by ${sponsor}</small>
    </div><div class="replay-title">${clip.label}</div>
  </div>`
}
