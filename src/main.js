import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './style.css'
import {teams} from './data/teams.js'
import {icon,logo,brand} from './art.js'
import {View} from './view.js'
import {Game,pitches,atBase,names,clamp} from './game.js'
import {times} from './park.js'

const $=q=>document.querySelector(q)
const canvas=$('#stadium'), ui=$('#interface')
const keycap=k=>'<kbd>'+k+'</kbd>'
const btn=(a,title,html,cl='')=>'<button type="button" class="'+cl+'" data-action="'+a+'" aria-label="'+title+'" title="'+title+'">'+html+'</button>'
const tools=()=>btn('help','How to play',icon('controls')+'<span>Controls</span>','help')+btn('sound',muted?'Enable sound':'Mute sound',icon(muted?'mute':'sound'))+btn('full','Toggle fullscreen',icon('expand'))
const levels=['Rookie','Pro','All-Star']
const opts={away:teams[1],home:teams[46],user:0,level:0,innings:9,time:0}
try{
  const prefs=JSON.parse(localStorage.getItem('slb:options')||'null')
  if(prefs&&teams[prefs.home]&&teams[prefs.away]&&prefs.home!==prefs.away)
    Object.assign(opts,prefs,{home:teams[prefs.home],away:teams[prefs.away]})
}catch{}
let muted=false
const clips=Object.fromEntries(['bat','mitt','crowd','cheer'].map(k=>[k,new Audio(import.meta.env.BASE_URL+'sounds/'+k+'.wav')]))
clips.crowd.loop=true;clips.crowd.volume=.36;clips.cheer.volume=.68
function sound(key){
  if(muted)return
  const clip=clips[key]
  if(key!=='crowd')clip.currentTime=0
  clip.play().catch(()=>{})
}
let view,game,overlay='',loading=0,dirty=-1,loaded=false,hs=0
let last=performance.now(),lastPaint=0,steps=0
const keys=new Set()
const slot=i=>i===0?'away':'home'
const ratings=t=>'<div class="ratings">'+['Contact','Power','Pitch','Speed'].map((s,i)=>'<div><b>'+t.ratings[i]+'</b><span>'+s+'</span><em><u style="width:'+t.ratings[i]+'%"></u></em></div>').join('')+'</div>'
const teamStyle=t=>'--club:'+t.primary+';--second:'+t.secondary
function teamPanel(i){
  const team=opts[slot(i)],mine=opts.user===i
  const prefix=slot(i)
  return `<section class="club ${mine?'mine':''}" style="${teamStyle(team)}">
    <div class="clubtop"><span>${prefix}</span>
      ${btn('user'+i,'Play as '+prefix,icon(mine?'user':'cpu')+(mine?'You':'CPU'),'owner')}</div>
    <div class="mark" data-id="${team.id}">
      ${btn('prev'+i,'Previous '+prefix+' team',icon('prev'),'step')}
      ${btn('pick'+i,'Choose '+prefix+' team',logo(team),'markbutton')}
      ${btn('next'+i,'Next '+prefix+' team',icon('next'),'step')}
    </div>
    ${btn('pick'+i,'Choose '+prefix+' team, '+team.state+' '+team.nickname,
      '<span>'+team.state+'</span><strong style="--count:'+team.nickname.length+'">'+team.nickname+icon('down')+'</strong>','clubname')}
    ${ratings(team)}
    <div class="groundname">${icon('pin')}${team.stadium}</div>
  </section>`
}
function setting(label,field,values){
  return '<label class="setting"><span>'+label+'</span><select id="'+field+'">'+values.map(([key,value])=>'<option value="'+key+'" '+(opts[field]===key?'selected':'')+'>'+value+'</option>').join('')+'</select>'+icon('down')+'</label>'
}
let parkTimer
function setup(){
  game=null;keys.clear();overlay='';loading=0;dirty=-1
  clips.crowd.pause()
  ui.innerHTML=`<div class="menu">
  <header>${brand}<div class="toolbar">${tools()}</div></header>
  <div class="stage">
    <div class="headline"><span class="overline">Exhibition</span><h1>Team select</h1></div>
    <div class="matchup">
      ${teamPanel(0)}
      <div class="center"><strong>VS</strong>
        ${btn('swap','Swap home and away',icon('swap')+'Swap sides','swap')}
        ${btn('random','Random matchup',icon('shuffle')+'Random','swap')}</div>
      ${teamPanel(1)}
    </div>
    <div class="options">
      ${setting('Play as','user',[[0,'Away'],[1,'Home']])}
      ${setting('Difficulty','level',levels.map((s,i)=>[i,s]))}
      ${setting('Innings','innings',[1,3,5,7,9].map(i=>[i,i]))}
      ${setting('First pitch','time',times.map((s,i)=>[i,s]))}
      ${btn('start','Play ball','Play ball'+icon('play'),'primary start')}
    </div>
    <div class="venue">${icon('pin')} <b>${opts.home.stadium}</b> <span>·</span> ${opts.home.city}, ${opts.home.state} <span>·</span> ${opts.home.dims.join(' / ')} ft</div>
  </div></div>`
  clearTimeout(parkTimer)
  parkTimer=setTimeout(()=>view?.setPark(opts.home,opts.time),110)
}
function showOverlay(name,markup){
  overlay=name;keys.clear()
  let d=$('dialog')
  if(!d){d=document.createElement('dialog');document.body.append(d)}
  d.className=name
  d.innerHTML='<div class="sheet">'+markup+'</div>'
  if(!d.open)d.showModal()
  d.oncancel=e=>{e.preventDefault();closeOverlay()}
  d.onclick=e=>{if(e.target===d)closeOverlay()}
  clips.crowd.pause()
}
function hide(){
  $('dialog')?.close()
  overlay='';last=performance.now()
  if(game&&game.phase!=='final')sound('crowd')
}
function closeOverlay(){
  if(overlay==='help'&&game){pause();return}
  hide()
}
const closeButton=()=>btn('close','Close',icon('close'),'close')
function picker(i){
  const current=opts[slot(i)],other=opts[slot(1-i)]
  showOverlay('picker',`<div class="sheethead"><h2>Select ${slot(i)} team</h2>${closeButton()}</div>
  <label class="search">${icon('search')}<input id="search" aria-label="Find team" placeholder="Search all 50 states, teams, cities or mascots" autocomplete="off"></label>
  <div class="choices"></div>`)
  function filter(){
    const query=$('#search').value.trim().toLowerCase()
    const choices=teams.filter(t=>[t.state,t.id,t.nickname,t.city,t.mascot,t.stadium].join(' ').toLowerCase().includes(query))
    $('.choices').innerHTML=choices.map(t=>`<button class="choice ${t===current?'current':''}" style="${teamStyle(t)}" data-action="team${i}-${t.index}" ${t===other?'disabled':''}>
      ${logo(t)}<span><b>${t.state} ${t.nickname}</b><small>${t.city} · ${t.mascot}</small><small>${t.stadium}</small></span>
    </button>`).join('')||'<p>No matching clubs</p>'
  }
  $('#search').oninput=filter;filter();$('#search').focus()
}
function help(){
  showOverlay('helpSheet',`<div class="sheethead"><h2>How to play</h2>${closeButton()}</div>
  <div class="guide">
  <section><h3>Batting</h3><p>${keycap('Space')} Call for the pitch. Press it again to swing as the ball approaches the plate. Use ${keycap('X')} for a power swing with tighter timing.</p>
  <p>Move the mouse over the strike zone or use ${keycap('WASD')} to aim. On Rookie, the white ring shows where the ball will cross. Swing when it turns green. Take a pitch by letting it pass.</p></section>
  <section><h3>Pitching</h3><p>${keycap('1–4')} Choose a pitch. Place the target with the mouse or ${keycap('WASD')}. Press ${keycap('Space')} to start the meter. Press again in the green band for an accurate pitch.</p>
  <p>Mix pitches and work the edges. Four balls give up a walk.</p></section>
  <section><h3>Fielding</h3><p>Move the marked fielder with ${keycap('WASD')} or hold ${keycap('Space')} to chase the white intercept circle. Catch by getting close. ${keycap('Q')} switches defenders.</p>
  <p>Queue a throw at any time with ${keycap('1')} first, ${keycap('2')} second, ${keycap('3')} third, or ${keycap('4')} home. Throw again for a double play.</p></section>
  <section><h3>Running</h3><p>Runners start toward the next base on contact. ${keycap('W')} sends them one base farther, ${keycap('S')} stops at the next bag, and ${keycap('A')} sends them back when allowed.</p>
  <p>${keycap('Q')} cycles individual runners and all runners. On a catch, runners return automatically. Send them again to tag up.</p></section>
  </div>
  <p class="foot">Arrow keys also work for movement. Click the field to use Space. Press Esc to pause or view the line score.</p>
  ${btn('close','Got it','Got it','primary')}`)
}
function start(){
  if(!loaded)return
  hide();clearTimeout(parkTimer);keys.clear()
  try{localStorage.setItem('slb:options',JSON.stringify({...opts,away:opts.away.index,home:opts.home.index}))}catch{}
  game=new Game({...opts},sound)
  dirty=-1;loading=.001;sound('crowd')
  const lineup=t=>`<div class="lineup" style="${teamStyle(t)}">${logo(t)}<h2>${t.state} ${t.nickname}</h2>
    <span>Starting pitcher</span><strong>${t.roster[9].name}</strong>
    <ol>${t.roster.slice(0,9).map(r=>'<li>'+r.name+'<b>#'+r.number+'</b></li>').join('')}</ol></div>`
  ui.innerHTML=`<div class="pregame">
     ${brand}<div class="lineups">${lineup(opts.away)}<i>VS</i>${lineup(opts.home)}</div>
     <h3>${opts.home.stadium}</h3><span>${opts.home.city}, ${opts.home.state} · ${opts.innings} innings · ${times[opts.time]}</span>
     <div class="progress"><b></b></div>${btn('skip','Skip intro','Skip intro '+keycap('Space'),'skip')}
    </div>`
  view.setPark(opts.home,opts.time)
}
function lineScore(){
  const cols=Math.max(game.inning,opts.innings)
  const row=(s,i)=>'<tr><th>'+game.teams[i].id+'</th>'+Array.from({length:cols},(_,n)=>'<td>'+(s.byInning[n]??'–')+'</td>').join('')+'<th>'+s.runs+'</th><td>'+s.hits+'</td></tr>'
  return '<div class="scroll"><table><thead><tr><th>Club</th>'+Array.from({length:cols},(_,n)=>'<td>'+(n+1)+'</td>').join('')+'<th>R</th><th>H</th></tr></thead><tbody>'+game.score.map(row).join('')+'</tbody></table></div>'
}
function pause(){
  if(!game||loading||game.phase==='final')return
  showOverlay('paused',`<div class="sheethead"><h2>Game paused</h2>${closeButton()}</div>
    <p>${game.label} · ${opts.home.stadium}</p>${lineScore()}
    <div class="plays">${game.events.slice(0,5).map(e=>'<p>'+e.inning+' · '+e.name+'<b>'+e.what+'</b></p>').join('')}</div>
    <div class="actions">${btn('close','Resume game','Resume','primary')}${btn('help','How to play','Controls')}${btn('end','End game','End game')}</div>`)
}
function finish(){
  clips.crowd.pause();sound('cheer')
  const who=game.runs[1]>game.runs[0]?1:0,team=game.teams[who]
  ui.innerHTML=`<div class="pregame final" style="${teamStyle(team)}">${brand}${logo(team)}
    <span>${who===opts.user?'Victory':'Defeat'} · Final / ${game.inning}</span><h1>${team.nickname} win!</h1>
    ${lineScore()}<div class="actions">${btn('start','Rematch','Rematch','primary')}${btn('menu','Team select','Team select')}</div></div>`
}

