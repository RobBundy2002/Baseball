import {teams} from './data/teams.js'
import {rosterFor} from './rosters.js'
import {endpoint,sendRoom} from './multiplayer.js'
const $=q=>document.querySelector(q)
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('slb:'+key))??fallback}catch{return fallback}}
const save=(key,value)=>{try{localStorage.setItem('slb:'+key,JSON.stringify(value))}catch{}}
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
export const auth=read('account',{key:key(),name:'',avatar:0})
if(!auth.name)auth.name='Slugger '+key().slice(-4)
save('account',auth)
let presence,timer,side,roomOptions,lastProfile,chatTime
let friends=read('pals',[])
export const net={ms:null,spectating:false}
export function latency(){
  return net.ms==null?'Connecting':(net.ms<95?'Good':net.ms<180?'Fair':'Delayed')+' · '+net.ms+' ms'
}
const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const clubs=id=>teams.map(t=>`<option value="${t.id}" ${t.id===id?'selected':''}>${t.id} · ${t.nickname}</option>`).join('')
export function setPlayer(){
  const name=$('#online-name')?.value.trim()
  if(name&&/^[\p{L}\p{N} ._-]{2,20}$/u.test(name))auth.name=name
  auth.avatar=teams.findIndex(t=>t.id===$('#online-avatar')?.value)
  save('account',auth)
}
export function hub(){
  return `<details class="player-hub"><summary>${escape(auth.name)} · Profile, friends & standings</summary>
    <label>Display name <input id="online-name" maxlength="20" value="${escape(auth.name)}"></label>
    <label>Team badge <select id="online-avatar">${clubs(teams[auth.avatar]?.id)}</select></label>
    <button data-net="save">Save profile</button><p id="my-record">Connecting…</p>
    <div class="add-friend"><input id="pal-id" maxlength="16" placeholder="Friend ID" aria-label="Friend ID"><button data-net="friend">Add friend</button></div>
    <div id="online-list"></div>
    <details><summary>Move this account to another browser</summary>
      <p>Keep the recovery file private. Anyone with it can play as you. Importing switches this browser to that account.</p>
      <button data-net="backup">Download private key</button>
      <label>Restore account <input type="file" id="restore-profile" accept=".json"></label>
    </details>
    <small id="net-storage">Profile key and recent games are saved on this browser.</small>
    </details>`
}
export function formats(team){
  return `<label class="season-club">Club for seasons and matchmaking <select id="season-club">${clubs(team)}</select></label>
    <div class="online-tiles"><button data-net="casual">Find opponent</button><button data-net="ranked">Ranked · 3 innings</button>
    <button data-net="season">Host season · 2–8 clubs</button>
    ${/^[A-Z2-9]{5}$/.test(read('season-code',''))?'<button data-net="season-return">Return to season '+read('season-code','')+'</button>':''}
    <button data-net="derby">Host a derby</button><button data-net="cup">Host a 4-player cup</button></div>
    <details class="player-hub"><summary>Private game rules</summary>
    <label>Pitch clock <select id="net-clock"><option value="0">Off</option><option>10</option><option>15</option><option>20</option></select></label>
    <label>Mercy rule · after a full inning <select id="net-mercy"><option value="0">Off</option><option>5</option><option>7</option><option>10</option></select></label>
    <label>Full pregame ceremony <input type="checkbox" id="net-intro"></label></details>`
}
function renderList(m){
  if(!$('#online-list'))return
  const p=m.player
  lastProfile=p
  const history=read('results',[])
  const merged=[...new Map([...history,...p.history].map(row=>[row.at,row])).values()].sort((a,b)=>b.at-a.at).slice(0,50)
  if(merged[0]?.at!==history[0]?.at||merged.length!==history.length)save('results',merged)
  $('#my-record').textContent='ID '+p.id+' · '+p.w+' W / '+p.l+' L · '+p.rating+' Elo'
  $('#net-storage').textContent=m.storage==='synced'?'Results sync to the league database. Back up your private key to restore access.':m.storage==='pending'?'Standings sync delayed. Retrying automatically.':'Server storage is local. Ratings may reset on redeployment.'
  const t=p.totals||{}
  const summary='<strong>Career</strong><p>'+(t.games||0)+' games · '+(t.runs||0)+' runs · '+(t.hits||0)+' hits · '+(t.hr||0)+' HR · '+(t.sb||0)+' steals · '+(t.so||0)+' strikeouts pitched</p><p>'+(t.derbies||0)+' derbies · '+(t.derbyHR||0)+' derby HR</p>'
  const rows=m.friends.map(f=>{
    const games=merged.filter(g=>g.id===f.id)
    return '<p>'+escape(f.name||f.id)+' · '+(f.online?'Online':'Offline')+' · '+games.filter(g=>g.win).length+'–'+games.filter(g=>!g.win).length+' <button data-remove="'+escape(f.id)+'">Remove</button></p>'
  }).join('')
  $('#online-list').innerHTML=summary+'<strong>Friends</strong>'+(rows||'<p>Add a friend by ID or after a game.</p>')+
    '<strong>Ranked standings</strong>'+m.leaders.map((u,i)=>'<p>'+(i+1)+' · '+teams[u.avatar].id+' / '+escape(u.name)+' · '+u.rating+'</p>').join('')+
    '<details><summary>Last '+merged.length+' games</summary>'+merged.map(g=>'<p>'+new Date(g.at).toLocaleDateString()+' · '+escape(g.vs)+' · '+escape(g.clubs.join(' / '))+' '+escape(g.score.join('–'))+' · '+(g.win?'W':'L')+(g.ranked?' · '+g.change+' Elo':'')+'</p>').join('')+'</details>'
}
export function remember(m){
  if(!m.player?.history?.length)return
  const row=m.player.history[0]
  save('results',[row,...read('results',[]).filter(g=>g.at!==row.at)].slice(0,50))
  net.result=row
}
function query(){if(presence?.readyState===1)presence.send(JSON.stringify({type:'directory',auth,ids:friends}))}
export function offline(){clearInterval(timer);presence?.close();presence=null}
export async function restoreAccount(file){
  if(!file)return
  try{
    if(file.size>4096)throw Error()
    const p=JSON.parse(await file.text())
    if(typeof p.key!=='string'||!/^[a-f0-9]{64}$/.test(p.key)||typeof p.name!=='string'||!/^([\p{L}\p{N} ._-]{2,20})$/u.test(p.name)||
      !Number.isInteger(p.avatar)||!teams[p.avatar])throw Error()
    if(!$('#online-name')||!$('.multiplayer[open]'))return
    save('archive-'+auth.key,{friends,history:read('results',[])})
    const stored=read('archive-'+p.key,{friends:[],history:[]})
    friends=stored.friends;save('pals',friends);save('results',stored.history)
    Object.assign(auth,{key:p.key,name:p.name,avatar:p.avatar})
    save('account',auth)
    $('#online-name').value=p.name;$('#online-avatar').value=teams[p.avatar].id
    $('.player-hub summary').textContent=auth.name+' · Profile, friends & standings'
    directory();note('Account restored.')
  }catch{note('Choose a valid private recovery file.')}
}
export function directory(){
  offline()
  try{
    const s=presence=new WebSocket(endpoint())
    s.onopen=query
    s.onmessage=e=>{if(presence===s)renderList(JSON.parse(e.data))}
    timer=setInterval(()=>{if(!$('.multiplayer[open]'))offline();else query()},10000)
  }catch{}
}
export function note(message){
  const line=$('#lobby-status')
  if(line&&$('.multiplayer[open]'))line.textContent=message
  else{
    let banner=$('.net-message')
    if(!banner){banner=document.createElement('strong');banner.className='net-message';document.body.append(banner)}
    banner.textContent=message
    clearTimeout(chatTime);chatTime=setTimeout(()=>banner.remove(),4000)
  }
}
export function privateMenu(m,seat){
  side=seat;roomOptions=m.options
  if(side<0)return '<p>Watching · Waiting for first pitch</p>'
  const which=side?'home':'away',id=m.options[which]
  const share=m.consent.every(Boolean)
  return `<label>Your team <select id="net-team">${clubs(id)}</select></label>
    <div class="room-seats">${[0,1].map(i=>{
      const p=m.players[i]
      return '<div><small>'+(i?'Home':'Away')+(i===side?' · You':'')+'</small><b>'+(p?escape(p.name)+' · '+p.rating:'Open seat')+'</b><span>'+(p?'✓ Joined':'Awaiting player')+'</span></div>'
    }).join('')}</div>
    <small>${m.options.onlineDerby?'Home run derby · Ten outs':m.options.innings+' innings · '+(m.options.clock||'No')+' second clock · Mercy '+(m.options.mercy||'off')}${m.options.fullIntro?' · Full ceremony':''}</small>
    <details class="player-hub" ${m.consent.some(Boolean)?'open':''}><summary>Optional private lineup</summary>
    <p>Both players must allow sharing. Sending includes ten names, handedness, models and ratings. Spectators are blocked. Your opponent can keep a copy.</p>
    <button data-net="consent" data-value="${!m.consent[side]}">${m.consent[side]?'Withdraw consent':'Allow sharing'}</button>
    ${share?'<button data-net="share">'+(m.shared[side]?'Lineup sent':'Send my '+id+' lineup')+'</button>':''}</details>`
}
export function seasonPanel(m){
  save('season-code',m.code)
  const members=m.table.slice().sort((a,b)=>a.i-b.i)
  const name=i=>escape(members[i].team),game=m.games[m.index]
  const ready=m.ready[m.me]===m.index&&m.index>=0
  const next=game?(game.final?'Championship':'Round '+game.round)+' · '+name(game.a)+' at '+name(game.b):''
  const action=!m.games.length?(m.me===0&&members.length>1?'<button data-net="season-lock">Close registration and schedule</button>':'Waiting for the host to start') :
    m.champion!=null?'Champions · '+name(m.champion):game?next+(m.active?' · Game in progress':' <button data-net="season-ready" data-index="'+m.index+'">'+(ready?'Waiting · cancel':'Ready to play')+'</button>'):'Waiting for other results'
  return '<div class="slb-season"><h3>Season '+m.code+'</h3><p>Share this code with friends. Each club plays every opponent home and away for three innings. Top two by wins, then run differential, play the final.</p>'+
    '<strong>'+action+'</strong><table><thead><tr><th>Club</th><th>Player</th><th>W–L</th><th>Diff</th></tr></thead><tbody>'+
    m.table.map(p=>'<tr><td>'+escape(p.team)+'</td><td>'+escape(p.name)+(p.i===m.me?' · You':m.ready[p.i]>=0?' · Ready':m.online[p.i]?' · Online':'')+'</td><td>'+p.w+'–'+p.l+'</td><td>'+p.diff+'</td></tr>').join('')+
    '</tbody></table><details><summary>Schedule and results</summary>'+m.games.map(g=>'<p>'+(g.final?'Final':g.round)+' · '+name(g.a)+' at '+name(g.b)+(g.win!=null?' · '+(g.forfeit?'Forfeit':g.runs.join('–'))+' · '+name(g.win)+' won':'')+'</p>').join('')+
    '</details><small>'+(m.saved?'Rejoin with this code and the same profile.':'Server memory only. This season will be lost on restart.')+'</small></div>'
}
export function networkActions(el,connect){
  const a=el.dataset.net
  if(el.dataset.remove){friends=friends.filter(id=>id!==el.dataset.remove);save('pals',friends);query();return true}
  if(!a)return false
  if(a==='backup'){
    setPlayer()
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(auth)],{type:'application/json'}))
    a.download='SLB-private-key.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)
  }
  if(a==='save'){setPlayer();directory();$('.player-hub summary').textContent=auth.name+' · Profile, friends & standings'}
  if(a==='friend'){
    const id=el.dataset.id||$('#pal-id')?.value.trim()
    if(!/^[a-f0-9]{16}$/.test(id)||id===lastProfile?.id)note('Enter another player’s 16-character ID.')
    else{friends=[...new Set([id,...friends])].slice(0,40);save('pals',friends);query();note('Friend added')}
  }
  if(a==='chat')sendRoom({type:'chat',index:Number(el.dataset.index)})
  if(a==='rematch')sendRoom({type:'rematch'})
  if(a==='consent')sendRoom({type:'consent',value:el.dataset.value==='true'})
  if(a==='share'){
    const club=roomOptions[side?'home':'away']
    const players=rosterFor(teams.find(t=>t.id===club)).slice(0,10).map(({name,bats,throws,model,arm,power,field,speed,contact})=>({name,bats,throws,model,arm,power,field,speed,contact}))
    sendRoom({type:'lineup',club,players})
  }
  if(a==='season-return'){$('#lobby-code').value=read('season-code','');connect('guest')}
  if(a==='season-ready')sendRoom({type:'seasonReady',index:+el.dataset.index})
  if(a==='season-lock')sendRoom({type:'lockSeason'})
  if(['season','watch','cup','ranked','casual','derby','recover'].includes(a))connect(a)
  return true
}
export function overlayNet(g){
  if(!g.opts.multiplayer)return ''
  const timer=g.opts.clock&&g.phase==='ready'&&!g.opts.onlineDerby?'<b id="net-seconds"></b>':''
  return `<div class="net-bar"><span id="net-ping">${latency()}</span>${timer}${net.spectating?'Spectating':`<details><summary>Quick chat</summary>${['Good luck!','Nice pitch!','Great play!','What a catch!','Close one!','Good game!','One more?','Back in a minute.'].map((msg,i)=>'<button data-net="chat" data-index="'+i+'">'+msg+'</button>').join('')}</details>`}</div>`
}
export function gameOver(g,section='all'){
  if(!g.opts.multiplayer||net.spectating)return ''
  const row=net.result
  const rematch=!g.opts.ranked&&!g.opts.round?'<button class="primary" data-net="rematch">Rematch</button>':''
  const friend=row?`<button data-net="friend" data-id="${escape(row.id)}">Add opponent</button>`:''
  const status=g.opts.ranked&&row?(row.change>0?'+':'')+row.change+' Elo':
    g.opts.round?.startsWith('Season')?'Result recorded · Return through Online Play':g.opts.round==='Championship'&&row?.win?'Season champions':g.opts.round==='Semifinal'&&row?.win?'Waiting for the other semifinal':''
  if(section==='primary')return rematch+status
  if(section==='more')return friend
  return '<div class="actions">'+rematch+friend+status+'</div>'
}
