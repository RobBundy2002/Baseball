import {turfCuts,turfCut} from './turf.js'
import {designFields,cleanDesign,resetDesign,saveDesign} from './club-design.js'
import {brand,icon,logo} from './art.js'
import {rosterFor} from './rosters.js'

export const kitLabels={home:'Home',away:'Away',alternate:'Alternate I',alternate2:'Alternate II',state:'State',throwback:'Throwback'}
export const kitStyles=Object.keys(kitLabels)
const validKit=value=>kitStyles.includes(value)?value:'standard'
export const kitStyle=(kit,home)=>kitStyles.includes(kit)?kit:home?'home':'away'
const hex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)
const navy='#0c192c'
function blend(a,b,t){
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
}

export function kitColors(team,home){
  const style=kitStyle(team.kit,home)
  const colors=preset(team,style)
  return {...colors,...team.uniforms?.[style]}
}
function preset(team,style){
  const trim=team.primary, accent=team.secondary||'#e5c379'
  if(style==='alternate2')
    return {cloth:blend(accent,'#fff2d7',.75),pants:'#fffbf1',cap:navy,trim:blend(trim,navy,.34)}
  if(style==='state')
    return {cloth:blend(trim,navy,.22),pants:'#e3e8ec',cap:blend(trim,navy,.66),trim:'#fff8e9'}
  if(style==='alternate'){
    const cloth=blend(trim,navy,.54)
    return {cloth,pants:'#f8f7f4',cap:cloth,trim:blend(trim,'#ffffe9',.28)}
  }
  if(style==='throwback'){
    const cap=blend(trim,'#391e1b',.51)
    return {cloth:'#f6e3bd',pants:'#f4e1ba',cap,trim:blend(trim,'#76342a',.32)}
  }
  const home=style==='home'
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
  const players=sides.map(side=>opts.franchise?opts[side].roster[0]:rosterFor(opts[side])[0])
  const defaults=savedKits()
  for(const side of sides)opts[side+'Kit']=kitStyle(opts[side+'Kit']??defaults[side+'Kit'],side==='home')
  root.innerHTML=`<div class="kit-wrap">
    <div class="kit-top">${brand}<button data-kit-exit>${icon('prev')} Team select</button></div>
    <div class="kit-heading"><h2>Uniforms</h2><button data-kit-rotate disabled>Rotate players ↻</button></div>
    <div class="kit-clubs">${sides.map((side,i)=>{
      const club=opts[side]
      return `<section class="kit-club" style="--team:${club.primary}" aria-label="${side} uniforms">
        <div class="kit-team">${logo(club)}<div><small>${side} · ${club.state}</small><h3>${club.nickname}</h3></div><button data-design="${side}">Design</button></div>
        <div class="kit-model" aria-hidden="true"></div>
        <div class="kit-options" role="group" aria-label="${side} style">
          ${kitStyles.map(kit=>{
            const colors=kitColors({...club,kit},i===1)
            return `<button data-kit-side="${side}" data-kit-style="${kit}">
              <span class="kit-sample" style="--shirt:${colors.cloth};--pants:${colors.pants};--stripe:${colors.trim}"></span>
              ${kitLabels[kit]}</button>`
          }).join('')}
        </div>
        <section class="kit-design" hidden aria-label="Club design"></section>
      </section>`
    }).join('')}</div>
    <div class="kit-footer"><span role="status">Drag either player to rotate. Choose a uniform for each club.</span><button class="primary" data-kit-exit>Done ${icon('next')}</button></div>
  </div>`
  ui.replaceChildren(root)
  const rotate=root.querySelector('[data-kit-rotate]')
  const status=root.querySelector('[role=status]')
  let editing,draft
  function refresh(){
    root.querySelectorAll('[data-kit-side]').forEach(b=>b.setAttribute('aria-pressed',String(opts[b.dataset.kitSide+'Kit']===b.dataset.kitStyle)))
    sides.forEach((side,i)=>{
      const team={...opts[side],...editing===side?draft:{},kit:opts[side+'Kit']}
      const club=root.querySelectorAll('.kit-club')[i]
      club.style.setProperty('--team',team.primary)
      club.querySelector('.kit-team .mascot')?.remove()
      club.querySelector('.kit-team').insertAdjacentHTML('afterbegin',logo(team))
      for(const b of club.querySelectorAll('[data-kit-style]')){
        const colors=kitColors({...team,kit:b.dataset.kitStyle},i===1)
        b.querySelector('span').style.cssText='--shirt:'+colors.cloth+';--pants:'+colors.pants+';--stripe:'+colors.trim
      }
      const container=root.querySelectorAll('.kit-model')[i]
      if(preview){
        try{return preview.draw(container,team,players[i],i,angle)}
        catch{preview.close();preview=null;rotate.disabled=true}
      }
      container.innerHTML=fallback(players[i],kitColors(team,i===1))
    })
  }
  function designer(){
    root.querySelectorAll('[data-kit-exit]').forEach(b=>b.disabled=!!editing)
    root.querySelectorAll('[data-design]').forEach(b=>b.disabled=!!editing)
    root.querySelectorAll('.kit-design').forEach((panel,i)=>{
      panel.hidden=sides[i]!==editing
      if(panel.hidden){panel.replaceChildren();return}
      const style=opts[editing+'Kit'],club=opts[editing]
      const color=(k,label,val)=>'<label>'+label+'<input data-dye="'+k+'" type="color" value="'+val+'"></label>'
      const colors=kitColors({...club,...draft,kit:style},!!i)
      panel.innerHTML=`<b>Club colors</b>
        <div>${color('primary','Primary',draft.primary)}${color('secondary','Accent',draft.secondary)}</div>
        <b>${kitLabels[style]} uniform</b>
        <div>${Object.entries(designFields).map(([k,label])=>color(k,label,colors[k])).join('')}</div>
        <label>Outfield cut<select data-cut><option value="">Original · ${turfCut({id:club.id})}</option>${turfCuts.map(c=>'<option'+(c===draft.turfCut?' selected':'')+'>'+c+'</option>').join('')}</select></label>
        <div><button data-finish="reset">Reset club</button><button data-finish="cancel">Cancel</button><button data-finish="save">Save design</button></div>`
      panel.onchange=e=>{
        const key=e.target.dataset.dye
        if(key==='primary'||key==='secondary')draft[key]=e.target.value
        else if(key)(draft.uniforms[style]??={})[key]=e.target.value
        else draft.turfCut=e.target.value
        designer();refresh()
        panel.querySelector(key?'[data-dye="'+key+'"]':'[data-cut]').focus({preventScroll:true})
      }
      panel.scrollIntoView({block:'nearest'})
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
    if(b.dataset.design){
      editing=b.dataset.design
      draft=cleanDesign(opts[editing])
      status.textContent='Previewing on this device. Save design to keep changes.'
      designer();return refresh()
    }
    if(b.dataset.finish){
      if(b.dataset.finish==='reset'){
        draft=resetDesign(opts[editing]);designer();return refresh()
      }
      if(b.dataset.finish==='save'){
        try{saveDesign(opts[editing],draft);status.textContent='Club design saved on this browser.'}
        catch{status.textContent='Could not save club colors. Check browser storage.';return}
      }else status.textContent='Changes discarded.'
      editing=null;designer();return refresh()
    }
    if(b===rotate){angle=(angle+1)%4;return refresh()}
    const {kitSide:side,kitStyle:kit}=b.dataset
    if(!sides.includes(side)||!kitStyles.includes(kit))return
    opts[side+'Kit']=kit
    if(editing===side)designer()
    refresh()
    try{
      const {awayKit,homeKit}=opts
      const prefs=JSON.parse(localStorage.getItem('slb:options')||'{}')
      localStorage.setItem('slb:options',JSON.stringify({...prefs,awayKit,homeKit}))
      status.textContent='Uniforms saved on this browser.'
    }catch{status.textContent='Storage unavailable. Uniforms apply this session.'}
  }
  root.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Escape'){
      if(editing)root.querySelector('[data-finish="cancel"]').click()
      else close()
    }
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
