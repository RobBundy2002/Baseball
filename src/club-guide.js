import {makeRoster,positionCodes} from './data/teams.js'
import {uniformArt} from './uniform-art.js'
import {kitLabels,savedKits} from './kits.js'
import {drawHitter} from './stadium-graphics.js'

import './club-guide.css'
import {brand,icon,logo,crest,wordmark} from './art.js'
import {capMark,stateMark,flagPatch} from './club-type.js'
import {teams} from './data/teams.js'
import {divisions,region,heritage,rival,rivalry} from './data/heritage.js'
import {groups,divisions as divisionNames,conferences} from './universe-data.js'
import {lineup,rank} from './universe-engine.js'
import {read,currentSlot} from './franchise-saves.js'
import {standings,teamFor,playerName} from './franchise-engine.js'
import {rosterFor} from './rosters.js'
import {rates,unpack} from './franchise-stats.js'

const modern=groups.map((group,i)=>({conference:conferences[Math.floor(i/5)],name:divisionNames[i],clubs:group.map(index=>teams[index].id)}))
const sectionFor=(t,s)=>s&&!s.world?region(t.id):modern.find(d=>d.clubs.includes(t.id))
const teamRoster=(s,t)=>s?.world?lineup(s.world,t.index).fielders:s?teamFor(s,t.index,true).roster:rosterFor(t)
function guideSeason(world){
  const seasons=world.winner==null?world.history:[...world.history,world]
  return {world,year:world.year,history:seasons.map(h=>[h.year,h.winner]),seasons}
}
const tabs={club:'Club guide',gallery:'Tickets',poster:'Team poster',league:'Divisions',records:'Records',museum:'Museum'}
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
// Tile cartogram, with Alaska and Hawaii in the southwest inset.
const tiles=[
  '. . . . . . . . . . . ME',
  '. . . . . . . . . VT NH MA',
  'WA ID MT ND MN WI . MI . NY CT RI',
  'OR NV WY SD IA IL IN OH PA NJ DE',
  'CA UT CO NE MO KY WV VA MD',
  '. AZ NM KS AR TN NC SC',
  '. . . OK LA MS AL GA',
  'AK HI . TX . . . . FL'
].map(line=>line.split(' ').map(cell=>cell==='.'?'':cell))
const divisionTones=['#f6ca69','#69e1ff','#c6f584','#ff9886','#c6adff','#ff958b','#85dcb5','#ffc368','#91b7ff','#e8a6db']
function mapOf(d){
  return `<svg viewBox="0 0 312 174" role="img" aria-label="${d.name} division · ${d.clubs.join(', ')}">
    ${tiles.map((row,y)=>row.map((id,x)=>{
      if(!id)return ''
      const active=d.clubs.includes(id)
      return `<g transform="translate(${x*26} ${y*22})"><rect width="24" height="20" rx="3" fill="${active?'var(--region)':'#243c54'}"/>${active?`<text x="12" y="15" text-anchor="middle" fill="#061526" font-size="13" font-weight="800">${id}</text>`:''}</g>`
    }).join('')).join('')}</svg>`
}
function banner(d){
  const index=Math.max(divisions.indexOf(d),modern.indexOf(d))
  return `<div class="cg-map" style="--region:${divisionTones[index]}">
    <strong>${d.name}</strong>${mapOf(d)}</div>`
}

function ticketBook(team,season){
  const h=heritage[team.id]
  const titles=season?.history.filter(([,club])=>club===team.index)??[]
  const moments=[
    [h.year,'Opening day',h.story,stateMark(team)],
    ['#'+h.number,'First captain',h.legend+' led the original '+team.nickname+' lineup.',capMark(team)],
    ...titles.map(([year])=>['S'+year,'States Cup',team.state+' won the league championship.',trophy]),
    ['Today',team.stadium,h.tradition,logo(team)]
  ]
  return `<h2>From the ticket archive</h2>
    <div class="cg-tickets">${moments.map(([date,title,story,art],i)=>`<article class="cg-ticket" style="--club:${team.primary}">
      <div><small>${team.city} · ${date}</small><h3>${title}</h3><p>${story}</p></div>
      <aside>${art}<strong>${team.id} · ${String(i+1).padStart(2,'0')}</strong><i></i></aside>
    </article>`).join('')}</div>`
}
function posterControls(team,season){
  const defaults=savedKits()
  return `<article class="cg-poster">
    <div><small>${team.state} · 4 × 5</small><h3>Club poster</h3>
    <p>Choose the starters and uniform to include in your PNG.</p></div>
    <div class="cg-options">
    <label>Lineup<select data-roster><option value="fictional">Fictional players only</option>
      <option value="personal">My local roster</option>${season?'<option value="season">'+(season.world?'League Universe starters':'Legacy lineup')+'</option>':''}</select></label>
    <label>Uniform<select data-jersey>${Object.entries(kitLabels).map(([id,label])=>`<option value="${id}" ${id===defaults.homeKit?'selected':''}>${label}</option>`).join('')}</select></label>
    <button data-export>Save PNG</button></div>
    <div class="cg-print"><canvas width="1200" height="1500" aria-label="Club poster preview"></canvas>
      <div><small>Starting lineup</small><ol></ol></div></div>
    <p role="status"></p></article>`
}

