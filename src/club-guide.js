import './club-guide.css'
import {brand,icon,logo,crest,wordmark} from './art.js'
import {capMark,stateMark,flagPatch} from './club-type.js'
import {teams} from './data/teams.js'
import {divisions,region,heritage,rival,rivalry} from './data/heritage.js'
import {read,currentSlot} from './franchise-saves.js'
import {standings,teamFor,playerName} from './franchise-engine.js'
import {rosterFor} from './rosters.js'
import {rates,unpack} from './franchise-stats.js'

const tabs={club:'Club guide',league:'Divisions',records:'Records',museum:'Museum'}
const byId=id=>teams.find(t=>t.id===id)
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fact=(title,info)=>`<div><small>${title}</small><strong>${info}</strong></div>`
const badge=(club,label=club.state,suffix='')=>`<button data-team="${club.id}">${logo(club)} ${label}<b>${suffix}</b></button>`
const trophy=`<svg class="cg-cup" aria-hidden="true" viewBox="0 0 140 152">
  <path d="M45 77Q9 67 8 23H36M95 77Q131 67 132 23H104" fill="none" stroke="#dd9d42" stroke-width="9"/>
  <path fill="#f4b343" d="M28 11H112Q111 77 78 86V106L99 121H41L62 106V86Q29 77 28 11Z"/>
  <path fill="#fff3bf" d="M35 17H46Q46 70 64 79Q40 72 35 17ZM26 7H114V15H26Z"/>
  <path fill="#b4701a" d="M94 19H108Q104 72 76 79Q96 60 94 19ZM59 87H81V96H59Z"/>
  <path fill="#fff3bf" d="M70 24L75 38H90L78 48L82 63L70 54L58 63L62 48L50 38H65Z"/>
  <path fill="#bd752e" d="M33 116H107V126H115V144H25V126H33Z"/><path fill="#ffda85" d="M36 125H104V138H36Z"/>
</svg>`
function conference(name){
  const atlantic=name==='Atlantic'
  return `<svg viewBox="0 0 100 80" aria-hidden="true"><path fill="${atlantic?'#3ed5ef':'#ffb152'}" d="M1 4H99L90 50L50 78L10 50Z"/>
    <path fill="#091c30" d="M9 10H91L84 46L50 70L16 46Z"/>
    <path fill="#fff" d="${atlantic?'M15 31Q29 15 49 27Q65 35 83 22Q69 42 49 35Q35 26 15 31M20 45Q35 32 51 42Q65 49 80 37Q64 58 49 49Q37 41 20 45':'M15 48L35 23L41 29L52 14L70 35L76 31L84 46L68 41L50 29L40 43L35 37Z'}"/></svg>`
}
function division(d,table){
  const rank=id=>table?.findIndex(r=>r.club===byId(id).index)
  return `<article><h3>${d.name}</h3>${[...d.clubs].sort((a,b)=>table?rank(a)-rank(b):0).map(id=>{
    const row=table?.[rank(id)]
    return badge(byId(id),byId(id).state,row?row.w+'–'+row.l:'')
  }).join('')}</article>`
}
function league(table){
  return `<p>Each club plays 49 games, one against every opponent. The eight best league records earn playoff berths. Run differential breaks ties first.</p>
    ${['Atlantic','Frontier'].map(name=>`<h2>${conference(name)} ${name} Conference</h2>
    <div class="cg-divisions">${divisions.filter(d=>d.conference===name).map(d=>division(d,table)).join('')}</div>`).join('')}`
}
function series(id){
  const {clubs,trophy}=rivalry(id)
  let scores
  try{scores=JSON.parse(localStorage.getItem('slb:rivals:'+clubs.slice().sort().join('-')))}catch{}
  const wins=club=>Number.isSafeInteger(scores?.[club])?scores[club]:0
  const other=rival(id)
  const holder=wins(id)===wins(other)?'Undecided':byId(wins(id)>wins(other)?id:other).state
  return `<article><small>Rivalry trophy</small><h3>${trophy}</h3>${badge(byId(other),'vs. '+byId(other).state,icon('next'))}
    <p>Exhibition wins · ${id} ${wins(id)} – ${wins(other)} ${other}</p>${fact('Series leader',holder)}</article>`
}
function guide(t,s){
  const h=heritage[t.id], d=region(t.id)
  const roster=s?teamFor(s,t.index,true).roster:rosterFor(t)
  const captain=roster[0]
  const retired=t.index===s?.club?s.retired||[]:[]
  return `<div class="cg-hero" style="--team:${t.primary}">
    ${logo(t)}<div><small>${t.state} · Est. ${h.year} · ${d.conference} / ${d.name}</small>
    <h1>${t.nickname}</h1><p>${t.city} · ${t.stadium}</p></div>
    <div class="cg-pennant">${capMark(t)}${t.id}</div></div>
    <div class="cg-grid">
    <article><small>Club origins</small><h3>“${h.slogan}”</h3><p>${h.story}</p>
      <div class="cg-facts">${fact('Owner',h.owner)}${fact('Manager',t.manager)}${fact('Captain',escape(captain.name))}${fact('Mascot',t.mascot)}</div>
    </article>
    <article><small>From the stands</small><h3>${t.city} supporters</h3><p>${h.tradition}</p>
      <div class="cg-facts">${fact('Call and response',t.city+'! '+h.slogan+'!')}${fact('Victory song','“'+h.song+'”')}</div></article>
    <article class="cg-locker">${wordmark(t)}<div class="cg-marks">
      ${[[crest,'Shield'],[capMark,'Cap'],[stateMark,'State'],[flagPatch,'Sleeve']].map(([draw,label])=>`<div>${draw(t)}<small>${label}</small></div>`).join('')}</div>
      <div class="cg-swatch">${[t.primary,t.secondary,'#071524','#fff8e9'].map(c=>`<i style="background:${c}" title="${c}"></i>`).join('')}</div></article>
    <article><small>Retired numbers</small><h3>#${h.number} · ${h.legend}</h3>
      <p>Founding captain${retired.length?' · Franchise numbers '+retired.map(n=>'#'+n).join(', '):''}</p></article>
    ${series(t.id)}
    <article><small>Championship banners</small>${banners(s?.history.filter(([,c])=>c===t.index),'No titles in this franchise yet.')}</article></div>`
}
function banners(history,empty){
  if(!history?.length)return '<p>'+empty+'</p>'
  return `<div class="cg-banners">${history.slice().reverse().map(([year,i])=>`<button data-team="${teams[i].id}" class="cg-pennant" style="--team:${teams[i].primary}" aria-label="Season ${year} champion ${teams[i].state}">${capMark(teams[i])}S${year}</button>`).join('')}</div>`
}
const stats={hr:'Home runs',h:'Hits',rbi:'Runs batted in',sb:'Steals',w:'Pitching wins',so:'Strikeouts',po:'Putouts',assists:'Assists'}
function records(t,s,table){
  const row=table?.find(r=>r.club===t.index)
  const leaders=s?s.ratings.flatMap((_,id)=>s.clubs[id]===t.index&&s.box[id]?[[id,rates(unpack(s.box[id]))]]:[]):[]
  return `<h2>${logo(t)} ${t.state} ${row?row.w+'–'+row.l:''}</h2>
    <div class="cg-grid">${division(region(t.id),table)}${series(t.id)}
    <article><small>Current roster · Season leaders</small>${leaders.length?Object.entries(stats).map(([k,name])=>{
      const [id,line]=leaders.reduce((best,p)=>p[1][k]>best[1][k]?p:best)
      return fact(name,line[k]?escape(playerName(id))+' · '+line[k]:'—')
    }).join(''):'<p>Play a franchise game to see player totals.</p>'}</article>
    <article><small>League season records</small>${s?.history.length?Object.entries(stats).map(([k,name])=>{
      const r=s.records[k]
      return fact(name,r?escape(playerName(r[0]))+' · '+r[2]+' (S'+r[1]+')':'—')
    }).join(''):'<p>Records are certified after the league championship.</p>'}</article></div>`
}
function museum(s){
  return `<div class="cg-hero" style="--team:#d38629">${trophy}<div><small>League museum · Championship gallery</small>
    <h1>States Cup</h1><p>Eight clubs. Three rounds. One champion.</p></div></div>
    <article><h3>Roll of champions</h3>${banners(s?.history,'Finish a franchise season to hang the first banner.')}</article>
    <div class="cg-grid">${['Most valuable player','Pitcher of the year','Top defender'].map((title,j)=>`<article><small>${title}</small>
    ${s?.awards.length?s.awards.map((ids,i)=>fact('Season '+s.history[s.history.length-s.awards.length+i]?.[0],escape(playerName(ids[j])))).reverse().join(''):'<p>Awarded after the championship.</p>'}</article>`).join('')}</div>
    <h2>Founders’ gallery</h2><p>Explore the original captains and their retired numbers.</p>
    <div class="cg-founders">${teams.slice().sort((a,b)=>heritage[a.id].year-heritage[b.id].year).map(t=>{
      const h=heritage[t.id]
      return badge(t,h.year+' · '+h.legend,'#'+h.number)
    }).join('')}</div>`
}