const instruction=(k,txt)=>'<span>'+keycap(k)+' '+txt+'</span>'
function hud(){
  const g=game,p=g.play
  dirty=g.revision
  if(g.phase==='final')return finish()
  const hitter=g.hitter,pitcher=g.pitcher
  const score=g.teams.map((t,i)=>`<div class="scoreline" style="${teamStyle(t)}">${logo(t)}<b>${t.id}</b>${opts.user===i?'<small>YOU</small>':'<small>CPU</small>'}<strong>${g.runs[i]+(g.active&&i===g.half?p.runs:0)}</strong></div>`).join('')
  const bases=g.on.map((r,i)=>'<i class="'+(r?'occupied':'')+'"></i>').join('')
  const counts=`<div class="counts"><b>${g.half?'▼':'▲'} ${g.inning}</b><div class="bases">${bases}</div>
      <span>${g.balls} - ${g.strikes}</span><div class="outs">${[1,2,3].map(i=>'<i class="'+(i<=g.outs?'occupied':'')+'"></i>').join('')}</div></div>`
  let action='',sub='',guide='',control='',center=''
  if(g.phase==='change'){
    center=`<div class="change" style="${teamStyle(g.offense)}">${logo(g.offense)}<span>${g.label} · ${g.offense.state} at bat</span><h2>${g.hitting?'Your turn to bat':'Take the mound'}</h2>
      ${lineScore()}${btn('action','Continue','Continue '+keycap('Space'),'primary')}</div>`
  }else if(g.phase==='result'){
    center='<div class="verdict"><strong>'+g.msg+'</strong><span>'+g.detail+'</span></div>'
    action=g.outs>=3?'Side retired':'Next pitch';sub='Space to skip'
  }else if(g.active){
    const receiver=p.throw?.base||p.queue
    if(g.hitting){
      action=p.caught?'Tag up':'Run the bases'
      sub=p.focus<0?'All runners':p.runners[p.focus].player.name
      guide=instruction('W','Advance')+instruction('S','Hold next')+instruction('A','Return')+instruction('Q','Select')
      control='<div class="runner-list"></div>'
    }else{
      action=p.throw?'Throwing to '+atBase[receiver]:p.holder>=0?'Throw to a base':'Field the ball'
      sub=names[p.selected]+(p.queue?'  ·  Queued '+atBase[p.queue]:'')
      guide=instruction('WASD','Move')+instruction('Hold Space','Chase')+instruction('Q','Switch')
      control='<div class="throws">'+atBase.slice(1).map((n,i)=>btn('key'+(i+1),'Throw to '+n,instruction(i+1,n),receiver===i+1?'chosen':'')).join('')+'</div>'
    }
  }else if(g.hitting){
    action=g.phase==='ready'?'Call for pitch':g.swing?'Swing':opts.level===0?'Swing on green':'Watch the ball'
    sub='At bat · '+hitter.name+'  #'+hitter.number
    guide=instruction('Mouse / WASD','Aim')+instruction('Space',g.phase==='ready'?'Ready':'Swing')+instruction('X','Power')
    control=btn('action',g.phase==='ready'?'Ready for pitch':'Swing',g.phase==='ready'?'Ready for pitch':'Swing','primary compact')
  }else{
    const meter=g.phase==='meter',ready=g.phase==='ready'
    action=meter?'Hit the green':ready?'Aim your pitch':g.pitch.name
    sub='Pitching · '+pitcher.name+' · '+g.score[1-g.half].pitches+' P'
    guide=instruction('Mouse / WASD','Aim')+instruction('Space',meter?'Release':'Start meter')
    if(meter)control='<div class="meter"><i></i><b></b></div>'
    else if(ready)control='<div class="pitchlist">'+pitches.map((v,i)=>btn('key'+(i+1),v.name,instruction(i+1,v.name),g.pitchId===i?'chosen':'')).join('')+'</div>'
    else control='<strong class="speed">'+g.pitch.mph+' MPH</strong>'
  }
  ui.innerHTML=`<div class="hud">
    <div class="scoreboard"><div>${score}</div>${counts}</div>
    <div class="toolbar">${tools()}${btn('pause','Pause game',icon('pause'))}</div>
    ${center}
    ${action?`<div class="bottom"><div class="left"><small>${sub}</small><h2>${action}</h2></div><div class="guidebar">${guide}</div>${control}</div>`:''}
  </div>`
}
function refresh(){
  if(dirty!==game.revision)hud()
  if(game.phase==='meter')$('.meter b').style.left=(game.meter*100)+'%'
  if(game.active&&game.hitting&&game.age>=hs){
    hs=game.age+.08
    $('.runner-list').innerHTML=game.play.runners.map((r,i)=>r.out||r.scored?'':'<div class="'+(game.play.focus===i?'chosen':'')+'">'+r.player.name.split(' ')[1]+' · '+atBase[r.goal]+'<progress value="'+r.pos+'" max="4"></progress></div>').join('')
  }
  if(!game.active)hs=0
}
function resumeFromIntro(){loading=0;dirty=-1;last=performance.now()}
function press(k){
  if(overlay||!game)return
  if(loading){if(k===' ')resumeFromIntro();return}
  if(k==='escape'||k==='p')pause()
  else game.input(k)
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el)return
  const a=el.dataset.action
  el.blur()
  if(a==='help')return help()
  if(a==='close')return closeOverlay()
  if(a==='pause')return pause()
  if(a==='skip')return resumeFromIntro()
  if(a==='sound'){
    muted=!muted;Object.values(clips).forEach(c=>c.muted=muted)
    el.innerHTML=icon(muted?'mute':'sound')
    el.title=muted?'Enable sound':'Mute sound'
    el.setAttribute('aria-label',el.title)
    if(game&&!muted)sound('crowd')
    return
  }
  if(a==='full'){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>{})
    return
  }
  if(a==='action')return press(' ')
  if(a?.startsWith('key'))return press(a.slice(-1))
  if(a==='start')return start()
  if(a==='end')return showOverlay('confirm','<h2>End this game?</h2><p>Current progress will be lost.</p><div class="actions">'+btn('pause','Keep playing','Keep playing','primary')+btn('menu','End game','End game')+'</div>')
  if(a==='menu'){hide();setup();return}
  if(game||!a)return
  const i=+a.slice(-1)
  if(a.startsWith('pick'))return picker(i)
  if(a.startsWith('team')){
    opts[slot(+a[4])]=teams[Number(a.slice(6))]
    hide()
  }else if(a.startsWith('user'))opts.user=i
  else if(a.startsWith('prev')||a.startsWith('next')){
    let j=opts[slot(i)].index
    do{j=(j+(a.startsWith('prev')?49:1))%50}while(teams[j]===opts[slot(1-i)])
    opts[slot(i)]=teams[j]
  }else if(a==='swap'){
    const tmp=opts.away;opts.away=opts.home;opts.home=tmp;opts.user=1-opts.user
  }else if(a==='random'){
    opts.away=teams[Math.floor(Math.random()*50)]
    do{opts.home=teams[Math.floor(Math.random()*50)]}while(opts.away===opts.home)
  }
  setup()
})
document.addEventListener('change',e=>{
  if(e.target.tagName==='SELECT'){opts[e.target.id]=Number(e.target.value);setup()}
})
const code=e=>({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'})[e.key.toLowerCase()]||e.key.toLowerCase()
window.addEventListener('keydown',e=>{
  if(overlay||e.metaKey||e.ctrlKey||e.altKey||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
  const k=code(e)
  if(!game){if(k==='enter'&&!e.repeat)start();return}
  if([' ','w','a','s','d','q','x','p','escape','1','2','3','4'].includes(k)){
    e.preventDefault()
    if(!e.repeat){keys.add(k);press(k)}
  }
})
window.addEventListener('keyup',e=>keys.delete(code(e)))
window.addEventListener('blur',()=>{keys.clear();if(!overlay)pause()})
const pointer=e=>{
  if(!game||loading||overlay||!view?.screen||game.play||e.target.closest('button'))return
  game.aimAt(...view.aim(e.clientX,e.clientY))
}
canvas.addEventListener('pointermove',pointer)
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||overlay||!game)return
  pointer(e);keys.add(' ');press(' ')
})
window.addEventListener('pointerup',()=>keys.delete(' '))
function frame(now){
  requestAnimationFrame(frame)
  const dt=Math.min(.085,Math.max(0,(now-last)/1000))
  last=now
  if(overlay||document.hidden)return
  if(!game&&now-lastPaint<42)return
  lastPaint=now
  if(loading){
    loading=clamp(loading+dt/3.8)
    $('.progress b').style.width=loading*100+'%'
    if(loading>=1)resumeFromIntro()
  }
  if(game&&!loading){
    steps+=dt
    while(steps>=1/120){
      game.tick(1/120,keys)
      steps-=1/120
    }
    refresh()
  }
  view.render(game,now/1000,dt,loading)
}
ui.innerHTML='<div class="pregame splash">'+brand+'<div class="progress"><b></b></div></div>'
async function boot(){
  try{
    await Promise.all([document.fonts.load('italic 900 48px "Barlow Condensed"'),document.fonts.load('700 20px Barlow')])
    view=new View(canvas)
    view.setPark(opts.home,opts.time)
    view.render(null,0,0)
    loaded=true;setup();requestAnimationFrame(frame)
  }catch(err){
    console.error(err)
    ui.innerHTML='<div class="pregame">'+brand+'<h2>Unable to open the ballpark</h2><p>Enable WebGL 2 and hardware acceleration in your browser, then reload.</p><p id="reason"></p></div>'
    $('#reason').textContent=err.message
  }
}
boot()
