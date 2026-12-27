import {Vector3} from 'three'
import {brand,icon,logo} from './art.js'
import {teams} from './data/teams.js'
import {player} from './player.js'
import {dispose} from './park.js'
import {parkCamera} from './park-tour.js'
import {rosterFor} from './rosters.js'
import {read} from './franchise-saves.js'
import {standings} from './franchise-engine.js'
import {weeklyMatch} from './network.js'
import {previewOdds} from './matchup.js'
import {career,rank} from './showcase.js'
import './home.css'
import {lastMatch} from './menu-library.js'

const v=(...p)=>new Vector3(...p)
let lastMode=''
const modes=[
  ['play-now','Play Now','play','Pick your clubs, uniforms and game length.'],
  ['season','Franchise','trophy','Build a roster and take it through the postseason.'],
  ['career','Road to Glory','user','Earn a starting job, one at-bat at a time.'],
  ['derby','Home Run Derby','ball','Take on seven sluggers or swing for a solo record.'],
  ['training','Practice','controls','Take swings, work on pitches or run the tutorial.'],
  ['leaders','League Central','cpu','Compare player ratings, season stats and career leaders.'],
  ['settings','Rosters','swap','Edit players, equipment and walk-up music.'],
  ['multiplayer','Online Play','ball','Find an opponent, compete for Elo or host a private game.'],
  ['highlights','Replay Library','replay','Watch your last 12 exported clips on this device.'],
  ['tour-1','Stadium Explorer','pin','Tour 50 modern ballparks and six historic parks.'],
  ['options','Settings','settings','Adjust graphics, commentary and controls.']
]
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.hasAttribute('data-quiet')
export function newsItems(opts){
  const season=read(),news=[]
  if(season?.days.length){
    const table=standings(season)
    const leader=table[0]
    news.push('Season '+season.year+'  /  '+teams[leader.club].nickname+' lead the league at '+leader.w+'–'+leader.l)
    for(const [a,h,r,s] of season.days.at(-1).slice(0,4))news.push('Final    '+teams[a].id+'  '+r+'    /    '+teams[h].id+'  '+s)
    const trade=season.trades.at(-1)
    if(trade)news.push(teams[season.club].nickname+' have made '+season.trades.length+' trade'+(season.trades.length>1?'s':'')+' this season')
  }
  for(const club of [opts.away,opts.home]){
    const stars=(club.bench?club.roster:rosterFor(club)).slice(0,9)
    const slugger=stars.reduce((p,q)=>p.power>q.power?p:q)
    news.push(club.id+'   /   '+slugger.name+' leads the lineup with '+slugger.power+' power')
  }
  news.push(opts.home.stadium+'   /   '+opts.home.dims[1]+' ft to center field')
  return news
}

export function ticker(opts){
  const items=newsItems(opts).map(item=>'<span>'+item+'</span>').join('')
  return '<div class="league-wire"><b>SLB <i>SPORTS</i></b><div><section>'+items+'</section><section aria-hidden="true">'+items+'</section></div></div>'
}