export function openClubGuide(ui,team,onExit,tab='club'){
  const root=document.createElement('div')
  root.className='cg'
  const s=read(), table=s?standings(s):null
  let t=byId(team?.id)??teams[s?.club??0]
  if(!Object.hasOwn(tabs,tab))tab='club'
  function draw(){
    root.innerHTML=`<div class="cg-wrap"><div class="cg-top">${brand}
      <button data-exit>${icon('prev')} Back</button></div>
      <div class="cg-nav">${Object.entries(tabs).map(([key,title])=>`<button data-tab="${key}" aria-pressed="${tab===key}">${title}</button>`).join('')}
      <select aria-label="Browse club">${teams.map(c=>`<option value="${c.id}" ${c.id===t.id?'selected':''}>${c.state}</option>`).join('')}</select></div>
      <small>${s?'Franchise '+(currentSlot()+1)+' · '+teams[s.club].state+' · Season '+s.year:'League archive · No active franchise'}</small>
      ${tab==='club'?guide(t,s):tab==='league'?league(table):tab==='records'?records(t,s,table):museum(s)}</div>`
    root.scrollTop=0
  }
  function choose(id){
    t=byId(id)
    if(tab!=='records')tab='club'
    draw()
    root.querySelector('select').focus({preventScroll:true})
  }
  root.onchange=e=>choose(e.target.value)
  root.onclick=e=>{
    e.stopPropagation()
    const b=e.target.closest('button')
    if(!b)return
    if(b.hasAttribute('data-exit'))return onExit()
    if(b.dataset.team)return choose(b.dataset.team)
    if(b.dataset.tab){
      tab=b.dataset.tab
      draw()
      root.querySelector('[aria-pressed=true]').focus({preventScroll:true})
    }
  }
  root.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Escape')onExit()
  }
  ui.replaceChildren(root)
  draw()
  root.querySelector('[data-exit]').focus()
}
