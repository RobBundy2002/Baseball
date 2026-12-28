// Browser-local shortcuts never need player names, lineups or roster data.
import {teams} from './data/teams.js'
import {icon,logo} from './art.js'

const club=id=>teams.find(t=>t.id===id)
const storageKey='slb:menu:1'
const unique=items=>[...new Set(items)]
const ids=list=>Array.isArray(list)?unique(list.filter(club)):[]
export function matchupCard({away,home,user,level,innings,time},historic=false){
  return {away:away.id,home:home.id,user,level,innings,time,historic:!!historic}
}
function valid(card){
  return card&&club(card.home)&&club(card.away)&&card.home!==card.away&&
    [0,1].includes(card.user)&&[0,1,2].includes(card.level)&&
    [1,3,5,7,9].includes(card.innings)&&[0,1,2].includes(card.time)
}
export function readLibrary(){
  let data
  try{data=JSON.parse(localStorage.getItem(storageKey))}catch{}
  const presets=Array.isArray(data?.presets)?data.presets.filter(valid).slice(0,8):[]
  return {favorites:ids(data?.favorites),recent:ids(data?.recent).slice(0,8),presets}
}
export function storeLibrary(data){
  try{localStorage.setItem(storageKey,JSON.stringify(data));return true}catch{return false}
}
export function rememberClubs(opts){
  const data=readLibrary()
  data.recent=unique([opts.user?opts.home.id:opts.away.id,opts.user?opts.away.id:opts.home.id,...data.recent]).slice(0,8)
  storeLibrary(data)
}
export function filterClubs(clubs,group,library,sorted=false){
  if(group==='all')return clubs
  const order=library[group]
  const filtered=clubs.filter(t=>order.includes(t.id))
  return sorted?filtered:filtered.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
}
export function pinButton(team,data){
  const active=data.favorites.includes(team.id)
  return `<button class="pin-club" data-pin="${team.id}" aria-label="Favorite ${team.nickname}" aria-pressed="${active}" title="${active?'Remove from favorites':'Add to favorites'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.4 7.2 1-5.2 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.2-5 7.2-1Z"/></svg></button>`
}
export function togglePin(button,data){
  const id=button.dataset.pin
  if(!club(id))return
  data.favorites=data.favorites.includes(id)?data.favorites.filter(k=>k!==id):[id,...data.favorites]
  if(!storeLibrary(data)){
    data.favorites=readLibrary().favorites
    return false
  }
  button.setAttribute('aria-pressed',data.favorites.includes(id))
  button.title=data.favorites.includes(id)?'Remove from favorites':'Add to favorites'
  return true
}
export function searchClubs(text,library){
  const q=text.toLowerCase().trim(),words=q.split(/\s+/)
  const score=t=>q===t.id.toLowerCase()?0:q===t.state.toLowerCase()?1:
    library.favorites.includes(t.id)?2+library.favorites.indexOf(t.id):
    library.recent.includes(t.id)?52+library.recent.indexOf(t.id):60
  return teams.filter(t=>{
    const hay=[t.id,t.state,t.nickname,t.city,t.stadium,t.mascot].join(' ').toLowerCase()
    return words.every(w=>hay.includes(w))
  }).sort((a,b)=>score(a)-score(b))
}

// Keep keyboard navigation within the result list without binding global hotkeys.
export function resultKeys(input,root,selector){
  root.addEventListener('keydown',e=>{
    const buttons=[...root.querySelectorAll(selector)]
    const i=buttons.indexOf(e.target)
    if(!buttons.length||(e.target!==input&&i<0))return
    if(e.key==='Enter'&&e.target===input){e.preventDefault();buttons[0].click();return}
    if(!['ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    const next=i+(e.key==='ArrowUp'?-1:1)
    if(i<0&&e.key==='ArrowUp')buttons.at(-1).focus()
    else (buttons[next]||input).focus()
  })
}
export function openFinder(show,close,modes,choose){
  const library=readLibrary()
  show('finder',`<div class="sheethead"><h2>Quick find</h2>${close}</div>
    <label class="search">${icon('search')}<input id="quick-find" type="search" placeholder="Mode, state, team or stadium" aria-label="Find a mode, team or park" autocomplete="off"></label>
    <div class="jump-list"></div><div class="finder-tip">↑ ↓ Browse &nbsp; · &nbsp; Enter Select &nbsp; · &nbsp; Esc Close</div>`)
  const root=document.querySelector('.finder .sheet'),input=root.querySelector('input'),results=root.querySelector('.jump-list')
  const draw=()=>{
    const q=input.value.trim().toLowerCase()
    const matching=modes.filter(([id,name])=>[id.replaceAll('-',' '),name].join(' ').toLowerCase().includes(q))
    const clubs=searchClubs(q,library)
    const section=matching.length?`<h3>Modes</h3><div class="jump-modes">${matching.map(([id,name,glyph])=>`<button data-jump="${id}">${icon(glyph)}${name}</button>`).join('')}</div>`:''
    results.innerHTML=section+(clubs.length?`<h3>Clubs &amp; parks <small>${clubs.length}</small></h3>`:'')+
      clubs.map(t=>`<div class="jump-row" style="--club:${t.primary}">
        <button class="jump-team" data-club="${t.id}" data-jump="guide">${logo(t)}<span><b>${t.state} ${t.nickname}</b><small>${t.city} · ${t.stadium}</small></span></button>
        ${pinButton(t,library)}<button data-club="${t.id}" data-jump="park" aria-label="Tour ${t.stadium}">${icon('pin')}Tour</button>
        <button data-club="${t.id}" data-jump="play" aria-label="Play as ${t.nickname}">${icon('play')}Play</button></div>`).join('')||
      '<p>No matches. Try a state abbreviation or city.</p>'
    results.scrollTop=0
  }
  input.oninput=draw
  results.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.pin){
      if(!togglePin(b,library))root.querySelector('.finder-tip').textContent='Favorites unavailable. Check browser storage.'
    }else choose(b.dataset.jump,club(b.dataset.club))
  }
  resultKeys(input,root,'[data-jump]')
  draw()
  input.focus()
}