export function launchMenu(ui,view,opts,saves,first,tools){
  const start=performance.now()*.001
  let lift=0,club,roster,slugger,batSide
  const pinKey='slb:pinned-modes',recent=lastMatch()?.opts
  let pinned=[]
  try{pinned=[...new Set(JSON.parse(localStorage.getItem(pinKey)))].filter(k=>modes.some(([id])=>id===k)).slice(0,3)}catch{}
  const priority=k=>pinned.includes(k)?pinned.indexOf(k):3
  const list=modes.slice().sort(([a],[b])=>priority(a)-priority(b))
  if(saves.length){
    const g=saves[0]
    list.unshift(['continue','Continue','replay',g.teams[0].id+' '+g.runs[0]+' – '+g.runs[1]+' '+g.teams[1].id+'  ·  '+g.label])
  }
  const weekly=weeklyMatch()
  const pro=career(),season=read()
  const clubProfile=season?teams[season.club]:pro?teams[pro.club]:opts.user?opts.home:opts.away
  const record=season&&standings(season).find(r=>r.club===season.club)
  const profile=record?clubProfile.id+' · '+record.w+'–'+record.l:pro?rank(pro)+' · '+pro.xp+' XP':clubProfile.id+' · Club guide'
  const seed=Math.floor(Math.random()*teams.length)
  const pool=teams.map((_,i)=>teams[(seed+17*i)%teams.length])
    .filter(t=>t.id!==weekly[1].id&&t.id!==opts.home.id)
  const features=[weekly,[opts.away,opts.home],...pool.slice(0,8).map(h=>[teams[(h.index+13)%teams.length],h])]
  let title=first,selected=Math.max(0,list.findIndex(([key])=>key===lastMode)),feature=2,actor,role
  const stages=[0,1,4,5]
  function host(i){
    feature=i
    club=features[i][1]
    roster=rosterFor(club)
    slugger=roster.slice(0,9).reduce((a,b)=>a.power>b.power?a:b)
    batSide=slugger.bats==='L'?-1:1
    view.setPark(club,i===1?opts.time:[0,2,1][i%3])
    role=null
  }
  host(feature)
  const pick=(n,focus=false)=>{
    const buttons=ui.querySelectorAll('.game-list button')
    if(!buttons.length)return
    selected=(n+buttons.length)%buttons.length
    buttons.forEach((b,i)=>{
      b.classList.toggle('current',i===selected)
      b.setAttribute('aria-current',i===selected)
    })
    const [key,,,hint]=list[selected]
    lastMode=key
    ui.querySelector('.home-count').textContent=String(selected+1).padStart(2,'0')+' / '+list.length
    ui.querySelector('.home-hint').textContent=hint
    const pin=ui.querySelector('[data-pin-mode]')
    pin.disabled=key==='continue'
    pin.textContent=pinned.includes(key)?'★ Unpin':'☆ Pin'
    pin.setAttribute('aria-pressed',String(pinned.includes(key)))
    pin.title=(pinned.includes(key)?'Unpin ':'Pin ')+list[selected][1]+' · Up to three favorites'
    if(focus)buttons[selected].focus()
    const next=['season','training','leaders'].includes(key)?'pitch':key==='settings'?'guest':'bat'
    if(role!==next){
      if(actor)dispose(actor.root)
      role=next
      const person=next==='pitch'?roster[9]:slugger
      lift=((person.height??72)-72)*.0254
      actor=player(club,true,next,person,true)
      view.scene.add(actor.root)
      const stats=next==='pitch'?[['Arm',person.arm],['Fielding',person.field],['Throws',person.throws]]:[['Contact',person.contact],['Power',person.power],['Speed',person.speed]]
      const card=ui.querySelector('.home-star')
      card.style.setProperty('--club',club.primary)
      card.innerHTML=logo(club)+`<div><small>${club.nickname} &nbsp; / &nbsp; #${person.number}</small>
        <strong>${person.name}</strong><div class="star-stats">${stats.map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('')}</div></div>`
    }
    actor.root.visible=key!=='tour-1'
    ui.querySelector('.home-star').style.display=actor.root.visible?'':'none'
  }
  function hub(){
    title=false
    ui.innerHTML=`<div class="league-home">
      <header>${brand}<div class="toolbar"><button data-action="find" aria-label="Quick find" title="Find a mode, club or stadium (/)" class="home-find">${icon('search')}<span>Find</span><kbd>/</kbd></button><button class="home-profile" data-action="club-guide" data-guide-club="${clubProfile.id}" aria-label="Club guide · ${profile}">${logo(clubProfile)}<span>${profile}</span></button><button class="weekly-button" data-action="weekly">SLB Weekly</button>${tools()}</div></header>
      <div class="home-body">
        <div class="home-nav"><div class="home-eyebrow">Main menu <span class="home-count"></span></div>
        <nav class="game-list" aria-label="Game modes">${list.map(([a,name,glyph])=>`<button data-action="${a}">${icon(glyph)}<span>${pinned.includes(a)?'★ ':''}${name}</span>${icon('next')}</button>`).join('')}</nav>
        <div class="home-shortcuts"><button data-pin-mode></button>${recent?'<button data-action="last-match">Replay '+recent.away.id+' at '+recent.home.id+'</button>':''}</div><div class="home-hint"></div></div>
        <aside class="home-host"></aside><div class="home-star"></div>
      </div>
      <footer><div class="home-help"><kbd>↑</kbd><kbd>↓</kbd> Navigate <kbd>Enter</kbd> Select <kbd>P</kbd> Pin</div>
      <div class="featured-controls"><button data-cycle="-1" aria-label="Previous featured matchup">${icon('prev')}</button>
        <button class="home-match" data-action="featured"></button>
        <button data-cycle="1" aria-label="Next featured matchup">${icon('next')}</button></div></footer>
      ${ticker(opts)}
    </div>`
    for(const [i,b] of ui.querySelectorAll('.game-list button').entries()){
      b.onpointerenter=e=>{if(e.pointerType==='mouse')pick(i)}
      b.oncontextmenu=e=>{e.preventDefault();pick(i);ui.querySelector('[data-pin-mode]').click()}
      b.onfocus=()=>pick(i)
    }
    ui.querySelector('[data-pin-mode]').onclick=()=>{
      const key=list[selected][0]
      if(pinned.includes(key))pinned=pinned.filter(k=>k!==key)
      else if(pinned.length<3)pinned.push(key)
      else {ui.querySelector('[data-pin-mode]').textContent='3 pinned · Unpin one';return}
      try{localStorage.setItem(pinKey,JSON.stringify(pinned))}catch{}
      list.splice(saves.length?1:0,modes.length,...modes.slice().sort(([a],[b])=>priority(a)-priority(b)))
      selected=list.findIndex(([k])=>k===key)
      hub()
      ui.querySelector('[data-pin-mode]').focus({preventScroll:true})
    }
    for(const b of ui.querySelectorAll('[data-cycle]'))b.onclick=()=>cycle(+b.dataset.cycle)
    role=null
    showMatch(feature)
    if(!first)ui.querySelector('.game-list .current')?.focus({preventScroll:true})
  }
  let manualUntil=0
  function cycle(delta){
    manualUntil=performance.now()+12000
    showMatch((feature+delta+features.length)%features.length)
  }
  function showMatch(i){
    if(i!==feature)host(i)
    pick(selected)
    const [a,h]=features[i]
    const pair=[{...a,roster:rosterFor(a)},{...h,roster}]
    const location=ui.querySelector('.home-host')
    location.style.setProperty('--club',h.primary)
    location.innerHTML=`<div><small>${h.city} · ${h.id}</small><b>${h.stadium}</b></div>
      <button data-action="spotlight" data-park="${h.id}" aria-label="Tour ${h.stadium}">${icon('pin')} Tour park</button>`
    ui.querySelector('.home-match').innerHTML=`<small>${i===0?'Game of the Week':i===1?'Your matchup':'Featured matchup'}<br>${h.stadium}</small>${logo(a)} ${previewOdds(pair)} ${logo(h)}`
  }
  if(title){
    ui.innerHTML=`<button class="title-game" data-action="enter-home" aria-label="Enter State League Baseball">
      <span class="title-mark">${brand}</span>
      <span class="title-press">Press any button to start</span></button>`
  }else hub()
  view.tourShot=(time,aspect)=>{
    const t=reduced()?0:Math.max(0,time-start)
    const n=Math.floor(t/12)
    const index=[2,0,3,1,4,5,6,7,8,9][n%features.length]
    if(title){
      if(feature!==index)host(index)
      return parkCamera(view.park.userData.tour,stages[Math.floor(t/6)%stages.length],t,aspect)
    }
    const target=ui.querySelector('.featured-controls')
    if(target&&performance.now()>manualUntil&&!target.matches(':hover,:focus-within')&&!ui.querySelector('.home-host:is(:hover,:focus-within)')&&!document.querySelector('dialog[open]')&&feature!==index)showMatch(index)
    if(!actor.root.visible)return parkCamera(view.park.userData.tour,1,t,aspect)
    const yaw=.13*Math.sin(t*.17)+.08*(selected-3)
    const right=v(Math.cos(yaw),0,Math.sin(yaw)),forward=v(Math.sin(yaw),0,-Math.cos(yaw))
    const eye=v(-4,1.27+lift,-4),focus=eye.clone().add(forward)
    const narrow=aspect<1.04
    const height=narrow?2.22:1.91
    actor.root.position.copy(eye).addScaledVector(forward,3).addScaledVector(right,aspect*height*(narrow?.25:.16))
    actor.root.position.y=0
    actor.root.rotation.y=-yaw-(narrow?.15:.25)+(role==='bat'?-batSide*.14:role==='pitch'?-.22:-.12)+.056*Math.sin(t*.75)
    actor.pose(t,role==='pitch'?{wind:.22+.09*Math.sin(t*.85)}:{showcase:true,load:.22+.12*Math.sin(t*1.33),emotion:.15})
    return [eye,focus,2*Math.atan(height/6)*180/Math.PI]
  }
  return {
    modes:list,
    get title(){return title},
    get feature(){return features[feature]},
    enter:hub,
    cycle,
    move(delta){pick(selected+delta,true)},
    pin(){ui.querySelector('[data-pin-mode]')?.click()},
    select(){if(title)hub();else ui.querySelector('.game-list .current').click()},
    close(){view.tourShot=null;if(actor)dispose(actor.root)}
  }
}