const painting=new WeakMap()
async function drawPoster(root,t,s){
  const panel=root.querySelector('.cg-poster')
  if(!panel)return
  const kind=panel.querySelector('[data-roster]').value
  const kit=panel.querySelector('[data-jersey]').value
  const team={...t,kit}
  // Always regenerate the fictional set directly from the league seed.
  // clubRoster and originalRoster both include private developer overrides.
  const roster=kind==='fictional'?makeRoster(t.rosterSeed):kind==='season'&&s?
    teamRoster(s,t):rosterFor(t)
  const starters=roster.slice(0,10)
  panel.querySelector('ol').innerHTML=starters.map((p,i)=>`<li><b>${positionCodes[i]}</b>${escape(p.name)}<span>#${p.number}</span></li>`).join('')
  const notice=kind==='fictional'?'Fictional player names and portraits only.':'This image includes the names in the selected lineup.'
  const job=Symbol(),status=panel.querySelector('[role=status]'),save=panel.querySelector('[data-export]')
  painting.set(panel,job)
  save.disabled=true
  status.textContent='Preparing lineup…'
  const canvas=panel.querySelector('canvas'),c=canvas.getContext('2d')
  const art=uniformArt(team),h=heritage[team.id]
  const paper='#fff6e5',dark='#06172a'
  const fill=(color,x,y,w,height)=>{c.fillStyle=color;c.fillRect(x,y,w,height)}
  function text(v,x,y,size,width,ink=paper,align='left'){
    c.textAlign=align
    c.font='italic 900 '+size+'px "Barlow Condensed", sans-serif'
    c.fillStyle=ink;c.fillText(v,x,y,width)
  }
  fill(dark,0,0,1200,1500)
  const haze=c.createRadialGradient(910,80,50,900,80,970)
  haze.addColorStop(0,team.primary);haze.addColorStop(1,dark)
  fill(haze,0,0,1200,1060)
  c.save();c.transform(1,0,-.4,1,0,0)
  for(let x=0;x<1700;x+=33)fill('#ffffff08',x,0,13,1060)
  c.restore()
  c.save();c.globalAlpha=.21;c.drawImage(art.state,570,-60,660,660);c.restore()
  fill(team.primary,44,55,64,11)
  text('STATE LEAGUE BASEBALL    /    EST. '+h.year,130,74,31,850)
  c.drawImage(art.mascot,865,42,276,276)
  text(team.state.toUpperCase(),54,205,138,753)
  text(team.nickname.toUpperCase(),54,328,137,790)
  text(h.slogan.toUpperCase(),60,394,44,920)
  for(const [i,person] of starters.entries()){
    // Let controls respond between WebGL portraits. Changing uniform or
    // club cancels stale work before it can draw over the new lineup.
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(!panel.isConnected||painting.get(panel)!==job)return
    status.textContent='Rendering player '+(i+1)+' of '+starters.length+'…'
    const x=50+(i%5)*222,y=445+Math.floor(i/5)*301
    c.save()
    c.beginPath();c.rect(x,y,210,214);c.clip()
    fill('#07182bac',x,y,210,214)
    c.translate(x+14,y-77)
    c.scale(.625,.625)
    drawHitter(c,team,person,kit!=='away')
    c.restore()
    fill(team.primary,x,y+210,210,5)
    text(positionCodes[i]+'  /  '+person.number,x+105,y+244,25,202,'#c4d5e3','center')
    text(person.name.toUpperCase(),x+105,y+277,32,201,paper,'center')
  }
  fill(paper,50,1074,1098,3)
  text(team.stadium.toUpperCase(),52,1186,98,889)
  text(team.city.toUpperCase()+'   /   '+team.id,53,1251,51,878,'#c4d5e3')
  c.drawImage(art.cap,961,1104,164,164)
  fill(team.primary,50,1306,1098,14)
  text('LEFT   '+t.dims[0]+' FT      /      CENTER   '+t.dims[1]+' FT      /      RIGHT   '+t.dims[2]+' FT',54,1405,41,850)
  c.drawImage(art.flag,1006,1340,135,135)
  text(kitLabels[kit].toUpperCase()+' EDITION',55,1451,27,770,'#c4d5e3')
  status.textContent=notice
  save.disabled=false
}

