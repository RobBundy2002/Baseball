import {brand,icon,logo} from './art.js'
import {rosterFor} from './rosters.js'

const styles=['standard','alternate','throwback']
const validKit=value=>styles.includes(value)?value:'standard'
const hex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)
const navy='#0c192c'
function blend(a,b,t){
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
}

export function kitColors(team,home){
  const trim=team.primary
  if(team.kit==='alternate'){
    const cloth=blend(trim,navy,.54)
    return {cloth,pants:home?'#f8f7f4':'#d1d6df',cap:cloth,trim:blend(trim,'#ffffe9',.28)}
  }
  if(team.kit==='throwback'){
    const cap=blend(trim,'#391e1b',.51)
    return {cloth:home?'#f6e3bd':'#adcde0',pants:home?'#f4e1ba':'#abcadc',cap,trim:blend(trim,'#76342a',.32)}
  }
  return {cloth:home?'#f8f6ef':'#192e49',pants:home?'#f2f0e8':'#b9c2ce',cap:home?navy:trim,trim}
}

export function gearColors(kit,team,home){
  const {trim}=kitColors(team,home)
  const leather={Saddle:'#8a4325',Blonde:'#dbac71',Black:'#251e1d','Team color':trim}[kit.gloveColor]
  return {
    gloveLeather:hex(kit.gloveLeather)?kit.gloveLeather:leather||'#8a4325',
    gloveLaces:hex(kit.gloveLaces)?kit.gloveLaces:'#edb468',
    battingGloves:hex(kit.battingGloves)?kit.battingGloves:'#faf7ec',
    armSleeve:hex(kit.armSleeve)?kit.armSleeve:kit.sleeves==='Short'?null:kit.sleeves==='Team color'?trim:navy
  }
}

export function savedKits(){
  let prefs
  try{prefs=JSON.parse(localStorage.getItem('slb:options'))}catch{}
  return {awayKit:validKit(prefs?.awayKit),homeKit:validKit(prefs?.homeKit)}
}

const sides=['away','home']
function fallback(person,colors){
  return `<svg viewBox="0 0 200 208" aria-hidden="true">
    <path d="M72 16Q100 34 128 16L167 30 197 76 161 99 150 78 150 191 50 191 50 78 39 99 3 76 33 30Z" fill="${colors.cloth}" stroke="#ffffff80" stroke-width="2"/>
    <path d="M72 16Q100 68 128 16M10 66L45 89M155 89L190 66M50 178H150" stroke="${colors.trim}" stroke-width="8" fill="none"/>
    <text x="100" y="143" font-size="92" font-family="Barlow Condensed" fill="${colors.trim}" stroke="${navy}" stroke-width="1.5" font-weight="900" text-anchor="middle">${person.number}</text></svg>`
}

export function openKits(ui,opts,setup){
  const root=document.createElement('div')
  root.className='kit-room'
  let preview,angle=0,closed=false
  const players=sides.map(side=>rosterFor(opts[side])[0])
  const defaults=savedKits()
  for(const side of sides)opts[side+'Kit']=validKit(opts[side+'Kit']??defaults[side+'Kit'])
  root.innerHTML=`<div class="kit-wrap">
    <div class="kit-top">${brand}<button data-kit-exit>${icon('prev')} Team select</button></div>
    <div class="kit-heading"><h2>Uniforms</h2><button data-kit-rotate disabled>Rotate players ↻</button></div>
    <div class="kit-clubs">${sides.map((side,i)=>{
      const club=opts[side]
      return `<section class="kit-club" style="--team:${club.primary}" aria-label="${side} uniforms">
        <div class="kit-team">${logo(club)}<div><small>${side} · ${club.state}</small><h3>${club.nickname}</h3></div></div>
        <div class="kit-model" aria-hidden="true"></div>
        <div class="kit-options" role="group" aria-label="${side} style">
          ${styles.map(kit=>{
            const colors=kitColors({...club,kit},i===1)
            return `<button data-kit-side="${side}" data-kit-style="${kit}">
              <span class="kit-sample" style="--shirt:${colors.cloth};--pants:${colors.pants};--stripe:${colors.trim}"></span>
              ${kit==='standard'?(i?'Home':'Road'):kit==='alternate'?'Alternate':'Throwback'}</button>`
          }).join('')}
        </div>
      </section>`
    }).join('')}</div>
    <div class="kit-footer"><span role="status">Select a uniform for each club.</span><button class="primary" data-kit-exit>Done ${icon('next')}</button></div>
  </div>`
  ui.replaceChildren(root)
  const rotate=root.querySelector('[data-kit-rotate]')
  const status=root.querySelector('[role=status]')
  function refresh(){
    root.querySelectorAll('[data-kit-side]').forEach(b=>b.setAttribute('aria-pressed',String(opts[b.dataset.kitSide+'Kit']===b.dataset.kitStyle)))
    sides.forEach((side,i)=>{
      const team={...opts[side],kit:opts[side+'Kit']}
      const container=root.querySelectorAll('.kit-model')[i]
      if(preview){
        try{return preview.draw(container,team,players[i],i,angle)}
        catch{preview.close();preview=null;rotate.disabled=true}
      }
      container.innerHTML=fallback(players[i],kitColors(team,i===1))
    })
  }
  function close(){
    if(closed)return
    closed=true
    preview?.close()
    setup()
  }
  root.onclick=e=>{
    e.stopPropagation()
    const b=e.target.closest('button')
    if(!b)return
    if(b.hasAttribute('data-kit-exit'))return close()
    if(b===rotate){angle=(angle+1)%4;return refresh()}
    const {kitSide:side,kitStyle:kit}=b.dataset
    if(!sides.includes(side)||!styles.includes(kit))return
    opts[side+'Kit']=kit
    refresh()
    try{
      const {away,home,user,innings,time,level,awayKit,homeKit}=opts
      const prefs=JSON.parse(localStorage.getItem('slb:options')||'{}')
      localStorage.setItem('slb:options',JSON.stringify({...prefs,away:away.index,home:home.index,user,innings,time,level,awayKit,homeKit}))
      status.textContent='Uniforms saved on this browser.'
    }catch{status.textContent='Storage unavailable. Uniforms apply this session.'}
  }
  root.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Escape')close()
  }
  refresh()
  root.querySelector('[data-kit-exit]').focus()
  import('./kit-preview.js').then(({kitPreview})=>{
    if(closed||!root.isConnected)return
    preview=kitPreview()
    rotate.disabled=false
    refresh()
  }).catch(()=>{rotate.hidden=true})
}