export function openPresets(show,close,card,times,levels,apply){
  const recent=lastMatch()?.opts
  const data=readLibrary()
  const equal=p=>Object.keys(card).every(key=>card[key]===p[key])
  function render(){
    const saved=data.presets.some(equal)
    show('presets',`<div class="sheethead"><h2>My matchups</h2>${close}</div>
      <p>Save teams, side, difficulty, innings and first pitch on this device. Lineups and uniforms stay separate.</p>
      <button class="primary" data-add ${saved||data.presets.length>=8?'disabled':''}>${saved?'Matchup saved':data.presets.length>=8?'8 of 8 saved':'Save '+card.away+' at '+card.home}</button>
      ${recent?`<button class="last-match" data-action="last-match">${icon('replay')} Replay last matchup · ${recent.away.id} at ${recent.home.id}</button>`:''}
      <div class="preset-list">${data.presets.map((p,i)=>{
        const a=club(p.away),h=club(p.home)
        return `<div class="jump-row" style="--club:${h.primary}"><button class="jump-team" data-load="${i}">${logo(a)}${logo(h)}<span>
          <b>${a.id} at ${h.id} · Play as ${p.user?h.id:a.id}</b>
          <small>${levels[p.level]} · ${p.innings} INN · ${times[p.time]}${p.historic?' · Historic':''}</small></span>${icon('next')}</button>
          <button data-delete="${i}" aria-label="Remove ${a.id} at ${h.id}">Remove</button></div>`
      }).join('')}</div><p role="status"></p>`)
    const sheet=document.querySelector('.presets .sheet')
    sheet.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      const d=b.dataset
      if('load'in d){
        const {away,home,user,level,innings,time,historic}=data.presets[d.load]
        return apply({away:club(away),home:club(home),user,level,innings,time},historic)
      }
      if('add'in d&&!saved&&data.presets.length<8)data.presets.unshift(card)
      else if('delete'in d)data.presets.splice(+d.delete,1)
      else return
      if(storeLibrary(data))render()
      else sheet.querySelector('[role=status]').textContent='Changes could not be saved. Check browser storage.'
    }
  }
  render()
}

// Save only team IDs, uniform choices and roster indices. Resolving players
// at launch lets roster edits take effect without duplicating private names.
const lastKey='slb:last-exhibition:1'
export function rememberMatch(opts,historic,cards){
  const teamCards=[opts.away,opts.home].map(t=>cards.get(t.id)||null)
  const {awayKit,homeKit}=opts
  try{localStorage.setItem(lastKey,JSON.stringify({...matchupCard(opts,historic),teamCards,awayKit,homeKit}))}catch{}
}
export function lastMatch(){
  try{
    const data=JSON.parse(localStorage.getItem(lastKey))
    if(!valid(data)||data.teamCards?.length!==2)return
    const permutation=(a,n)=>Array.isArray(a)&&a.length===n&&new Set(a).size===n&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n)
    for(const c of data.teamCards)if(c&&(!permutation(c.slots,16)||!permutation(c.order,9)))return
    const {user,level,innings,time,awayKit,homeKit,historic,teamCards}=data
    if(![awayKit,homeKit].every(k=>!k||['standard','home','away','alternate','alternate2','state','throwback'].includes(k)))return
    return {opts:{away:club(data.away),home:club(data.home),user,level,innings,time,awayKit,homeKit},historic,teamCards}
  }catch{}
}