function conference(name){
  const atlantic=name==='Atlantic'||name==='American'
  return `<svg viewBox="0 0 100 80" aria-hidden="true"><path fill="${atlantic?'#3ed5ef':'#ffb152'}" d="M1 4H99L90 50L50 78L10 50Z"/>
    <path fill="#091c30" d="M9 10H91L84 46L50 70L16 46Z"/>
    <path fill="#fff" d="${atlantic?'M15 31Q29 15 49 27Q65 35 83 22Q69 42 49 35Q35 26 15 31M20 45Q35 32 51 42Q65 49 80 37Q64 58 49 49Q37 41 20 45':'M15 48L35 23L41 29L52 14L70 35L76 31L84 46L68 41L50 29L40 43L35 37Z'}"/></svg>`
}
function division(d,table){
  const rank=id=>table?.findIndex(r=>r.club===byId(id).index)
  return `<article>${banner(d)}${[...d.clubs].sort((a,b)=>table?rank(a)-rank(b):0).map(id=>{
    const row=table?.[rank(id)]
    return badge(byId(id),byId(id).state,row?row.w+'–'+row.l:'')
  }).join('')}</article>`
}
function league(table,s){
  if(!s||s.world)return `<p>League Universe · 100 games per club. Five division winners and three wild cards from each conference advance to the playoffs.</p>
    ${conferences.map(name=>`<h2>${conference(name)} ${name} Conference</h2>
    <div class="cg-divisions">${modern.filter(d=>d.conference===name).map(d=>division(d,table)).join('')}</div>`).join('')}`
  return `<p>Each club plays 49 games, one against every opponent. The eight best league records earn playoff berths. Run differential breaks ties first.</p>
    ${['Atlantic','Frontier'].map(name=>`<h2>${conference(name)} ${name} Conference</h2>
    <div class="cg-divisions">${divisions.filter(d=>d.conference===name).map(d=>division(d,table)).join('')}</div>`).join('')}`
}
function series(id){
  const {clubs,trophy}=rivalry(id)
  let last
  try{last=JSON.parse(localStorage.getItem('slb:played:v1'))?.meetings?.[clubs.slice().sort().join('/')]}catch{}
  const meeting=clubs.includes(last?.winner)&&Number.isSafeInteger(last.margin)&&last.margin>0?
    '<p>Last meeting · '+byId(last.winner).state+' won by '+last.margin+'</p>':''
  let scores
  try{scores=JSON.parse(localStorage.getItem('slb:rivals:'+clubs.slice().sort().join('-')))}catch{}
  const wins=club=>Number.isSafeInteger(scores?.[club])?scores[club]:0
  const other=rival(id)
  const holder=wins(id)===wins(other)?'Undecided':byId(wins(id)>wins(other)?id:other).state
  const a=byId(id),b=byId(other)
  return `<article><small>Rivalry trophy</small><h3>${trophy}</h3>
    <div class="cg-duel" style="--a:${a.primary};--b:${b.primary}">${capMark(a)}<strong>${wins(id)} – ${wins(other)}</strong>${capMark(b)}</div>${meeting}${badge(byId(other),'vs. '+byId(other).state,icon('next'))}
    ${fact('Exhibition series leader',holder)}</article>`
}
function guide(t,s){
  const h=heritage[t.id], d=sectionFor(t,s),world=s?.world
  const club=world&&lineup(world,t.index)
  const captain=club?.roster[0]??teamRoster(s,t)[0]
  const retired=world?world.hall.map(id=>world.people[id]).filter(p=>p.club===t.index).map(p=>p.number):
    t.index===s?.club?s.retired||[]:[]
  return `<div class="cg-hero" style="--team:${t.primary}">
    ${logo(t)}<div><small>${t.state} · Est. ${h.year} · ${d.conference} / ${d.name}</small>
    <h1>${t.nickname}</h1><p>${t.city} · ${t.stadium}</p></div>
    <div class="cg-pennant">${capMark(t)}${t.id}</div></div>
    <div class="cg-grid">
    <article><small>Club origins</small><h3>“${h.slogan}”</h3><p>${h.story}</p>
      <div class="cg-facts">${fact('Owner',h.owner)}${fact('Manager',escape(club?.manager||t.manager))}${fact(world?'Leadoff hitter':'Captain',escape(captain.name))}${fact('Mascot',t.mascot)}</div>
    </article>
    <article><small>From the stands</small><h3>${t.city} supporters</h3><p>${h.tradition}</p>
      <div class="cg-facts">${fact('Call and response',t.city+'! '+h.slogan+'!')}${fact('Victory song','“'+h.song+'”')}</div></article>
    <article class="cg-locker">${wordmark(t)}<div class="cg-marks">
      ${[[crest,'Shield'],[capMark,'Cap'],[stateMark,'State'],[flagPatch,'Sleeve']].map(([draw,label])=>`<div>${draw(t)}<small>${label}</small></div>`).join('')}</div>
      <div class="cg-swatch">${[t.primary,t.secondary,'#071524','#fff8e9'].map(c=>`<i style="background:${c}" title="${c}"></i>`).join('')}</div></article>
    <article><small>Retired numbers</small><h3>#${h.number} · ${h.legend}</h3>
      <p>Founding captain${retired.length?' · Retired numbers '+retired.map(n=>'#'+n).join(', '):''}</p></article>
    ${world?clubForm(world,t):series(t.id)}
    <article><small>Championship banners</small>${banners(s?.history.filter(([,c])=>c===t.index),'No archived titles yet.')}</article></div>`
}
function banners(history,empty){
  if(!history?.length)return '<p>'+empty+'</p>'
  return `<div class="cg-banners">${history.slice().reverse().map(([year,i])=>`<button data-team="${teams[i].id}" class="cg-pennant" style="--team:${teams[i].primary}" aria-label="Season ${year} champion ${teams[i].state}">${capMark(teams[i])}S${year}</button>`).join('')}</div>`
}
const stats={hr:'Home runs',h:'Hits',rbi:'Runs batted in',sb:'Steals',w:'Pitching wins',so:'Strikeouts',po:'Putouts',assists:'Assists'}
function clubForm(world,t){
  const row=world.table[0][t.index]
  const group=groups.find(g=>g.includes(t.index))
  const form=row.last.map(w=>w?'W':'L').join(' ')||'Opening Day'
  const diff=row.rf-row.ra
  return `<article><small>${world.year} · Regular season</small><h3>${row.w}–${row.l}</h3>
    ${fact('Division rank',row.w+row.l?'#'+(rank(world,group).indexOf(t.index)+1):'—')}
    ${fact('Last 10',form)}${fact('Run differential',(diff>0?'+':'')+diff)}</article>`
}
function worldRecords(t,s,table){
  const w=s.world,ids=w.clubs[t.index][0]
  const best=Object.entries(stats).map(([key,title])=>{
    let id=null,count=0
    for(const uid of ids)if(w.lines[uid]?.[key]>count){count=w.lines[uid][key];id=uid}
    return fact(title,id==null?'—':escape(w.people[id].name)+' · '+count)
  })
  const marks=Object.entries(w.records).filter(([label])=>label.startsWith('Season '))
  return `<h2>${logo(t)} ${t.state} · ${s.year}</h2><div class="cg-grid">
    ${division(sectionFor(t,s),table)}${clubForm(w,t)}
    <article><small>Active roster · Season leaders</small>${best.join('')}</article>
    <article><small>League season records</small>${marks.map(([title,r])=>fact(title,escape(w.people[r.id].name)+' · '+r.amount+' ('+r.year+')')).join('')||'<p>Play or simulate a game to set the first records.</p>'}</article></div>`
}
function records(t,s,table){
  if(s?.world)return worldRecords(t,s,table)
  const row=table?.find(r=>r.club===t.index)
  const leaders=s?s.ratings.flatMap((_,id)=>s.clubs[id]===t.index&&s.box[id]?[[id,rates(unpack(s.box[id]))]]:[]):[]
  return `<h2>${logo(t)} ${t.state} ${row?row.w+'–'+row.l:''}</h2>
    <div class="cg-grid">${division(region(t.id),table)}${series(t.id)}
    <article><small>Current roster · Season leaders</small>${leaders.length?Object.entries(stats).map(([k,name])=>{
      const [id,line]=leaders.reduce((best,p)=>p[1][k]>best[1][k]?p:best)
      return fact(name,line[k]?escape(playerName(id))+' · '+line[k]:'—')
    }).join(''):'<p>Open League Universe to see current player totals.</p>'}</article>
    <article><small>League season records</small>${s?.history.length?Object.entries(stats).map(([k,name])=>{
      const r=s.records[k]
      return fact(name,r?escape(playerName(r[0]))+' · '+r[2]+' (S'+r[1]+')':'—')
    }).join(''):'<p>Records are certified after the league championship.</p>'}</article></div>`
}
function awards(s){
  if(s?.world)return ['Most Valuable Player','Cy Young Award','Rookie of the Year'].map(title=>{
    const winners=s.seasons.slice().reverse().map(season=>{
      const id=season.awards?.find(a=>a[0]===title)?.[1]
      return id==null?'':fact(String(season.year),escape(s.world.people[id].name))
    }).join('')
    return '<article><small>'+title+'</small>'+(winners||'<p>Awarded after the championship.</p>')+'</article>'
  }).join('')
  return ['Most valuable player','Pitcher of the year','Top defender'].map((title,j)=>`<article><small>${title}</small>
    ${s?.awards.length?s.awards.map((ids,i)=>fact('Season '+s.history[s.history.length-s.awards.length+i]?.[0],escape(playerName(ids[j])))).reverse().join(''):'<p>Awarded after the championship.</p>'}</article>`).join('')
}
function museum(s){
  return `<div class="cg-hero" style="--team:#d38629">${trophy}<div><small>League museum · Championship gallery</small>
    <h1>States Cup</h1><p>${s&&!s.world?'Eight clubs. Three rounds.':'Sixteen clubs. Four rounds.'} One champion.</p></div></div>
    <article><h3>Roll of champions</h3>${banners(s?.history,'No championship banners in the archive.')}</article>
    <div class="cg-grid">${awards(s)}</div>
    <h2>Founders’ gallery</h2><p>Explore the original captains and their retired numbers.</p>
    <div class="cg-founders">${teams.slice().sort((a,b)=>heritage[a.id].year-heritage[b.id].year).map(t=>{
      const h=heritage[t.id]
      return badge(t,h.year+' · '+h.legend,'#'+h.number)
    }).join('')}</div>`
}

