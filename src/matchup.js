import {design,deck,bearing,fence} from './data/parks.js'
import {teams} from './data/teams.js'
import {repertoire} from './strategy.js'
import {rosterFor} from './rosters.js'
import {arrange,positionAt} from './lineup.js'
import {forecast} from './coverage.js'
import {attendance} from './crowd.js'
import {logo,icon} from './art.js'

export function teamPreview(team,card){
  const roster=arrange(rosterFor(team),card)
  const avg=key=>Math.round(roster.slice(0,9).reduce((sum,p)=>sum+p[key],0)/9)
  const ratings=[avg('contact'),avg('power'),roster[9].arm,avg('speed'),avg('field')]
  return {...team,roster,order:card?.order,ratings}
}

export function hostPark(options,club,time){
  if(options.away.id===club.id){
    options.away=options.home
    options.user=1-options.user
  }
  options.home=teams[club.index]
  options.time=time
  return club.historic?club.id:''
}

// Map the same 24 sections and wall intersections as the park builder.
// Radius is in feet, with home plate at (0,0) and center field above it.
export function parkMap(team){
  const point=(i,offset=0)=>{
    const a=bearing(i),r=fence(team,a)/.3048+offset
    return [Math.round(r*Math.sin(a)),Math.round(-r*Math.cos(a))].join(',')
  }
  const ring=Array.from({length:25},(_,i)=>point(i)).join(' ')
  const section=(i,near,far)=>[point(i,near),point(i+1,near),point(i+1,far),point(i,far)].join(' ')
  const seats=Array.from({length:24},(_,i)=>{
    if(i===11||i===12)return '' // Batter’s eye
    const {upper,rows}=deck(team,i)
    return '<polygon fill="#79c5d6" points="'+section(i,9,39)+'"><title>Bay '+(i+1)+' · '+rows+' rows</title></polygon>'+
      (upper?'<polygon fill="#ffc964" points="'+section(i,42,65)+'"><title>Upper deck</title></polygon>':'')
  }).join('')
  return `<svg class="park-map" role="img" aria-label="${team.stadium} outfield seating and dimensions in feet" viewBox="-355 -550 710 590">
    <g stroke="#0b1a30" stroke-width="4">${seats}</g>
    <polygon points="0,0 ${ring}" fill="#17604f" stroke="#a6d3ba" stroke-width="4"/>
    <path d="M0 0l-64-64 64-64 64 64Z" fill="#298667" stroke="#ecad72" stroke-width="17"/>
    <path d="M0 0l-64-64 64-64 64 64Z" fill="none" stroke="#fff" stroke-width="3"/>
    <circle cy="-60" r="9" fill="#ebbd95"/>
    ${design(team.id,team.historic).stakes.map((d,i)=>i%2?'':`<text text-anchor="middle" fill="white" font-size="30" font-weight="700" x="${(d-62)*Math.sin(bearing(i*3))}" y="${-(d-62)*Math.cos(bearing(i*3))}">${d}</text>`).join('')}
  </svg>`
}
export function attendanceLabel(opts,rivalry){
  return Math.round(100*attendance({opts,rivalry}))+'% projected occupancy'
}

export function previewOdds(clubs){
  const {odds}=forecast(clubs)
  return `<div class="preview-odds" style="--away:${clubs[0].primary};--home:${clubs[1].primary};--split:${odds[0]}%">
    <small>Win projection</small><div><b>${clubs[0].id} ${odds[0]}%</b><b>${odds[1]}% ${clubs[1].id}</b></div><i></i></div>`
}
export function comparisonSheet(clubs,venue,conditions,close){
  return `<div class="sheethead"><h2>Matchup report</h2>${close}</div>
    ${previewOdds(clubs)}
    <div class="scout-pair">${clubs.map((team,i)=>{
      const pitcher=team.roster[9]
      const slugger=team.roster.slice(0,9).reduce((a,b)=>a.power>=b.power?a:b)
      return `<section style="--club:${team.primary}">
        <h3>${logo(team)}${team.nickname}</h3>
        <div class="ace"><div><small>${pitcher.throws}HP · #${pitcher.number} · ${pitcher.arm} ARM</small><b>${pitcher.name}</b></div></div>
        <div class="offerings">${repertoire(pitcher).map(p=>`<span>${p.name} <b>${p.speed} mph</b></span>`).join('')}</div>
        <p>Power leader · ${slugger.name} <b>${slugger.power}</b></p>
        <div class="order-row"><strong>Batting order</strong><b>CON</b><b>PWR</b></div>
        ${team.roster.slice(0,9).map((p,j)=>`<div class="order-row"><span>${j+1} &nbsp; ${positionAt(team,j)} &nbsp; ${p.name}</span><b>${p.contact}</b><b>${p.power}</b></div>`).join('')}
        <button data-action="lineup-${i}">Edit lineup ${icon('next')}</button></section>`
    }).join('')}</div>
    <div class="park-summary">${parkMap(venue)}<div><h3>${venue.stadium}</h3><p>${conditions}</p>
    <p>Outfield seating · <b>Lower</b> / <em>Upper</em><br>Fence markers in feet</p>
    <button data-action="tour-1">Preview ballpark ${icon('next')}</button></div></div>`
}

export function choiceList(clubs,query,key){
  const words=query.trim().toLowerCase().split(/\s+/)
  const matches=clubs.filter(t=>{
    const search=[t.id,t.state,t.mascot,t.city,t.stadium,t.nickname,t.roster[9].name].join(' ').toLowerCase()
    return words.every(w=>search.includes(w))
  })
  if(key>=0)matches.sort((a,b)=>b.ratings[key]-a.ratings[key]||a.index-b.index)
  return matches
}

export function menuPad(root,key){
  const items=[...root.querySelectorAll('button:enabled,select:enabled')].filter(el=>el.getClientRects().length)
  const active=document.activeElement
  const index=items.indexOf(active)
  if(!items.length)return
  if(key===' '||key==='p'){
    if(index<0)return (root.querySelector('.start')||items[0]).focus()
    if(active.tagName==='BUTTON')active.click()
    return
  }
  const direction=['a','3','w','2'].includes(key)?-1:['d','1','s','4'].includes(key)?1:0
  if(!direction)return
  if(index>=0&&active.tagName==='SELECT'&&['a','3','d','1'].includes(key)){
    active.selectedIndex=(active.selectedIndex+direction+active.options.length)%active.options.length
    active.dispatchEvent(new Event('change',{bubbles:true}))
    return
  }
  items[index<0?0:(index+direction+items.length)%items.length].focus()
}
