import {appearanceSeed} from './appearance.js'

const key='slb:played:v1'
const playerKey=p=>appearanceSeed(p.id+'|'+p.name)
const seriesKey=g=>g.teams.map(t=>t.id).sort().join('/')
function read(storage){
  try{
    const book=JSON.parse((storage||localStorage).getItem(key))
    if(book?.meetings&&book.batters&&Array.isArray(book.games))return book
  }catch{}
  return {meetings:{},batters:{},games:[]}
}

// These are games actually played on this browser. Never include simulations,
// practice swings or exhibition statistics in the franchise record.
export function prepareHistory(g,storage){
  if(g.opts.practice)return
  const book=read(storage)
  g.historyId??=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
  g.lastMeeting=book.meetings[seriesKey(g)]
  g.careers={}
  for(const p of g.players.flat())g.careers[p.id]=book.batters[playerKey(p)]||{ab:0,h:0,hr:0,rbi:0}
}

export function recordHistory(g,storage){
  if(!g.historyId||g.phase!=='final')return
  const book=read(storage)
  if(book.games.includes(g.historyId))return
  book.games=[g.historyId,...book.games.slice(0,127)]
  const [away,home]=g.runs
  book.meetings[seriesKey(g)]={winner:g.teams[Number(home>away)].id,margin:Math.abs(home-away)}
  for(const p of g.players.flat()){
    const game=g.stats.get(p.id)
    if(!game?.ab&&!game?.rbi)continue
    const line=book.batters[playerKey(p)]??={ab:0,h:0,hr:0,rbi:0}
    for(const k of Object.keys(line))line[k]+=game[k]||0
  }
  try{(storage||localStorage).setItem(key,JSON.stringify(book))}catch{}
}

export function rematch(g){
  const last=g.lastMeeting
  if(last)return 'roundup-'+(last.margin===1?0:last.winner===g.teams[1].id?2:3)
}

export function playedTotals(person,storage){
  const line=read(storage).batters[playerKey(person)]
  return ['ab','h','hr','rbi'].map(key=>Math.max(0,Math.trunc(Number(line?.[key])||0)))
}

export function careerLine(g){
  const c=g.careers?.[g.hitter.id]
  if(!c?.ab)return ''
  return `${c.h} H · ${c.hr} HR · ${c.rbi} RBI`
}

export function comparison(g){
  if(g.opts.practice||g.phase!=='ready'||g.strikes||g.balls||g.age>.7||g.on[2])return ''
  if(!g.on[1]&&g.hitter.power<85&&g.inning<g.opts.innings&&g.score[g.half].order!==0)return ''
  const panel=(a,team,label,value)=>`<div style="--club:${team.primary};--rating:${Math.min(100,value)}%">
    <small>${team.id} &nbsp; ${label} <b>${value}</b></small><strong>${a.lastName}</strong><i></i></div>`
  return `<aside class="versus">${panel(g.hitter,g.offense,'Power',g.hitter.power)}<em>VS</em>${panel(g.pitcher,g.defense,'Arm',g.pitcher.arm)}</aside>`
}