export function openClubGuide(ui,team,onExit,tab='club',world=null){
  const root=document.createElement('div')
  root.className='cg'
  const s=world?guideSeason(world):read()
  const table=world?rank(world).map(club=>({...world.table[0][club],club})):s?standings(s):null
  let t=byId(team?.id)??teams[s?.club??0]
  if(!Object.hasOwn(tabs,tab))tab='club'
  function draw(){
    root.innerHTML=`<div class="cg-wrap"><div class="cg-top">${brand}
      <button data-exit>${icon('prev')} Back</button></div>
      <div class="cg-nav">${Object.entries(tabs).map(([key,title])=>`<button data-tab="${key}" aria-pressed="${tab===key}">${title}</button>`).join('')}
      <select aria-label="Browse club">${teams.map(c=>`<option value="${c.id}" ${c.id===t.id?'selected':''}>${c.state}</option>`).join('')}</select></div>
      <small>${world?escape(world.leagueName||'League Universe')+' · '+world.year:s?'Legacy save '+(currentSlot()+1)+' · '+teams[s.club].state+' · Season '+s.year:'League archive'}</small>
      ${tab==='club'?guide(t,s):tab==='gallery'?ticketBook(t,s):tab==='poster'?posterControls(t,s):tab==='league'?league(table,s):tab==='records'?records(t,s,table):museum(s)}</div>`
    if(tab==='poster')drawPoster(root,t,s)
    root.scrollTop=0
  }
  function choose(id){
    t=byId(id)
    if(!['records','gallery','poster'].includes(tab))tab='club'
    draw()
    root.querySelector('select').focus({preventScroll:true})
  }
  root.onchange=e=>{
    if(e.target.closest('.cg-poster'))drawPoster(root,t,s)
    else choose(e.target.value)
  }
  root.onclick=e=>{
    e.stopPropagation()
    const b=e.target.closest('button')
    if(!b)return
    if(b.hasAttribute('data-export')){
      const link=document.createElement('a')
      link.download='SLB-'+t.id+'-'+root.querySelector('[data-roster]').value+'.png'
      link.href=root.querySelector('.cg-poster canvas').toDataURL('image/png')
      link.click()
      return
    }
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
