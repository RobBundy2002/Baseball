import {matchup} from './coverage.js'
import {logo} from './art.js'
import {teams} from './data/teams.js'
import {read} from './franchise-saves.js'
import {lookIn,roundup,segment,tradition} from './telecast-data.js'
import './telecast.css'

// Illustrated studio cutaways keep both hosts on screen even on low quality.
function portrait(i){
  const skin=['#dca079','#a86646','#eab28b'][i],hair=['#332427','#1a1620','#51281d'][i]
  return `<svg viewBox="0 0 200 235" class="tv-person p${i}" aria-hidden="true">
    <path fill="${hair}" d="M49 107V53Q47 4 100 7T151 53V107Z"/>
    <path fill="${skin}" d="M75 85H125V139H75Z"/>
    <path fill="#471c27" opacity=".42" d="M75 94H125V108L75 130Z"/>
    <path fill="#e3f4ff" d="M68 119L100 137L132 119L150 235H50Z"/>
    <path fill="var(--gold)" d="M87 136H113L106 151L114 230H86L94 151Z"/>
    <path fill="${['#1f344b','#364557','#7c234a'][i]}" d="M0 235L13 161Q16 139 69 122L100 222L131 122Q184 139 187 161L200 235Z"/>
    <path fill="#0e1a2e" d="M69 122L46 141L56 146L49 155L100 223L151 155L144 146L154 141L131 122L100 201Z"/>
    <g class="tv-face">
    <path fill="${skin}" d="M57 46Q57 15 100 15T143 46L138 89L116 112Q100 122 84 112L62 89Z"/>
    <path fill="${hair}" d="M52 65Q27 5 96 5Q157 0 146 65L134 37L123 27Q103 41 65 37Z"/>
    ${i===1?'<path fill="#281f21" d="M60 65Q70 94 84 93H116Q130 94 140 65L139 94L116 117H84L61 94Z"/>':''}
    <path d="M70 55L89 57M111 57L130 55" stroke="#34201f" stroke-width="5" stroke-linecap="round"/>
    <path d="M80 65h1M119 65h1" stroke="#241820" stroke-width="7" stroke-linecap="round"/>
    <path fill="#87372d" opacity=".42" d="M100 58L93 81H105Z"/>
    <ellipse class="tv-lips" cx="100" cy="94" rx="11" ry="2.1" fill="#441c23"/>
    <path d="M57 61V44C57 -6 143 -6 143 44V61M143 75Q143 92 122 92" stroke="#121b2b" stroke-width="5" fill="none"/>
    <path d="M56 56V75M144 56V75" stroke="#27394e" stroke-width="17" stroke-linecap="round"/>
    <rect x="114" y="87" width="14" height="9" rx="4" fill="#081523"/>
    </g></svg>`
}
export function desk(g,network){
  return `<section class="tv-desk" data-host="0">
    <header>${network}<span>Game day &nbsp; / &nbsp; ${g.opts.home.city}</span></header>
    <div class="tv-wall">${g.teams.map(t=>`<div style="--club:${t.primary}">${logo(t)}<b>${t.nickname}</b><span>${t.roster[9].throws}HP &nbsp; ${t.roster[9].name}</span></div>`).join('')}</div>
    <div class="tv-people">${portrait(0)}${portrait(1)}</div>
    <footer>${matchup(g.teams)}</footer>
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
  return `<aside class="tv-report">${portrait(2)}<div><b>Dugout report &nbsp; / &nbsp; Jules Reyes</b><span>${fieldReport(g)}</span></div></aside>`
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
const description=p=>p.batter+' • '+['','Single','Double','Triple','Home run'][p.distance]
export function intermission(g,button,network){
  const kind=segment(g)
  let body,clip
  if(kind==='scores'){
    const {away,home,play,runs}=lookIn(g)
    clip='studio-2'
    body=`<div class="tv-board">${highlight(play)}<div><small>League look-in &nbsp; / &nbsp; Simulation</small>
      <h2>${home.city} · ${play?(play.side?'Bot ':'Top ')+play.inning:'Final'}</h2>
      ${scorecard(away,home,runs)}<strong>${play?description(play):home.stadium}</strong></div></div>`
  }else if(kind==='spot'){
    const jet=(g.inning/2)%2===0
    clip=jet?'studio-7':'studio-6'
    body=`<div class="tv-commercial ${jet?'jet':''}"><small>Advertisement</small><h2>${jet?'Jetstream':'Northline'}</h2>
      <p>${jet?'See you at the next stop.':'For the long way home.'}</p>
      <svg viewBox="0 0 400 120" aria-hidden="true"><path fill="currentColor" d="${jet?'M7 47L67 54L189 54L84 8L119 6L268 54H346Q387 58 390 67Q385 76 251 77L101 113L70 109L178 77H51Z':'M0 110L103 26L170 70L241 0L400 110H292L239 46L166 113L105 70L69 110Z'}"/></svg></div>`
  }else if(kind==='ritual'){
    const r=tradition(g.offense)
    body=`<div class="tv-ritual beat-${r.i}" style="--period:${r.tempo}s;--home:${g.offense.primary}">
      <small>Seventh-inning stretch &nbsp; / &nbsp; ${g.offense.city}</small>
      <h2>${r.name}</h2><div>${Array.from({length:19},(_,i)=>`<i style="--step:${i}"></i>`).join('')}</div></div>`
  }else body=report(g)
  return {clip,markup:`<div class="tv-break ${kind}">${body}<footer>${network}<span>${g.label} &nbsp; / &nbsp; ${g.offense.id} to bat</span>${button}</footer></div>`}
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
