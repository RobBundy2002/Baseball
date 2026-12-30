import {Vector3} from 'three'
import {brand,icon,logo} from './art.js'
import {teams} from './data/teams.js'
import {heritage} from './data/heritage.js'
import {player} from './player.js'
import {dispose} from './park.js'
import {parkCamera} from './park-tour.js'
import {rosterFor} from './rosters.js'
import {read} from './franchise-saves.js'
import {career,rank} from './showcase.js'
import './home.css'

const v=(...p)=>new Vector3(...p)
let lastMode=''
const modes=[
  ['play-now','Play Now','play','Pick your clubs, uniforms and game length.'],
  ['universe','League Universe','trophy','Manage a club, play games or simulate seasons across 50 teams.'],
  ['career','Road to Glory','user','Hit, pitch, play both ways or lock a defensive position.'],
  ['derby','Home Run Derby','ball','Take on seven sluggers or swing for a solo record.'],
  ['ev-hub','More modes','trophy','Postseason, tournaments, vintage seasons, fantasy draft, park designer and manager mode.'],
  ['training','Practice','controls','Take swings, work on pitches or run the tutorial.'],
  ['leaders','League Central','cpu','Compare player ratings, season stats and career leaders.'],
  ['settings','Rosters','swap','Edit players, equipment and walk-up music.'],
  ['multiplayer','Online Play','ball','Find an opponent, compete for Elo or host a private game.'],
  ['highlights','Replay Library','replay','Watch your last 12 exported clips on this device.'],
  ['tour-1','Stadium Explorer','pin','Tour 50 modern ballparks and six historic parks.'],
  ['options','Settings','settings','Adjust graphics, commentary and controls.']
]
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.hasAttribute('data-quiet')
export function launchMenu(ui,view,opts,saves,first,tools){
  const start=performance.now()*.001
  let lift=0,club,roster,slugger,batSide
  const all=modes.slice()
  if(saves.length){
    const g=saves[0]
    all.unshift(['continue','Continue','replay',g.teams[0].id+' '+g.runs[0]+' – '+g.runs[1]+' '+g.teams[1].id+'  ·  '+g.label])
  }
  const groups={customize:['options','settings'],extras:['highlights','leaders']}
  // Old saves remain accessible, but only Universe starts new seasons.
  if([0,1,2].some(slot=>read(slot))){
    groups.extras.push('legacy-season')
    all.push(['legacy-season','Legacy saves','replay','Continue or export a season from the old Franchise mode.'])
  }
  const root=all.filter(([key])=>!Object.values(groups).some(items=>items.includes(key)))
  root.push(['customize','Customize','settings','Settings and rosters.'],['extras','Extras','trophy','Replay Library and League Central.'])
  let list=root,section=''
  const pro=career()
  const clubProfile=pro?teams[pro.club]:opts.user?opts.home:opts.away
  const profile=pro?rank(pro)+' · '+pro.xp+' XP':clubProfile.id+' · Club guide'
  const seed=Math.floor(Math.random()*teams.length)
  let title=first,selected=Math.max(0,list.findIndex(([key])=>key===lastMode)),parkIndex,actor,role
  const stages=[0,1,4,5]
  function host(i){
    parkIndex=i
    club=teams[(seed+17*i)%teams.length]
    roster=rosterFor(club)
    slugger=roster.slice(0,9).reduce((a,b)=>a.power>b.power?a:b)
    batSide=slugger.bats==='L'?-1:1
    view.setPark(club,i===1?opts.time:[0,2,1][i%3])
    role=null
  }
  host(0)
  const pick=(n,focus=false)=>{
    const buttons=ui.querySelectorAll('.game-list button')
    if(!buttons.length)return
    selected=(n+buttons.length)%buttons.length
    buttons.forEach((b,i)=>{
      b.classList.toggle('current',i===selected)
      b.setAttribute('aria-current',i===selected)
    })
    const [key,,,hint]=list[selected]
    if(!section)lastMode=key
    ui.querySelector('.home-hint').textContent=hint
    if(focus)buttons[selected].focus()
    const next=['universe','training','leaders'].includes(key)?'pitch':key==='settings'?'guest':'bat'
    if(role!==next){
      if(actor)dispose(actor.root)
      role=next
      const person=next==='pitch'?roster[9]:slugger
      lift=((person.height??72)-72)*.0254
      actor=player(club,true,next,person,true)
      view.scene.add(actor.root)
    }
    actor.root.visible=key!=='tour-1'
    const label=ui.querySelector('.host-player')
    if(label){
      const featured=role==='pitch'?roster[9]:slugger
      label.textContent=actor.root.visible?'#'+featured.number+'  '+featured.name+'  ·  '+(role==='pitch'?'Pitcher':role==='bat'?'Batter':'Club spotlight'):club.stadium
    }
  }
  function navigate(group=''){
    section=group
    list=group?[...groups[group].map(id=>all.find(([key])=>key===id)),['back','Back','prev','Return to the main menu.']]:root
    selected=group?0:Math.max(0,root.findIndex(([key])=>key===lastMode))
    hub()
    ui.querySelector('.game-list .current').focus({preventScroll:true})
  }
  function hub(){
    title=false
    ui.innerHTML=`<div class="league-home">
      <header>${brand}<div class="toolbar"><button data-action="find" aria-label="Quick find" title="Find a mode, club or stadium (/)" class="home-find">${icon('search')}<span>Find</span><kbd>/</kbd></button><button popovertarget="home-tools" class="more-tools">More ${icon('next')}</button></div>
      <div id="home-tools" popover aria-label="Menu shortcuts"><button class="home-profile" data-action="club-guide" data-guide-club="${clubProfile.id}" aria-label="Club guide · ${profile}">${logo(clubProfile)}<span>${profile}</span></button><button class="weekly-button" data-action="weekly">SLB Weekly</button><button class="host-compact" data-action="host-tour" data-guide-club="${club.id}">Tour ${club.stadium}</button>${tools()}</div></header>
      <div class="home-body">
        <div class="home-nav"><div class="home-eyebrow">${root.find(([key])=>key===section)?.[1]||'Main menu'}</div>
        <nav class="game-list" aria-label="Game modes">${list.map(([a,name,glyph])=>`<button data-action="${a}">${icon(glyph)}<span>${name}</span>${icon('next')}</button>`).join('')}</nav>
        <div class="home-hint"></div></div>
        <aside class="home-host"></aside>
      </div>
    </div>`
    for(const [i,b] of ui.querySelectorAll('.game-list button').entries()){
      b.onpointerenter=e=>{if(e.pointerType==='mouse')pick(i)}
      b.onfocus=()=>pick(i)
      const key=list[i][0]
      if(groups[key]||key==='back')b.onclick=e=>{
        e.stopPropagation()
        if(groups[key])lastMode=key
        navigate(groups[key]?key:'')
      }
    }
    const h=club
    const location=ui.querySelector('.home-host')
    location.style.setProperty('--club',h.primary)
    location.innerHTML=`<div class="host-identity">${logo(h)}<div><small>${h.city}, ${h.id} · Est. ${heritage[h.id].year}</small>
      <b>${h.nickname}</b><span class="host-player"></span></div></div>
      <div class="host-links"><button data-action="club-guide" data-guide-club="${h.id}">Club guide</button>
      <button data-action="host-tour" data-guide-club="${h.id}">Tour park ${icon('next')}</button></div>`
    pick(selected)
    if(!first)ui.querySelector('.game-list .current')?.focus({preventScroll:true})
  }
  if(title){
    ui.innerHTML=`<button class="title-game" data-action="enter-home" aria-label="Enter State League Baseball">
      <span class="title-mark">${brand}</span>
      <span class="title-press">Press any button to start</span></button>`
  }else hub()
  view.tourShot=(time,aspect)=>{
    const t=reduced()?0:Math.max(0,time-start)
    if(title){
      const index=Math.floor(t/12)%teams.length
      if(parkIndex!==index)host(index)
      return parkCamera(view.park.userData.tour,stages[Math.floor(t/6)%stages.length],t,aspect)
    }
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
    modes:all,
    restore(key){
      const group=Object.keys(groups).find(id=>groups[id].includes(key))||''
      if(group!==section)navigate(group)
    },
    back(){if(section)navigate()},
    launch(key){
      this.restore(key)
      ui.querySelector('.game-list [data-action="'+key+'"]')?.click()
    },
    get title(){return title},
    enter:hub,
    move(delta,horizontal=false){
      const grid=ui.querySelector('.game-list')
      if(!grid)return
      const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
      if(horizontal){
        if(columns>1)pick(selected+delta,true)
        return
      }
      const col=selected%columns
      const next=selected+delta*columns
      pick(next<0?col+columns*Math.floor((list.length-1-col)/columns):next>=list.length?col:next,true)
    },
    select(){if(title)hub();else ui.querySelector('.game-list .current').click()},
    close(){view.tourShot=null;if(actor)dispose(actor.root)}
  }
}
