import {logo} from './art.js'
import {teams} from './data/teams.js'
import {read} from './franchise-saves.js'
import {roundup} from './telecast-data.js'
import './telecast.css'

// The booth speaks over a live sweep of the host's park.
export function desk(g,network){
  const [away,home]=g.teams
  return `<section class="park-opening">
    <small>${network} ${home.stadium} · ${home.city}, ${home.id}</small>
    <strong>${logo(away)}${away.nickname} <i>at</i> ${logo(home)}${home.nickname}</strong>
  </section>`
}
let priorAnswer
const answers=new WeakMap()
export function deskCue(g,i){
  if(i!==1)return i===0?'studio-0':'studio-1'
  if(!answers.has(g)){
    const [away,home]=g.teams
    const topics=[2,3,7]
    if(home.roster[9].throws==='L')topics.push(0)
    if([away,home].every(t=>t.roster.slice(0,9).filter(p=>p.speed>=78).length>=4))topics.push(1)
    if(home.dims[0]<=325&&home.dims.at(-1)<=325)topics.push(4)
    if([away,home].every(t=>t.roster[9].arm>=80))topics.push(5)
    if(g.opts.innings>=5)topics.push(6)
    const seed=g.opts.deskSeed
    const choices=seed==null?topics.filter(n=>n!==priorAnswer):topics
    priorAnswer=choices[seed==null?Math.floor(Math.random()*choices.length):seed%choices.length]
    answers.set(g,'previewDesk-'+priorAnswer)
  }
  return answers.get(g)
}
function fieldReport(g){
  const home=g.teams[1],ev=g.events[0]
  const warming=g.teams.flatMap(t=>t.pen).find(p=>p.id===g.warmingArm)
  if(warming)return warming.name +' is getting loose in the bullpen.'
  if(ev?.what==='Pinch hitter')return ev.name+' will come off the bench to hit.'
  if(ev?.what==='New pitcher')return ev.name+' will take over on the mound.'
  if(g.on[2])return g.on[2].name+' is 90 feet from home.'
  if(g.on[1])return g.on[1].name+' is in scoring position.'
  if(g.perfectFrame)return 'Three up, three down. '+g.offense.nickname+' head back to the dugout.'
  const lead=g.runs[1]-g.runs[0]
  return lead===0?'All square in '+home.city+'. '+g.hitter.name+' leads off.':
    home.nickname+(lead>0?' lead by ':' trail by ')+Math.abs(lead)+'. '+g.hitter.name+' is up next.'
}
export function report(g){
  return `<aside class="tv-report"><div><b>Dugout report &nbsp; / &nbsp; Jules Reyes</b><span>${fieldReport(g)}</span></div></aside>`
}
function scorecard(a,h,runs){
  return `<div class="tv-score">${logo(a)}<b>${a.id} &nbsp; ${runs[0]}</b><i>–</i><b>${runs[1]} &nbsp; ${h.id}</b>${logo(h)}</div>`
}
function highlight(p){
  if(!p)return ''
  const dest=['','167 94','100 30','33 94','100 162'][p.distance]
  const route='M100 162 L167 94 100 30 33 94 100 162'.split(' ').slice(0,2+p.distance*2).join(' ')
  return `<svg class="tv-gem" viewBox="0 0 200 192" aria-hidden="true">
    <path fill="#458147" stroke="#84bda2" stroke-width="3" d="M100 162L5 67Q100 -39 195 67Z"/>
    <path d="M100 162L167 94 100 30 33 94Z" fill="#228261" stroke="#cb8757" stroke-width="15"/>
    <path d="M100 162L167 94 100 30 33 94Z" fill="none" stroke="#ffecd8" stroke-width="2"/>
    <path d="${route}" stroke="#ffca54" stroke-width="6" fill="none" pathLength="1"/>
    <circle fill="white" r="6"><animateMotion path="M100 162 Q152 21 ${p.distance===4?'72 3':dest}" dur="1.3s" fill="freeze"/></circle>
    <circle r="7" fill="#ffcf63"><animateMotion path="${route}" dur="2.55s" fill="freeze"/></circle>
  </svg>`
}
export function weekly(){
  const data=roundup(read())
  const label=data.saved?'Active franchise • Last '+data.days+' game days':'Simulated league • Last seven days'
  const pages=[]
  const final=(game,title,voice)=>{
    if(!game)return
    const [a,h,x,y]=game
    pages.push({voice,html:`<small>${label}</small><h2>${title}</h2>${scorecard(teams[a],teams[h],[x,y])}<strong>${teams[h].city} &nbsp; / &nbsp; Final</strong>`})
  }
  final(data.slugfest,'Highest scoring game','studio-3')
  final(data.close,'Down to the wire','studio-2')
  if(data.feature){
    const m=data.feature,[a,h,x,y]=m.game
    pages.push({voice:'analyst-6',html:`<small>Home run spotlight &nbsp; / &nbsp; ${teams[m.club].nickname}</small>
      <h2>${m.batter}</h2>${highlight(m)}<strong>${m.hr} HR &nbsp; ${m.rbi} RBI &nbsp; / &nbsp; ${teams[a].id} ${x} – ${y} ${teams[h].id}</strong>`})
  }
  if(data.top.length)pages.push({voice:'studio-4',html:`<small>${data.saved?'Season leaders':'Weekly leaders'}</small><h2>Power leaders</h2>
    ${data.top.map(row=>`<div class="tv-leader">${logo(row.club)}<b>${row.name}</b><span>${row.hr} HR &nbsp; ${row.rbi} RBI</span></div>`).join('')}`})
  pages.push({voice:'studio-5',html:`<small>${label}</small><h2>${data.count} games</h2><strong>State League Weekly</strong>`})
  return pages
}
