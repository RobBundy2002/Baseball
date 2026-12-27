import {portrait} from './match-report.js'
import {defaultCard,swap} from './lineup.js'
import {positionCodes} from './data/teams.js'
import {rosterFor} from './rosters.js'
import {repertoire} from './strategy.js'

export function editLineup(team,side,current,{showOverlay,closeButton,logo,teamStyle,save}){
  const players=rosterFor(team),base=defaultCard()
  let card=current?structuredClone(current):defaultCard()
  showOverlay('lineup-editor',`<div class="sheethead" style="${teamStyle(team)}">
    ${logo(team)}<div><small>${side} · ${team.state} ${team.nickname}</small><h2>Set lineup</h2></div>${closeButton()}</div>
    <div class="card-fields"></div>
    <div class="card-actions"><button data-reset>Reset lineup</button>
    <small>This matchup only</small><button class="primary" data-save>Use lineup</button></div>`)
  const dialog=document.querySelector('dialog.lineup-editor')
  const field=dialog.querySelector('.card-fields')
  function playerMenu(slot,order){
    const pitch=slot===9
    const label=pitch?'Starting pitcher':'Batter '+(order+1)+' at '+positionCodes[slot]
    const choices=card.slots.map((index,i)=>{
      if(pitch!==(i===9||i>=13))return ''
      const p=players[index]
      const suffix=i===slot?'':i<9?' · Swap '+positionCodes[i]:i<13?' · Bench':' · Bullpen'
      return `<option value="${i}" ${i===slot?'selected':''}>#${p.number}  ${p.name}${suffix}</option>`
    }).join('')
    return `<select data-slot="${slot}" aria-label="${label}">${choices}</select>`
  }
  const positions=[[50,88],[75,58],[64,40],[25,58],[36,40],[17,21],[50,11],[83,21],null,[50,63]]
  function alignment(){
    return `<div class="align-preview" aria-label="Defensive alignment">
      <svg viewBox="0 0 400 220" aria-hidden="true"><path d="M200 212 10 56Q200 -47 390 56Z" fill="#195345"/>
        <path d="M200 212 110 140 200 68 290 140Z" fill="#29705a" stroke="#b88959" stroke-width="15"/>
        <path d="M10 56 200 212 390 56M110 140 200 68 290 140" stroke="#fff9" stroke-width="1.5" fill="none"/></svg>
      ${positions.map((pt,i)=>pt?`<button type="button" data-field="${i}" style="left:${pt[0]}%;top:${pt[1]}%"><b>${positionCodes[i]}</b> ${players[card.slots[i]].lastName}</button>`:'').join('')}</div>`
  }
  function render(focus){
    const expanded=field.querySelector('details')?.open
    const pitcher=players[card.slots[9]]
    const pitches=repertoire(pitcher)
    field.innerHTML=`<div class="card-pitch">
      <div><small>Starting pitcher</small>${playerMenu(9)}</div>
      <div><b>${pitcher.throws}HP · ${pitcher.arm} ARM · ${pitches[0].speed} MPH</b>
      <span>${pitches.map(p=>p.name).join(' / ')}</span></div></div>
    <details class="align-drawer" ${expanded?'open':''}><summary>View defense · ${team.nickname}</summary>${alignment()}</details>
    <div class="card-grid card-labels"><b>Batting order</b><span>Bat</span><span>Con</span><span>Pow</span><span>Spd</span><span>Fld</span><b>Order</b></div>
    ${card.order.map((slot,i)=>{
      const p=players[card.slots[slot]]
      const move=(delta,label)=>`<button data-move="${delta}" data-index="${i}" aria-label="Move ${p.name} ${label}" ${i+delta<0||i+delta>8?'disabled':''}>${delta<0?'↑':'↓'}</button>`
      return `<div class="card-grid card-row" data-order="${i}">
        <i draggable="true" title="Drag to move ${p.name}">${i+1}</i><b>${positionCodes[slot]}</b>${playerMenu(slot,i)}
        <span>${p.bats}</span>${['contact','power','speed','field'].map(key=>`<span class="${p[key]>=85?'elite':''}">${p[key]}</span>`).join('')}
        <div>${move(-1,'up')}${move(1,'down')}</div></div>`
    }).join('')}
    <p>Drag a portrait or use the arrows to reorder hitters. Choose a name to swap positions or bring in a bench player.</p>`
    portrait(field.querySelector('.card-pitch'),team,pitcher,side==='home')
    field.querySelectorAll('.card-row i').forEach((handle,i)=>{
      portrait(handle,team,players[card.slots[card.order[i]]],side==='home')
    })
    if(focus)field.querySelector(focus)?.focus({preventScroll:true})
  }
  let dragIndex=null
  function clearDrag(){
    dragIndex=null
    field.querySelector('.drop-target')?.classList.remove('drop-target')
  }
  field.ondragstart=e=>{
    const handle=e.target.closest('[draggable]')
    if(!handle)return
    dragIndex=Number(handle.closest('.card-row').dataset.order)
    e.dataTransfer.setData('text/plain',String(dragIndex+1))
    e.dataTransfer.effectAllowed='move'
  }
  field.ondragend=clearDrag
  field.ondragover=e=>{
    const row=e.target.closest('.card-row')
    if(!row||dragIndex==null)return
    e.preventDefault()
    field.querySelector('.drop-target')?.classList.remove('drop-target')
    row.classList.add('drop-target')
  }
  field.ondrop=e=>{
    const row=e.target.closest('.card-row')
    if(!row||dragIndex==null)return
    e.preventDefault()
    const next=Number(row.dataset.order)
    const [slot]=card.order.splice(dragIndex,1)
    card.order.splice(next,0,slot)
    clearDrag()
    render('[data-slot="'+slot+'"]')
  }
  field.onchange=e=>{
    const select=e.target
    const slot=Number(select.dataset.slot)
    swap(card.slots,slot,Number(select.value))
    render('[data-slot="'+slot+'"]')
  }
  field.onclick=e=>{
    const position=e.target.closest('[data-field]')
    if(position)return field.querySelector('[data-slot="'+position.dataset.field+'"]').focus()
    const button=e.target.closest('[data-move]')
    if(!button)return
    const index=Number(button.dataset.index),delta=Number(button.dataset.move),next=index+delta
    swap(card.order,index,next)
    render(`[data-index="${next}"][data-move="${next===8||next===0?-delta:delta}"]`)
  }
  dialog.querySelector('[data-reset]').onclick=()=>{card=defaultCard();render()}
  dialog.querySelector('[data-save]').onclick=()=>save(JSON.stringify(card)===JSON.stringify(base)?null:card)
  render()
}
