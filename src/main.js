import {walkoffMoment,defensiveMoment} from './cup-walkoff.js'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './style.css'
import {fieldMixer} from './field-audio.js'
import './gameday.css'
import {film as broadcastFilm} from './league-theater.js'
import {pressConference} from './league-network.js'
import {prepareHistory,recordHistory,rematch,careerLine} from './game-history.js'
import {desk,deskCue,report,weekly} from './telecast.js'
import {coachBreak,colorCall,contactGraphic} from './coverage.js'
import {studyControls,startStudy,newRecording,studioControls,trimRange,walkoffShot,playCamera} from './replay-studio.js'
import './coverage.css'
import {analysisCall,micLine} from './telecast-data.js'
import {classic} from './data/parks.js'
let heritage=''
import {teams} from './data/teams.js'
import {showClips,closeLibrary,prepareHighlights} from './highlights.js'
import {seasonPanel,latency,auth,net,restoreAccount,offline,hub,formats,networkActions,overlayNet,setPlayer,directory,note,privateMenu,gameOver,remember} from './online.js'
import {recovery,connectLobby,sendRoom,closeRoom,holdKeys,onlineGame,updateGame,fieldFrame} from './multiplayer.js'
import './multiplayer.css'
import {positionAt} from './lineup.js'
import {editLineup} from './lineup-editor.js'
import './lineup.css'
const lineupCards=new Map()
import {icon,logo,brand} from './art.js'
import {openLeaders} from './league-leaders.js'
import {openTour} from './park-tour.js'
import {winnerPhoto} from './club-photo.js'
import {openClubGuide} from './club-guide.js'
import {openKits,savedKits} from './kits.js'
import './kits.css'
import {stationFor,ident,telecast,openingGraphic,replayHeader} from './network.js'
import {launchMenu} from './home.js'
import {View} from './view.js'
import './more-play.css'
import {Game,atBase,names,clamp,alignments} from './game.js'
import {times} from './park.js'
import {replayTools,reviewFrame,reviewAction} from './replay-tools.js'
import {hasFinish,visibleRuns,finishHero,trot,resultTime} from './finish.js'
import {crowdLevel} from './ball-contact.js'
import {eventsUI,completeEvent} from './event-menu.js'
import {showcaseUI,rival,interview,weekendTarget} from './showcase.js'
import {runnerToWatch} from './runner-camera.js'
import {runnerAdvice} from './plays.js'
import {pitchDirection} from './strategy.js'
import {Replay} from './replay.js'
import {openSettings} from './settings.js'
import {transferRoster} from './roster-transfer.js'
import {createWalkups} from './walkups.js'
import {teamPreview,hostPark,comparisonSheet,choiceList,menuPad,attendanceLabel} from './matchup.js'
import {scoreRibbon,boxTables,switchPanels} from './score-desk.js'
import {catcherSign,gameHistory} from './scouting.js'
import {leagueCutIn} from './coverage.js'
import {gameSummary,pitchingPreview,timeline,pitchPath,probabilityLine} from './game-panels.js'
import './matchup.css'
import {availableGames,discardGame,saveGame} from './checkpoint.js'
import {broadcastPanel,scouting,contactLabel,story,portrait} from './match-report.js'
import {playerCall} from './pa.js'
import {planFor,frameAt,ceremonyCard,flyoverAt} from './pregame-plan.js'
import {chapters,introCard} from './pregame.js'
import {createBooth,cue,starOfGame,opening,liveCall,closeThrow,situation,nextRead} from './broadcast.js'
import {lessons,feedLesson} from './lessons.js'
import {command,padState,controlsMarkup,binding,keyName,remap,persist,preferences} from './controls.js'
import './broadcast.css'
import './network.css'
import {lastMatch,rememberMatch,openFinder,readLibrary,pinButton,togglePin,filterClubs,rememberClubs,resultKeys,matchupCard,openPresets} from './menu-library.js'
import './menu-upgrade.css'
import './game-ui.css'
import {universe,recordWorldGame,startInning} from './universe.js'
import {openFranchise,completeFranchiseGame,canResumeFranchise} from './franchise.js'

const $=q=>document.querySelector(q)
const canvas=$('#stadium'), ui=$('#interface')
const config=preferences(),booth=createBooth(),fieldMic=createBooth(.42)
function applyPreferences(){
  const scale=(key,choices)=>choices.includes(config[key])?parseInt(config[key])/100:1
  document.documentElement.style.setProperty('--ui-scale',scale('uiScale',['90%','110%','120%']))
  document.documentElement.style.setProperty('--caption-scale',scale('captionSize',['125%','150%','175%']))
  document.documentElement.style.setProperty('--bug-scale',scale('bugScale',['90%','110%','120%']))
  for(const key of ['contrast','quiet','largeText','markBases'])document.documentElement.toggleAttribute('data-'+key.toLowerCase(),!!config[key])
  booth.volume=fieldMic.volume=(config.commentary??100)/100
}
applyPreferences()
let deskStage=-1,weeklyTimer,weeklyPages=[],weekIndex=0
function weeklyPage(i){
  clearTimeout(weeklyTimer)
  weekIndex=(i+weeklyPages.length)%weeklyPages.length
  const {voice,html}=weeklyPages[weekIndex]
  $('.tv-week').innerHTML='<div>'+html+'</div>'
  $('.week-progress').textContent=(weekIndex+1)+' / '+weeklyPages.length
  announce(voice,true)
  if(weekIndex+1<weeklyPages.length)weeklyTimer=setTimeout(()=>weeklyPage(weekIndex+1),5100)
}
let listening='',priorPad=new Set(),saves=[],lastSave='',reel=[],lastReplay,called='',tutorialPause=false
const keyLabel=k=>keyName(binding(config,k))
const keycap=k=>{
  const id=String(k).toLowerCase().replace('space',' ')
  const label=id.length===1||id==='shift'?keyLabel(id):String(k).replace('WASD',['w','a','s','d'].map(keyLabel).join(''))
  return '<kbd>'+label+'</kbd>'
}
const announce=(index,force=false)=>{if(!muted&&config.announcer)booth.call(index,force)}
const btn=(a,title,html,cl='')=>'<button type="button" class="'+cl+'" data-action="'+a+'" aria-label="'+title+'" title="'+title+'">'+html+'</button>'
const tools=()=>(game?.opts.multiplayer?'':btn('help','How to play',icon('controls')+'<span>Controls</span>','help'))+btn('sound',muted?'Enable sound':'Mute sound',icon(muted?'mute':'sound'))+btn('full','Toggle fullscreen',icon('expand'))
const levels=['Rookie','Pro','All-Star']
const exhibition={...savedKits(),away:teams[1],home:teams[46],user:0,level:0,innings:9,time:0}
let opts=exhibition,replay=new Replay(),seasonResult
try{
  const prefs=JSON.parse(localStorage.getItem('slb:options')||'null')
  if(prefs&&teams[prefs.home]&&teams[prefs.away]&&prefs.home!==prefs.away)
    Object.assign(opts,prefs,{home:teams[prefs.home],away:teams[prefs.away]})
}catch{}
let muted=false,entryKey='',introduced=''
const music=createWalkups()
// The intro outlasts transient browser activation. Resume the audio graph
// during the gesture, including a second gesture after iOS interrupts it.
for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>{
  if(muted)return
  music.unlock()
  fieldAudio.unlock()
  if(config.announcer){booth.unlock();fieldMic.unlock()}
  if(game&&!overlay&&game.phase==='ready'&&music.failed)music.play(game.hitter)
},{capture:true})
const clips=Object.fromEntries(['bat','mitt','crowd','cheer','rally','swoosh','slide','organ-0','organ-1','organ-2','organ-3','organ-4','organ-5','seventh-stretch'].map(k=>[k,new Audio(import.meta.env.BASE_URL+'sounds/'+k+'.wav')]))
clips.swoosh.volume=.46;clips.slide.volume=.58
clips.crowd.loop=true;clips.crowd.volume=.36*(config.crowd??100)/100;clips.cheer.volume=.68
const fieldAudio=fieldMixer(clips)
const filmMedia=()=>({view,muted,crowd:(config.crowd??100)/100,booth:!muted&&config.announcer?booth:null})
let currentOrgan=null,lastOrgan=-Infinity,organIndex=0
function stopOrgan(){
  currentOrgan?.pause()
  currentOrgan=null
}
function playOrgan(){
  lastOrgan=performance.now()
  sound('organ-'+(game.teams[1].index+organIndex++)%6)
}
function sound(key,info){
  if(muted)return
  const clip=clips[key]
  if(!clip)return
  if(key==='rally')clip.volume=.77*(config.crowd??100)/100
  if(key.startsWith('organ-')||key==='seventh-stretch'){
    stopOrgan()
    if(!music.volume)return
    currentOrgan=clip
    clip.volume=music.volume*(key==='seventh-stretch'?.78:booth.active?.21:.48)
  }
  if(key==='cheer')clip.volume=(game?.play?.homer||game?.walkoff||game?.phase==='final'?.98:game?.active?.38:.6)*(config.crowd??100)/100
  if(key==='cheer'&&!info)info={x:game?.ball?.[0]??0}
  if(key==='cheer'&&!info&&game?.ball)info={x:game.ball[0]*.66}
  fieldAudio.set(key,info,game?.teams?.[1]?.index??opts.home.index)
  if(key!=='crowd')clip.currentTime=0
  clip.play().catch(()=>{})
}
window.addEventListener('slb-chant',()=>sound('rally'))
let network=ident()
function tuneIn(){
  const station=stationFor(opts,config.station)
  ui.dataset.station=station
  network=ident(station)
  if(game){game.station=station;booth.venue(opts.home)}
}
let view,game,overlay='',loading=0,dirty=-1,loaded=false,hs=0
let reviewing,scene=null,pitchers=[],cut=null,postgame=false,autoCut=false
const interviewed=new WeakSet()
function beginOnlineIntro(){
  scene={type:'online',start:performance.now(),duration:10.2,stage:-1}
  ui.innerHTML='<div class="walkup">'+desk(game,network)+btn('skip','Skip matchup','Skip '+keycap('Space'),'skip')+'</div>'
  if(!muted&&config.announcer)booth.preload([0,1,2].map(i=>deskCue(game,i)))
  updateOnlineIntro(0)
}
function updateOnlineIntro(age){
  const stage=age<3.91?0:age<7.54?1:2
  if(scene.stage!==stage){
    scene.stage=stage
    announce(deskCue(game,stage),true)
  }
}
let interviewTake=Math.floor(Math.random()*12)
let introTake=Math.floor(Math.random()*140)
let rundown=[],chapter=-1,deliveryCalled,lastAtBat,openTime,plan
const anthem=new Audio(import.meta.env.BASE_URL+'sounds/service-1918.wav')
anthem.preload='none';anthem.volume=.83
const jets=new Audio(import.meta.env.BASE_URL+'sounds/broadcast/flyover.wav')
jets.preload='none';jets.volume=.53
function stopCeremony(){anthem.pause();jets.pause()}
let last=performance.now(),lastPaint=0,steps=0
const keys=new Set()
const slot=i=>i===0?'away':'home'
const teamStyle=t=>'--club:'+t.primary+';--second:'+t.secondary
function teamPanel(i){
  const team=opts[slot(i)],mine=opts.user===i
  const preview=teamPreview(team,lineupCards.get(team.id)),pitcher=preview.roster[9]
  const prefix=slot(i)
  return `<section class="club ${mine?'mine':''}" style="${teamStyle(team)}">
    <div class="clubtop"><span>${prefix}</span>
      ${btn('user'+i,'Play as '+prefix,icon(mine?'user':'cpu')+(mine?'You':'Play as '+prefix),'owner')}</div>
    <div class="mark" data-id="${team.id}">
      ${btn('prev'+i,'Previous '+prefix+' team',icon('prev'),'step')}
      ${btn('pick'+i,'Choose '+prefix+' team',logo(team),'markbutton')}
      ${btn('next'+i,'Next '+prefix+' team',icon('next'),'step')}
    </div>
    ${btn('pick'+i,'Choose '+prefix+' team, '+team.state+' '+team.nickname,
      '<span>'+team.state+'</span><strong style="--count:'+team.nickname.length+'">'+team.nickname+icon('down')+'</strong>','clubname')}
    <button data-action="scout" class="starter" aria-label="Compare starters and lineups, ${pitcher.name}">
      <small>${pitcher.throws}HP</small><span>${pitcher.name}</span>${icon('next')}</button>
    <div class="club-actions">
      <button class="edit-card" data-action="lineup-${i}" aria-label="Edit ${prefix} lineup and starting pitcher">
        ${icon('user')}${lineupCards.has(team.id)?'1 · '+preview.roster[0].lastName+' ✓':'Edit lineup'}</button>
    </div>
  </section>`
}
function setting(label,field,values){
  return '<label class="setting"><span>'+label+'</span><select id="'+field+'">'+values.map(([key,value])=>'<option value="'+key+'" '+(opts[field]===key?'selected':'')+'>'+value+'</option>').join('')+'</select>'+icon('down')+'</label>'
}
let parkTimer
let eventTitle='',reelLength=0,reelClips=[]
const isRivalry=o=>rival(o.away.id)===o.home.id
function series(o,winner){
  if(!isRivalry(o)||o.practice||o.franchise)return ''
  const key='slb:rivals:'+ [o.home.id,o.away.id].sort().join('-')
  try{
    const scores=JSON.parse(localStorage.getItem(key)||'{}')
    if(winner){scores[winner.id]=(Number(scores[winner.id])||0)+1;localStorage.setItem(key,JSON.stringify(scores))}
    return 'Rivalry · '+[o.away,o.home].map(t=>t.id+' '+(Number(scores[t.id])||0)).join(' – ')
  }catch{return 'Rivalry game'}
}
let homeScreen
// Play one short bundled cue on entering the hub, never a private upload.
const titleCue=new Audio(import.meta.env.BASE_URL+'walkups/upper-deck.wav')
titleCue.preload='none'
let cueFrame
function titleFade(out=false){
  cancelAnimationFrame(cueFrame)
  if(!out){
    if(muted||!music.volume)return
    titleCue.volume=0;titleCue.currentTime=0
    titleCue.play().catch(()=>{})
  }
  const start=performance.now(),initial=titleCue.volume
  function mix(now){
    const t=Math.max(0,(now-start)/1000)
    titleCue.volume=out?initial*Math.max(0,1-t/.24):music.volume*.6*clamp(t/.32)*clamp((4-t)/.6)
    if(muted||t>=(out?.24:4)){titleCue.pause();return}
    cueFrame=requestAnimationFrame(mix)
  }
  cueFrame=requestAnimationFrame(mix)
}
function leaveHome(){
  if(homeScreen)titleFade(true)
  homeScreen?.close()
  homeScreen=null
}
function mainMenu(first=false){
  stopOrgan()
  lineupCards.clear()
  resetMenu()
  clearTimeout(parkTimer)
  homeScreen=launchMenu(ui,view,opts,saves,first,tools)
  const enter=homeScreen.enter
  homeScreen.enter=()=>{titleFade();enter()}
}
function resetMenu(){
  closeRoom();roomBusy=false;pointerAim=null
  delete ui.dataset.station
  leaveHome()
  opts=exhibition
  scene=null
  booth.stop();fieldMic.stop();saves=availableGames(canResumeFranchise,sound);tutorialPause=false
  music.stop();music.muted=muted
  if(game||view?.models?.size){
    view?.releaseGame()
    lastReplay=lastAtBat=deliveryCalled=null
    reel=[];reelClips=[];replay=new Replay()
  }
  game=null;keys.clear();overlay='';loading=0;dirty=-1
  clips.crowd.pause()
}
function setup(){
  const fromMenu=!!$('.menu'),scroll=$('.menu')?.scrollTop||0
  resetMenu()
  if(heritage!==opts.home.id)heritage=''
  const venue=heritage?classic(opts.home):opts.home
  ui.innerHTML=`<div class="menu${fromMenu?'':' arriving'}">
  <header>${btn('home','Main menu',icon('prev')+' Main menu','menu-back')}<div class="toolbar">${btn('presets','Saved matchups',icon('replay')+'<span>My matchups</span>','help')}${btn('kits','Choose uniforms','Uniforms','choose-uniforms')}${btn('settings','Settings and rosters',icon('settings')+'<span>Settings</span>','help')}${tools()}</div></header>
  <div class="stage">
    <div class="headline"><h1>Team select</h1></div>
    <div class="matchup">
      ${teamPanel(0)}
      <div class="center"><strong>VS</strong>
        <button class="swap match-options" popovertarget="match-tools">Options ${icon('down')}</button>
        <div id="match-tools" popover aria-label="Matchup options">
        ${btn('swap','Swap home and away',icon('swap')+'Swap sides','swap')}
        ${btn('random','Random matchup',icon('shuffle')+'Random','swap')}
        ${btn('rivals','Choose your rival','Rivalry','swap')}
        ${btn('scout','Compare teams, pitchers and ballpark','Scout','swap scout-button')}</div></div>
      ${teamPanel(1)}
    </div>
    <div class="options">
      ${setting('Difficulty','level',levels.map((s,i)=>[i,s]))}
      ${setting('Innings','innings',[1,3,5,7,9].map(i=>[i,i]))}
      ${setting('First pitch','time',times.map((s,i)=>[i,s]))}
      ${btn('start','Play ball','Play ball'+icon('play'),'primary start')}
    </div>
    <div class="venue">${btn('pregame-plan','Weather and playable warmups','Weather & warmups')}<button data-action="tour-1">${icon('pin')} <b>${venue.stadium}</b>${icon('next')}</button> ${classic(opts.home)?btn('classic','Change ballpark era',heritage?'Modern park':'Historic park','era-toggle'):''} <span>·</span> ${opts.home.city}, ${opts.home.state}</div>
  </div></div>`
  clearTimeout(parkTimer)
  $('.menu').scrollTop=scroll
  // Direct room invites skip the main menu, so the first frame needs a park now.
  if(view && !view.park)view.setPark(venue,opts.time)
  else parkTimer=setTimeout(()=>view?.setPark(venue,opts.time),110)
}
function showOverlay(name,markup){
  if(homeScreen)titleFade(true)
  overlay=name;keys.clear();booth.stop();fieldMic.stop();listening=''
  let d=$('dialog')
  if(!d){d=document.createElement('dialog');document.body.append(d)}
  d.className=name
  d.innerHTML='<div class="sheet">'+markup+'</div>'
  if(!d.open)d.showModal()
  d.scrollTop=0
  const heading=d.querySelector('h2')
  if(heading)d.setAttribute('aria-label',heading.textContent)
  else d.removeAttribute('aria-label')
  d.oncancel=e=>{e.preventDefault();closeOverlay()}
  d.onclick=e=>{if(e.target===d)closeOverlay()}
  music.stop()
  clips.crowd.pause()
}
let roomSide,fullPending,roomCode='',roomHost=false,roomBusy=false,inviteBase=''
function openLobby(){
  const away=opts.away,home=opts.home
  showOverlay('multiplayer',`<div class="sheethead"><h2>Online play</h2>${closeButton()}</div>
    <div class="room-teams">${logo(away)}<div><small>${opts.innings} innings · You play ${opts.user?'home':'away'}</small>
      <strong>${away.state} at ${home.state}</strong>${home.stadium}</div>${logo(home)}</div>
    <p>League rosters by default. Pick a team below or bring a friend.</p>
    <div id="room-actions">${hub()}${recovery()?'<button data-net="recover">Rejoin last game</button>':''}${formats((opts.user?home:away).id)}${btn('lobby-host','Host a lobby','Host lobby','primary')}
    <div class="room-join"><label for="lobby-code">Have a code?</label>
      <input id="lobby-code" maxlength="5" placeholder="ABCDE" autocomplete="off" spellcheck="false">
      ${btn('lobby-join','Join lobby','Join lobby')}<button data-net="watch">Watch with code</button></div></div><div id="room-extra"></div>
    <div id="room-wait" hidden><small>Room code</small><strong id="room-code"></strong>${btn('lobby-copy','Copy invite','Copy invite')}</div>
    <p id="lobby-status" role="status"></p><div id="lobby-launch"></div>`)
  directory()
  $('#lobby-code').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lobbyConnect('guest')}}
}
function lobbyConnect(kind){
  const code=$('#lobby-code').value.trim().toUpperCase()
  const {user,level,innings,time}=opts
  if(['guest','watch'].includes(kind)&&!/^[A-HJ-NP-Z2-9]{5}$/.test(code)){
    $('#lobby-status').textContent='Enter the five characters from your friend’s invite.'
    return
  }
  $('#lobby-status').textContent='Connecting…'
  $('#room-actions').hidden=true
  net.ms=null;setPlayer();offline()
  const options={away:opts.away.id,home:opts.home.id,user,level,innings,time,onlineDerby:kind==='derby',
    clock:+$('#net-clock').value,mercy:+$('#net-mercy').value,fullIntro:$('#net-intro').checked&&kind!=='derby'}
  const type=({guest:'join',derby:'host',recover:'resume',ranked:'queue',casual:'queue'})[kind]||kind
  connectLobby({auth,type,options,team:$('#season-club')?.value||(user?opts.home:opts.away).id,ranked:kind==='ranked',code,...(type==='resume'?recovery():{})},roomMessage)
}
function roomMessage(m){
  if(m.type==='record'){remember(m);dirty=-1;return}
  if(m.type==='pong'){
    const sample=Math.max(0,Date.now()-m.at)
    net.ms=net.ms==null?sample:Math.round(net.ms*.65+sample*.35)
    if($('#net-ping'))$('#net-ping').textContent=latency();return}
  if(m.type==='chat'||m.type==='notice')return note((m.type==='chat'?(game?.teams[m.side]?.id||'Player')+' · ':'')+m.message)
  if(m.type==='joined'){roomSide=m.side;roomCode=m.code}
  if(m.type==='queued')return note(m.mode==='ranked'?'Looking within 100 Elo · range expands every 5 seconds':'Finding a casual opponent…')
  if(m.type==='season'&&overlay==='multiplayer'){
    roomCode=m.code
    $('#room-wait').hidden=false;$('#room-code').textContent=m.code
    $('#lobby-status').textContent=''
    $('#room-extra').innerHTML=seasonPanel(m)
    return
  }
  if(m.type==='cup'){
    roomCode=m.code
    $('#room-wait').hidden=false;$('#room-code').textContent=m.code
    $('#lobby-launch').innerHTML=m.full&&m.host?btn('lobby-start','Begin cup','Begin cup','primary'):''
    return note('Cup · '+m.players.length+'/4 · '+m.players.map(p=>p.name).join(' / '))
  }
  if(m.type==='start'){
    leaveHome();hide();clearTimeout(parkTimer)
    const resume=m.resume&&!!game?.opts.multiplayer
    net.spectating=m.side<0;net.result=null
    fullPending=!m.resume&&m.options.fullIntro&&config.presentation!=='Instant'
    if(scene||replay.playing){booth.stop();fieldMic.stop();stopStudy();stopCut(true);reel=[];reelLength=0;replay.playing=false}
    m.deskSeed??=parseInt(roomCode,36)||0
    game=onlineGame(m,sound);opts=game.opts
    roomBusy=true;pointerAim=null;steps=loading=0;dirty=-1;hs=0;scene=null
    keys.clear()
    if(!resume)replay=new Replay()
    else replay.current=null
    postgame=false;seasonResult=undefined
    deliveryCalled=lastAtBat=null;called=entryKey=introduced=''
    pitchers=game.teams.map(t=>t.roster[9].id)
    tuneIn();eventTitle=(m.round|| (m.ranked?'Ranked':opts.onlineDerby?'Derby':'Online game'))+' · '+roomCode
    view.pregame=null;view.setPark(opts.home,opts.time)
    ui.innerHTML='<div class="pregame"><h2>Joining the field…</h2></div>'
    sound('crowd')
    if(fullPending)return
    if(!m.resume&&config.presentation!=='Instant')beginOnlineIntro()
    else sendRoom({type:'ready'})
    return
  }
  if(m.type==='state'){
    if(game?.opts.multiplayer){
      updateGame(game,m)
      if(fullPending){fullPending=false;runPregame()}
      if(scene?.manager&&game.phase!=='change')endScene()
      replay.record(game)
    }
    return
  }
  if(m.type==='status'&&game?.opts.multiplayer){
    if(scene?.type==='online'||loading)return
    const own=m.paused.includes(opts.user)
    roomBusy=m.missing||m.loading||m.paused.length>0
    if(!roomBusy){
      if(overlay==='roomPause')hide()
      dirty=-1;last=performance.now()
    }else{
      const title=m.reconnecting?'Reconnecting…':m.missing?'Waiting for your friend':m.loading?'Loading the ballpark…':own?'Game paused':'Your friend paused'
      showOverlay('roomPause',`<h2>${title}</h2><p>Room ${roomCode}${m.reconnecting?' · Retrying for '+m.retrySeconds+'s':m.missing?' · Holding your spot for 90 seconds':''}</p>
        <div class="actions">${own?btn('lobby-resume','Resume game','Resume','primary'):''}${btn('menu','Leave game','Leave game')}</div>`)
    }
    return
  }
  if((m.type==='ended'||m.type==='error')&&game?.opts.multiplayer){
    if(game.phase==='final')return
    if(loading){stopCeremony();loading=0;view.pregame=null}
    booth.stop();scene=null
    roomBusy=true
    showOverlay('roomPause','<h2>Room closed</h2><p id="room-ended"></p>'+btn('menu','Main menu','Main menu','primary'))
    $('#room-ended').textContent=m.message
    return
  }
  if(overlay!=='multiplayer')return
  const status=$('#lobby-status')
  if(m.type==='joined'){
    inviteBase=m.inviteBase||''
    roomCode=m.code;roomHost=m.side===m.options.user
    $('#room-wait').hidden=false
    $('#room-code').textContent=roomCode
    const {away,home,innings}=m.options
    const club=id=>teams.find(t=>t.id===id)
    $('.room-teams').innerHTML=`${logo(club(away))}<div><small>${innings} innings · You play ${m.side?'home':'away'}</small>
      <strong>${club(away).state} at ${club(home).state}</strong>${club(home).stadium}</div>${logo(club(home))}`
    $('.room-teams + p').hidden=true
  }else if(m.type==='lobby'){
    $('#room-extra').innerHTML=privateMenu(m,roomSide)
    const away=teams.find(t=>t.id===m.options.away),home=teams.find(t=>t.id===m.options.home)
    $('.room-teams').innerHTML=logo(away)+'<div><small>'+home.stadium+'</small><strong>'+away.state+' at '+home.state+'</strong></div>'+logo(home)
    status.textContent=m.full?(roomHost?'Your friend joined. You’re ready to play.':'Waiting for the host to start…'):'Share the code with your friend on the same server.'
    $('#lobby-launch').innerHTML=m.full&&roomHost?btn('lobby-start','Start multiplayer game','Start game','primary'):''
  }else if(m.type==='error'||m.type==='ended'){
    openLobby();$('#lobby-status').textContent=m.message
  }
}
function roomPause(){
  if(net.spectating)return showOverlay('roomPause',btn('close','Keep watching','Keep watching')+btn('menu','Main menu','Leave game'))
  if(game?.phase==='final')return
  keys.clear();holdKeys(keys);sendRoom({type:'pause',value:true})
}
async function copyInvite(){
  const url=new URL(inviteBase||location.href)
  url.search='';url.hash=''
  url.searchParams.set('room',roomCode)
  const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname)
  const invite=local?roomCode:url.href
  const status=$('#lobby-status')
  try{
    await navigator.clipboard.writeText(invite)
    status.textContent=local?'Code copied. Other devices need the server’s network address.':'Invite link copied.'
  }catch{status.textContent=invite}
}
function hide(){
  if(overlay==='library')closeLibrary()
  if(overlay==='weekly'){clearTimeout(weeklyTimer);booth.stop()}
  $('dialog')?.close()
  overlay='';last=performance.now()
  if(game&&game.phase!=='final')sound('crowd')
}
function closeOverlay(){
  if(overlay==='multiplayer'){offline();closeRoom()}
  if(overlay==='roomPause'&&net.spectating)return hide()
  if(overlay==='roomPause')return sendRoom({type:'pause',value:false})
  if(game?.opts.multiplayer)return hide()
  if(overlay==='lesson'||overlay==='round'||overlay==='round derby-draw'){hide();mainMenu();return}
  if(['helpSheet','playSettings','dugout','boxscore','videoBoard'].includes(overlay)&&game&&game.phase!=='final'){pause();return}
  hide()
}
const closeButton=()=>btn('close','Close',icon('close'),'close')
const competitions=eventsUI({show:showOverlay,btn,close:closeButton,start,exhibition,
  home:()=>{hide();if(!homeScreen)mainMenu()},tour:(club,back)=>{
    leaveHome();hide();clearTimeout(parkTimer);overlay='tour'
    openTour(ui,view,club,exhibition.time,back)
  }})
const special=showcaseUI({show:showOverlay,btn,close:closeButton,start,exhibition,menu:()=>{hide();if(!homeScreen)mainMenu()}})
function picker(i){
  const current=opts[slot(i)],other=opts[slot(1-i)],library=readLibrary()
  const clubs=teams.map(t=>teamPreview(t,lineupCards.get(t.id)))
  let group='all'
  showOverlay('picker',`<div class="sheethead"><h2>Select ${slot(i)} team</h2>${closeButton()}</div>
  <div class="find-club"><label class="search">${icon('search')}<input id="search" type="search" aria-label="Find team" placeholder="State, club, park or starter" autocomplete="off"></label>
  <select id="club-sort" aria-label="Sort teams"><option value="-1">State A–Z</option>${['Contact','Power','Starter arm','Speed','Fielding'].map((k,j)=>'<option value="'+j+'">'+k+' ↓</option>').join('')}</select></div>
  <div class="menu-tabs">${['All','Favorites','Recent'].map(label=>'<button data-group="'+label.toLowerCase()+'">'+label+'</button>').join('')}<span role="status"></span></div>
  <div class="choices"></div>`)
  const root=$('.picker .sheet'),grid=root.querySelector('.choices'),count=root.querySelector('[role="status"]')
  function filter(){
    const key=+$('#club-sort').value
    const choices=filterClubs(choiceList(clubs,$('#search').value,key),group,library,key>=0)
    for(const tab of root.querySelectorAll('[data-group]'))tab.setAttribute('aria-pressed',tab.dataset.group===group)
    count.textContent=choices.length+(choices.length===1?' club':' clubs')
    grid.innerHTML=choices.map(t=>`<div class="club-entry"><button class="choice ${t.id===current.id?'current':''}" style="${teamStyle(t)}" data-action="team${i}-${t.index}" ${t.id===other.id?'disabled':''}>
      ${logo(t)}<span><b>${t.state} ${t.nickname}</b><small>${t.city} · ${t.stadium}</small><small>${t.id===other.id?'Opponent':t.roster[9].throws+'HP · '+t.roster[9].name}</small></span>
      </button>${pinButton(t,library)}</div>`).join('')||
      '<p>'+(!$('#search').value&&group==='favorites'?'Star a club in All to keep it here.':!$('#search').value&&group==='recent'?'Start an exhibition to see recent clubs here.':'No matching clubs.')+'</p>'
    grid.scrollTop=0
  }
  root.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.dataset.group){group=button.dataset.group;filter()}
    if(button.dataset.pin){
      if(!togglePin(button,library))count.textContent='Storage unavailable'
      else if(group==='favorites'){filter();root.querySelector('[data-group=favorites]').focus()}
    }
  }
  $('#search').oninput=$('#club-sort').onchange=filter
  resultKeys($('#search'),root,'.choice:enabled')
  filter();$('#search').focus()
}
function quickFind(){
  openFinder(showOverlay,closeButton(),homeScreen.modes,(action,club)=>{
    hide()
    if(!club)return homeScreen.launch(action)
    if(action==='park')return tourClub(club,mainMenu)
    if(action==='guide'){
      leaveHome()
      overlay='club-guide'
      return openClubGuide(ui,club,mainMenu,'club')
    }
    if(exhibition.away.id===club.id)exhibition.away=exhibition.home
    Object.assign(exhibition,{home:club,user:1})
    heritage=''
    setup()
  })
}
function tourClub(club,back){
  leaveHome()
  hide();clearTimeout(parkTimer);overlay='tour'
  return openTour(ui,view,club,opts.time,back,0,(team,time)=>{
    heritage=hostPark(exhibition,team,time)
    setup()
  })
}
function help(){
  showOverlay('helpSheet',`<div class="sheethead"><h2>How to play</h2>${closeButton()}</div>
  <div class="actions">${btn('options','Gameplay settings','Graphics, sound & controls','primary')}${!game?btn('training','Practice','Practice & tutorial'):''}</div>
  <div class="guide">
  <section><h3>Batting</h3><p>The pitcher starts automatically. Press ${keycap('Space')} to swing as the ball approaches the plate. Use ${keycap('X')} for power or ${keycap('B')} to bunt. Press ${keycap('C')} early in a swing to check it. A foul bunt with two strikes is an out.</p>
  <p>Move the mouse over the strike zone or use ${keycap('WASD')} to aim. On Rookie, the white ring shows where the ball will cross. Swing when it turns green. Take a pitch by letting it pass.</p></section>
  <section><h3>Pitching</h3><p>${keycap('1–4')} Choose a pitch. The camera follows your throwing arm. Place the target with the mouse or ${keycap('WASD')}. Press ${keycap('Space')} to start the meter. Press again in the green band for an accurate pitch. If a pitch hits a batter who takes it, they get first base.</p>
  <p>With a runner leading off, press ${keycap('K')} to attempt a pickoff. Before the meter, ${keycap('F')} cycles defensive alignments. Pitchers lose velocity and control as energy drops. Each team has two challenges per game, including overturned calls. CPU hitters can challenge close strikes. Open ${keycap('T')} between pitches to make a substitution.</p></section>
  <section><h3>Fielding</h3><p>Rookie chases automatically. Move the marked fielder with ${keycap('WASD')} or hold ${keycap('Space')} to chase the white circle. ${keycap('Shift')} dives and ${keycap('Q')} switches defenders.</p>
  <p>Queue a throw at any time with ${keycap('1')} first, ${keycap('2')} second, ${keycap('3')} third, or ${keycap('4')} home. Press ${keycap('J')} to jump at the wall. Use ${keycap('C')} to cycle Auto, Direct and Cutoff before a throw from the outfield. Press ${keycap('E')} to turn two from second to first. ${keycap('Z')} cancels a queued throw. A new base overrides the queue.</p></section>
  <section><h3>Running</h3><p>Runners start toward the next base on contact. ${keycap('W')} advances from a bag. Hold it to round the next bag or release it to stop there. ${keycap('S')} stops at the next bag, and ${keycap('A')} sends them back when allowed.</p>
  <p>${keycap('Q')} cycles runners. Press ${keycap('F')} to switch between the runner camera and the overhead field view. Click a runner card to select one player. Click it again to control everyone. After a catch, runners touch their base before advancing. Choose ${keycap('X')} headfirst, ${keycap('B')} hook or ${keycap('D')} feet first for a slide. With first and second occupied, ${keycap('D')} arms a double steal before the pitch. Adjust the lead with ${keycap('Z')} and ${keycap('C')}. Before release, ${keycap('E')} toggles a steal of second or third when open.</p></section>
  </div>
  <p class="foot">Arrow keys also move. Click the field to use Space. ${keycap('R')} replays the last pitch between plays. ${keycap('Esc')} pauses for the line score and substitutions.</p>
  ${btn('close','Got it','Got it','primary')}`)
  switchPanels($('.helpSheet .guide'),['Batting','Pitching','Fielding','Running'],game&&!game.hitting?1:0)
}
let settingsPanel=0
function options(){
  showOverlay('playSettings',`<div class="sheethead"><h2>Game settings</h2>${closeButton()}</div>
    ${controlsMarkup(config,music.volume)}<div class="actions">${btn('close','Done','Done','primary')}</div>`)
  switchPanels($('.play-options'),['Broadcast','Audio','Accessibility','Controls'],settingsPanel,n=>{settingsPanel=n;listening=''})
}
function training(){
  showOverlay('training',`<div class="sheethead"><h2>Practice field</h2>${closeButton()}</div>
    <p>${opts[slot(opts.user)].state} · ${opts.home.stadium} · Unlimited pitches</p>
    <div class="reserves">
      ${btn('learn-0','Start guided tutorial','<strong>Guided tutorial</strong><span>Bat, run, pitch and field in four drills</span>','reserve')}
      ${btn('practice-bat','Batting practice','<strong>Batting practice</strong><span>Track timing and hits against the CPU</span>','reserve')}
      ${btn('practice-pitch','Pitching practice','<strong>Pitching practice</strong><span>Try the full repertoire with fresh arms</span>','reserve')}
    </div><p>Practice uses your selected clubs and leaves saved games intact.</p>`)
}
function lessonPrompt(completed){
  const i=opts.lesson,lesson=lessons[i],ok=completed&&lesson.success(game)
  tutorialPause=completed
  const step=ok?i+1:i
  const instruction=lesson.tip.replace(' W ',' '+keyLabel('w')+' ').replace(' 1.', ' '+keyLabel('1')+'.')
  showOverlay('lesson',`<div class="sheethead"><h2>${i+1} / 4 · ${lesson.name}</h2>${closeButton()}</div>
    <p>${completed?(ok?'Nicely done! ':'Try again. ')+game.msg+' · '+game.detail:instruction}</p>
    <div class="actions">${completed?step===4?btn('menu','Finish tutorial','Finish tutorial','primary'):
      btn('learn-'+step,ok?'Next lesson':'Repeat drill',ok?'Next drill':'Try again','primary'):
      btn('go-drill','Start drill','Start drill','primary')}
    ${btn('menu','Leave practice','Leave practice')}</div>`)
}
function chooseSave(){
  saves=availableGames(canResumeFranchise,sound)
  showOverlay('resume-list',`<div class="sheethead"><h2>Resume game</h2>${closeButton()}</div>
    ${saves.map((g,i)=>`<button class="resume-slot" data-action="load-${i}">
      <span>${g.opts.franchise?'Legacy season · Slot '+(g.opts.franchiseSlot+1):'Exhibition'} · ${g.opts.home.stadium} ${icon('next')}</span>
      ${scoreRibbon(g)}</button>`).join('')||'<p>No pending games</p>'}`)
}
function boxScore(){
  showOverlay('boxscore','<div class="sheethead"><h2>Box score</h2>'+closeButton()+'</div>'+lineScore()+'<div class="stat-pages"></div>')
  boxTables(game,$('.stat-pages'))
}
function handleFeature(a){
  if(a==='pregame-plan'){
    showOverlay('confirm','<div class="sheethead"><h2>Pregame</h2>'+closeButton()+'</div>'+
      '<label>Forecast <select id="forecast">'+[['auto','Local forecast'],['clear','Clear skies'],['showers','Passing showers'],['gusts','Gusty winds']].map(([v,title])=>'<option value="'+v+'" '+(exhibition.weather===v?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'+
      '<p>Rain affects grip and traction. Gusts change fly-ball carry. Retractable roofs can close during showers.</p>'+
      '<h3>Six warmup pitches</h3><p>Practice with your lineup before first pitch. Warmups do not affect game stats.</p><div class="actions">'+btn('pregame-bat','Warm up at bat','Batting')+btn('pregame-pitch','Warm up on the mound','Pitching')+btn('close','Keep settings','Done')+'</div>')
    $('#forecast').onchange=e=>{exhibition.weather=e.target.value}
    return true
  }
  if(a==='pregame-bat'||a==='pregame-pitch'){
    start({...exhibition,home:heritage===exhibition.home.id?classic(exhibition.home):exhibition.home,practice:a.slice(8),warmup:true})
    return true
  }
  if(a==='take-field'){hide();beginExhibition();return true}
  if(a.startsWith('takeover-')&&opts.universe&&opts.watching&&game.phase==='ready'){
    game.opts.user=opts.user=a==='takeover-home'?1:0
    game.opts.watching=opts.watching=false
    game.positionDefense();game.aim=[0,0];game.revision++
    keys.clear();hide();return true
  }
  if(a==='edit-defense'&&game&&!game.hitting&&game.phase==='ready'&&!opts.multiplayer){
    const select=alignments.map((name,i)=>'<option value="'+i+'" '+(i===game.alignment?'selected':'')+'>'+name+'</option>').join('')
    const rows=names.slice(2).map((name,j)=>{
      const i=j+2,max=i>=6?9:4
      const boxes=['lateral','depth'].map((axis,k)=>'<input type="number" aria-label="'+name+' '+axis+'" min="-'+max+'" max="'+max+'" value="'+(game.shading?.[i]?.[k]||0)+'" id="shade-'+i+'-'+k+'">')
      return '<label>'+name+'</label>'+boxes.join('')
    })
    showOverlay('confirm','<div class="sheethead"><h2>Defensive positioning</h2>'+closeButton()+'</div><label>Alignment <select id="alignment">'+select+'</select></label>'+
      '<p>Offsets in meters from the preset. Positive moves right toward first base or deeper into the field. F cycles presets and clears offsets.</p>'+
      '<div class="def-grid"><b>Position</b><b>Right</b><b>Deep</b>'+rows.join('')+'</div><div class="actions">'+btn('set-defense','Apply alignment','Apply','primary')+btn('clear-defense','Reset defense','Reset')+'</div>')
    return true
  }
  if(a==='set-defense'||a==='clear-defense'){
    const shading={}
    if(a==='set-defense')for(let i=2;i<=8;i++)shading[i]=[0,1].map(k=>+$('#shade-'+i+'-'+k).value)
    game.setDefense(a==='set-defense'?+$('#alignment').value:0,shading)
    dirty=-1;hide();return true
  }
  if(a==='loop-mark'&&replay.playing){
    const label=replay.markLoop()
    const control=$('[data-action=loop-mark]')
    control.textContent=label;control.title=label;control.setAttribute('aria-label',label)
    $('[data-action=toggle-replay]').textContent=replay.paused?'Play':'Pause'
    return true
  }
  if(a==='ev-classic')return special.handle('career')
  if(a==='career')return competitions.handle('ev-path')
  if(competitions.handle(a)||special.handle(a))return true
  if(a==='multiplayer'){openLobby()}
  else if(a==='lobby-host'||a==='lobby-join')lobbyConnect(a==='lobby-host'?'host':'guest')
  else if(a==='lobby-start')sendRoom({type:'start'})
  else if(a==='lobby-copy')copyInvite()
  else if(a==='lobby-resume')sendRoom({type:'pause',value:false})
  else if(a==='rivals'){
    const club=opts[slot(opts.user)]
    opts[slot(1-opts.user)]=teams.find(t=>t.id===rival(club.id))
    setup()
  }else if(a==='press-room'){
    document.getElementById('final-tools')?.hidePopover?.()
    const dialog=broadcastFilm('SLN · Postgame press conference',pressConference(game,starOfGame(game)),filmMedia())
    if(dialog){
      overlay='press-room'
      dialog.addEventListener('close',()=>{
        if(overlay==='press-room'){
          overlay=null
          view.setPark(game.opts.home,game.opts.time)
        }
      },{once:true})
    }
  }else if(a==='interview')beginInterview()
  else if(a==='training')training()
  else if(a==='options')options()
  else if(a==='reset-keys'){config.bindings={};persist(config);options()}
  else if(a==='continue')chooseSave()
  else if(a.startsWith('load-')){const g=saves[+a.slice(5)];if(g)start(g.opts,g)}
  else if(a==='save-game'){
    if(saveGame(game)){hide();mainMenu()}
    else showOverlay('confirm','<h2>Couldn’t save this game</h2><p>Browser storage may be full. Your game is still open.</p>'+btn('pause','Back to game','Back to game','primary'))
  }
  else if(a==='abandon'){discardGame(game);if(opts.universe)openWorld();else if(opts.franchise)clubhouse();else{hide();mainMenu()}}
  else if(a.startsWith('practice-'))start({...exhibition,practice:a.slice(9)})
  else if(a.startsWith('learn-')){
    const lesson=+a.slice(6)
    start({...exhibition,tutorial:true,lesson,practice:lessons[lesson].side?'pitch':'bat',level:0})
  }
  else if(a==='go-drill'){hide();last=performance.now();dirty=-1;refresh()}
  else if(a==='box')boxScore()
  else if(a==='player-reel'){
    const ids=[...new Set(replay.highlights.flatMap(c=>(c.participants||[]).map(o=>o.id)))]
    const id=ids[Number($('#reel-player')?.value)]
    const picks=replay.highlights.filter(c=>c.participants?.some(o=>o.id===id))
    if(picks.length)startReplay(true,picks)
  }
  else if(a==='reel')startReplay(true)
  else if(a==='toggle-replay'){
    if(replay.reviewSide){reviewAction(replay,'tag',ui);return true}
    if(replay.paused&&replay.time>=replay.saved.duration)replay.seek(0)
    replay.paused=!replay.paused
    $('[data-action="toggle-replay"]').textContent=replay.paused?'Play':'Pause'
  }else if(a==='next-frame'||a==='prev-frame'){
    if(replay.reviewSide)reviewAction(replay,'tag',ui)
    replay.paused=true
    replay.seek(replay.time+(a==='next-frame'?1:-1)/60)
    $('[data-action="toggle-replay"]').textContent='Play'
  }else return false
  return true
}
function openWorld(){
  resetMenu();hide();clearTimeout(parkTimer);overlay='universe'
  universe(ui,{audio:filmMedia(),exit:()=>mainMenu(),play:match=>start({...exhibition,...match}),tour:(club,angle,city)=>{
    overlay='tour'
    openTour(ui,view,club,angle===13&&city?.(club.index)?.lit?2:opts.time,openWorld,angle,null,city)
  }})
}
function clubhouse(){
  leaveHome()
  music.stop()
  clearTimeout(parkTimer)
  game=null;hide();keys.clear();loading=0;clips.crowd.pause()
  opts=exhibition
  openFranchise(ui,{settings:opts,onExit:mainMenu,onPlay:match=>{
    const pending=availableGames(canResumeFranchise,sound).find(g=>g.opts.franchise&&g.opts.fixtureId===match.fixtureId&&g.opts.franchiseSlot===match.franchiseSlot)
    if(pending)start(pending.opts,pending)
    else start(match)
  }})
}
function beginExhibition(){
  if(!saves.some(g=>!g.opts.franchise))return start()
  showOverlay('confirm','<h2>Replace saved exhibition?</h2><p>Playing a new matchup will replace your unfinished exhibition when the first pitch is ready.</p><div class="actions">'+btn('continue','Resume game','Resume')+btn('replace-game','Start new game','New game','primary')+'</div>')
}
function start(match=exhibition,resume=null){
  leaveHome()
  scene=null;booth.stop();fieldMic.stop();called='';lastSave='';tutorialPause=false
  reel=[];lastReplay=null;postgame=false;autoCut=false
  if(!loaded)return
  entryKey=introduced='';music.unlock();music.stop();music.muted=muted
  opts={...(!resume?savedKits():{}),...match,adaptive:config.adaptive};replay=new Replay();seasonResult=undefined;steps=0
  hide();clearTimeout(parkTimer);keys.clear()
  if(!opts.stretchDemo&&!opts.mode&&!opts.universe&&!opts.franchise&&!opts.practice&&!resume)try{localStorage.setItem('slb:options',JSON.stringify({...opts,away:opts.away.index,home:opts.home.index}))}catch{}
  if(!resume&&match===exhibition){
    rememberClubs(opts)
    rememberMatch(opts,heritage===opts.home.id,lineupCards)
  }
  if(!resume&&match===exhibition&&heritage===opts.home.id)opts.home=classic(opts.home)
  game=resume||new Game(opts,sound,match===exhibition||opts.warmup?lineupCards:undefined)
  opts=game.opts
  if(opts.universe)startInning(game)
  else prepareHistory(game)
  game.rivalry=!opts.weekend&&isRivalry(opts)
  tuneIn()
  eventTitle=opts.weekend?.title||telecast(opts)
  reelLength=0
  pitchers=game.teams.map(team=>team.roster[9].id)
  if(resume){
    dirty=-1;loading=0;view.setPark(opts.home,opts.time)
    refresh();view.render(game,game.time,0);pause();return
  }
  if(import.meta.env.DEV&&opts.stretchDemo){
    loading=0;dirty=-1;last=performance.now()
    view.setPark(opts.home,opts.time)
    game.inning=7;game.outs=2;game.strikes=2;game.delayed=true
    for(const [side,line] of game.score.entries()){
      line.byInning=Array(6).fill(0)
      line.order=side?18:20
    }
    if(opts.stretchDemo==='song'){
      game.half=1;game.strikes=game.outs=0
      game.score[0].byInning.push(0)
      game.score[0].order++
      game.positionDefense();game.set('change')
    }else game.prepare()
    sound('crowd');refresh();return
  }
  runPregame()
}
function runPregame(){
  deskStage=-1;chapter=-1;rundown=[];lastAtBat=deliveryCalled=null
  if(!muted&&config.announcer){
    if(!opts.practice&&config.presentation==='Full')booth.preload([0,1,2].map(i=>deskCue(game,i)))
    booth.preload([...playerCall(game.hitter,'batter'),...playerCall(game.offense.roster[1],'batter',1)])
  }
  dirty=-1;loading=.001;sound('crowd')
  const lineup=t=>`<div class="lineup" style="${teamStyle(t)}">${logo(t)}<h2>${t.state} ${t.nickname}</h2>
    <span>Starting pitcher</span><strong>${t.roster[9].name}</strong>
    <ol>${t.roster.slice(0,9).map((r,i)=>'<li><b>#'+r.number+'</b><span>'+positionAt(t,i)+'</span>'+r.name+'</li>').join('')}</ol></div>`
  ui.innerHTML=`<div class="pregame walkup${opts.championship?' finals':''}" style="${teamStyle(opts.home)}">
     ${openingGraphic(eventTitle,network,game)}<div class="lineups">${lineup(game.teams[0])}<i>VS</i>${lineup(game.teams[1])}</div>
     <h3>${opts.playoffTitle||series(opts)||opts.home.stadium}</h3><span>${opts.home.city}, ${opts.home.state} · ${opts.innings} inning${opts.innings===1?'':'s'} · ${times[opts.time]}</span>
     <div class="progress" role="progressbar" aria-label="Pregame" aria-valuemin="0" aria-valuemax="100"><b></b></div>${btn('skip','Skip intro','Skip intro '+keycap('Space'),'skip')}
     <div class="venue-intro">${logo(opts.home)}<div><small>${opts.home.city} · ${opts.home.state}</small><h2>${opts.home.stadium}</h2><strong>${opts.away.id} at ${opts.home.id}</strong></div></div>
    </div>`
  view.setPark(opts.home,opts.time)
  openTime=performance.now()
  if(opts.weekend||game.path?.role==='closer')return resumeFromIntro()
  if(!opts.practice){
    view.park.userData.animate(0,0,game,view.economy)
    introTake+=7
    plan=planFor(game,config.presentation,introTake,opening(opts,view.park.userData.cover,isRivalry(opts),introTake,game,ui.dataset.station))
    const earlier=rematch(game)
    const topic=plan.calls.find(([at])=>Math.abs(at-18.84)<.1)
    if(earlier&&topic)topic[1]=[earlier]
    if(!plan.duration)return resumeFromIntro()
    view.pregame=frameAt(plan,0)
    rundown=plan.calls.slice()
    if(plan.segments.length>1){
      deskStage=0
      openTime+=10200
      $('.walkup').classList.add('flyover')
      $('.walkup').insertAdjacentHTML('beforeend',desk(game,network))
      $('.walkup').insertAdjacentHTML('beforeend',btn('chapter','Next pregame scene','Next scene '+keycap('N'),'skip advance-scene'))
      for(const clip of [anthem,jets]){
        clip.preload='auto'
        if(!muted){clip.muted=true;clip.play().then(()=>{if(clip.muted)clip.pause()}).catch(()=>{})}
      }
    }
    if(!muted&&config.announcer){
      if(deskStage===0){
        booth.preload([deskCue(game,1),'studio-1',...rundown[0][1]])
        announce(deskCue(game,0),true)
      }else booth.call(rundown.shift()[1],true)
      booth.preload([0,...rundown.flatMap(row=>row[1])])
    }
  }
  if(opts.practice){
    resumeFromIntro()
    if(opts.tutorial){feedLesson(game);lessonPrompt(false)}
  }
}
function lineScore(){
  const cols=Math.max(game.inning,opts.innings)
  const row=(s,i)=>'<tr><th>'+game.teams[i].id+'</th>'+Array.from({length:cols},(_,n)=>'<td>'+(s.byInning[n]??'–')+'</td>').join('')+'<th>'+s.runs+'</th><td>'+s.hits+'</td><td>'+s.errors+'</td></tr>'
  return '<div class="scroll"><table><thead><tr><th>Club</th>'+Array.from({length:cols},(_,n)=>'<td>'+(n+1)+'</td>').join('')+'<th>R</th><th>H</th><th>E</th></tr></thead><tbody>'+game.score.map(row).join('')+'</tbody></table></div>'
}
function pause(){
  if(game?.opts.multiplayer)return roomPause()
  if(!game||loading||scene||game.phase==='final')return
  stopOrgan()
  showOverlay('paused',`<div class="sheethead"><h2>Game paused</h2>${closeButton()}</div>
    <div class="break-layout">
      <section class="break-info">
        ${scoreRibbon(game)}
        <div class="break-park">${icon('pin')}${opts.home.stadium}</div>
        ${gameSummary(game,view.park.userData,times[opts.time])}${lineScore()}
        ${game.atBats?.length?`<div class="plays"><h3>Recent at-bats</h3>${game.atBats.slice(0,5).map(e=>'<p>'+e.inning+' · '+e.name+'<b>'+e.what+(e.runs?' · '+e.runs+' R':'')+'</b></p>').join('')}</div>`:''}
      </section>
      <nav class="break-controls" aria-label="Game controls">
        ${btn('close','Resume game',icon('play')+'Resume','primary')}
        ${opts.watching?'':'<label class="pause-level">Difficulty<select id="live-difficulty">'+levels.map((name,i)=>'<option value="'+i+'" '+(i===Number(game.opts.level)?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'}
        ${opts.watching&&opts.universe&&game.phase==='ready'?btn('takeover-away','Take control of away club','Play away')+btn('takeover-home','Take control of home club','Play home'):''}
        ${opts.warmup?btn('take-field','End warmup and start game','Play ball'):''}
        ${game.canSub&&!game.hitting?btn('edit-defense','Set individual fielding positions','Position defense'):''}
        ${opts.watching?'<label class="pause-level">Watch speed<select id="watch-speed">'+[1,2,4].map(i=>'<option value="'+i+'" '+(i===(opts.watchSpeed||1)?'selected':'')+'>'+i+'×</option>').join('')+'</select></label>':''}
        ${game.canSub?btn('dugout','Substitutions',icon('swap')+'Substitutions'):''}${replayButton()}
        ${btn('box','View box score',icon('ball')+'Box score')}
        ${btn('options','Gameplay options',icon('settings')+'Game settings')}
        <details class="pause-more"><summary>More</summary>
          ${btn('big-board','View stadium scoreboard and scouting charts',icon('cpu')+'Scoreboard & charts')}
          <div class="pause-tools">${tools()}</div>
        </details>
        ${!opts.mode&&!opts.universe&&!opts.practice?btn('save-game','Save and leave','Save & leave'):''}${btn('end','End game','End game')}
      </nav>
    </div>`)
  $('.break-controls .primary').focus({preventScroll:true})
  const pair=document.querySelectorAll('.pause-pair>div')
  portrait(pair[0],game.offense,game.hitter,!!game.half)
  portrait(pair[1],game.defense,game.pitcher,!game.half)
}
function beginScene(type){
  const relief=type==='reliefEntry'
  const club=relief?game.defense:game.teams[Number(game.runs[1]>game.runs[0])]
  keys.clear();steps=0
  if(!relief){
    if(game.walkoff)game.cupWalkoff=walkoffMoment(game)
    else game.cupDefense=defensiveMoment(game)
  }
  scene={type,start:performance.now(),duration:relief?11.55:(game.cupWalkoff??game.cupDefense).duration}
  if(relief){
    booth.stop();fieldMic.stop()
    music.entrance(game.pitcher)
    announce(playerCall(game.pitcher,'relief'),true)
  }else sound('crowd')
  ui.innerHTML=`<div class="pregame entrance" style="${teamStyle(club)}">
    <div class="venue-intro">${logo(club)}<div><small>${relief?'Pitching change':'State League champions'}</small>
    <h2>${relief?game.pitcher.name:club.state+' '+club.nickname}</h2>
    <strong>${relief?'#'+game.pitcher.number+' · '+game.pitcher.throws+'HP':game.runs.join(' – ')}</strong></div></div>
    ${btn('skip','Skip entrance','Skip '+keycap('Space'),'skip')}</div>`
}
function beginDugout(data){
  interviewed.add(game)
  const club=game.teams[data.side]
  keys.clear();music.stop();booth.stop();fieldMic.stop();steps=0
  scene={type:'interview',start:performance.now(),...data,index:-1}
  if(!muted&&config.announcer)booth.preload(data.lines.map(row=>row[1]))
  clips.crowd.volume=.11*(config.crowd??100)/100
  ui.innerHTML=`<div class="pregame field-interview" style="${teamStyle(club)}">
    <div class="field-tag">${network} Dugout live · ${game.label}</div>
    ${btn('skip','Skip manager interview','Skip '+keycap('Space'),'skip')}
    <div class="field-strap">${logo(club)}<div><small>${club.nickname} · Manager</small>
      <h2>${club.manager}</h2><strong>${game.teams[0].id} ${game.runs[0]} &nbsp; / &nbsp; ${club.id} ${game.runs[1]}</strong></div></div>
    <div class="field-caption" aria-live="polite"></div></div>`
}
function ballparkBreak(type){
  const stretch=type==='stretch'
  const club=game.teams[stretch?1:Number(game.runs[1]>game.runs[0])]
  keys.clear();steps=0;music.stop();booth.stop();fieldMic.stop();stopOrgan()
  scene={type,start:performance.now(),duration:stretch?38:10.6}
  clips.crowd.volume=(stretch?.23:.38)*(config.crowd??100)/100
  sound('crowd')
  if(stretch){
    view.park.userData.rally()
    sound('seventh-stretch')
  }
  ui.innerHTML=`<div class="pregame field-interview" style="${teamStyle(club)}">
    <div class="field-tag">${network} ${stretch?'Seventh-inning stretch':'Final · '+club.nickname+' win'}</div>
    ${btn('skip',stretch?'Skip stretch':'Skip handshakes','Skip '+keycap('Space'),'skip')}
    </div>`
}
function beginInterview(){
  const data=interview(game,interviewTake++%12)
  const club=game.teams[data.side]
  keys.clear();steps=0;music.stop();booth.stop();fieldMic.stop()
  scene={type:'interview',start:performance.now(),...data,index:-1}
  if(!muted&&config.announcer)booth.preload(data.lines.map(line=>line[1]))
  clips.crowd.volume=.14*(config.crowd??100)/100;sound('crowd')
  ui.innerHTML=`<div class="pregame field-interview" style="${teamStyle(club)}">
    <div class="field-tag">${network} On the field</div>
    ${btn('skip','Skip interview','Skip '+keycap('Space'),'skip')}
    <div class="field-strap">${logo(club)}<div><small>Player of the game · ${club.nickname}</small>
      <h2>${data.player.name}</h2><strong>${data.summary}</strong></div></div>
    <div class="field-caption" aria-live="polite"></div>
  </div>`
}
function updateInterview(age){
  const i=scene.lines.findLastIndex(row=>row[0]<=age)
  if(i<0||i===scene.index)return
  // Allow a slow first decode to finish before the next speaker starts.
  if(i>0&&i===scene.index+1&&booth.active&&age-scene.lines[i][0]<.6){
    const drift=Math.min(.6-(scene.slip||0),Math.max(0,age-scene.lines[i][0]+.025))
    if(drift>0){
      for(let j=i;j<scene.lines.length;j++)scene.lines[j][0]+=drift
      scene.duration+=drift;scene.slip=(scene.slip||0)+drift
      return
    }
  }
  scene.index=i
  const [at,key,caption]=scene.lines[i]
  if(age-at<.8)announce(key,true)
  const text=$('.field-caption')
  text.textContent=caption
  text.classList.toggle('answer',i===(scene.manager?1:2))
}
function endScene(){
  if(!scene)return
  const {type,manager}=scene
  booth.stop();fieldMic.stop()
  if(type==='online'){
    scene=null;dirty=-1
    ui.innerHTML='<div class="pregame"><h2>Waiting for your friend…</h2></div>'
    sendRoom({type:'ready'})
    return
  }
  if(type==='handshakes')return opts.championship?beginScene('ceremony'):beginInterview()
  if(type==='stretch')stopOrgan()
  if(manager||type==='stretch'){
    scene=null;keys.clear();last=performance.now();dirty=-1
    if(!opts.multiplayer)game.prepare();refresh();return
  }
  if(type==='ceremony')return beginInterview()
  if(type==='interview')clips.crowd.pause()
  else {game.age=0;music.fadeOut(310)}
  scene=null;keys.clear();last=performance.now();dirty=-1
  if(type==='interview'&&postgame){
    postgame=false
    if(config.autoReplay&&replay.highlights.length)return startReplay(true)
  }
  refresh()
}
const finalPhotos=new WeakMap()
function openFinalPhoto(g){
  const photo=finalPhotos.get(g)||winnerPhoto(g)
  if(!photo)return
  finalPhotos.set(g,photo)
  showOverlay('winning-team','<div class="sheethead"><h2>Winning lineup</h2>'+closeButton()+'</div>'+
    '<div class="lineup-photo"></div><small>Includes your local player appearances. This file stays on this device until you share it.</small>'+
    '<div class="actions">'+btn('download-photo','Save lineup with final score','Save photo and score','primary')+'</div>')
  $('.lineup-photo').append(photo)
}
function saveFinal(g,photo){
  const canvas=document.createElement('canvas')
  canvas.width=1200;canvas.height=630+(photo?.height||0)
  const c=canvas.getContext('2d')
  if(photo){c.drawImage(photo,0,0);c.translate(0,photo.height)}
  c.fillStyle='#061526';c.fillRect(0,0,1200,630)
  const line=(text,x,y,size,width,color='#fff')=>{
    c.fillStyle=color;c.font='italic 900 '+size+'px "Barlow Condensed",sans-serif'
    c.fillText(text,x,y,width)
  }
  line('STATE LEAGUE   /   FINAL   ·   '+g.inning+' INNINGS',62,85,50,1060,'#ffd577')
  g.teams.forEach((team,i)=>{
    const top=124+150*i
    c.fillStyle=team.primary;c.fillRect(60,top,1080,138)
    c.fillStyle='#03112477';c.fillRect(60,top,1080,138)
    c.fillStyle=team.secondary;c.fillRect(60,top,10,138)
    line(team.state+' '+team.nickname,106,top+96,84,812)
    c.textAlign='right';line(String(g.runs[i]),1090,top+103,98,146);c.textAlign='left'
  })
  let margin=g.runs[1]-g.runs[0],key
  for(const ab of g.atBats||[]){
    if(!ab.runs||ab.half==null)continue
    const before=margin-(ab.half?1:-1)*ab.runs
    if(Math.sign(before)!==Math.sign(margin)){key=ab;break}
    margin=before
  }
  line(key?'Go-ahead play   /   '+key.inning+' · '+key.what+' · '+key.runs+' R':g.teams[1].stadium,62,505,52,1070)
  line(key?g.teams[1].stadium:'State League Baseball',62,573,34,1070,'#a4c9dd')
  const link=document.createElement('a')
  link.download=g.teams.map(t=>t.id).join('-')+(photo?'-lineup.png':'-final.png')
  link.href=canvas.toDataURL('image/png')
  link.click()
}
function finish(){
  if(opts.onlineDerby){
    clips.crowd.pause()
    const winner=game.teams[+(game.runs[1]>game.runs[0])]
    ui.innerHTML='<div class="pregame final">'+logo(winner)+'<h1>'+winner.nickname+' win the derby</h1><h2>'+game.runs.join(' – ')+' HR</h2>'+gameOver(game)+btn('menu','Main menu','Main menu')+'</div>';return
  }
  if(seasonResult===undefined){
    if(!opts.stretchDemo&&!opts.weekend&&!opts.mode)recordHistory(game)
    discardGame(game);clips.crowd.pause();sound('cheer')
    seasonResult=opts.stretchDemo?'Seventh-inning exhibition':opts.mode?completeEvent(game):opts.weekend?'All-Star Weekend · Exhibition':opts.universe?recordWorldGame(game,replay.saved):opts.multiplayer?eventTitle:opts.franchise?completeFranchiseGame(game):series(opts,game.teams[game.runs[1]>game.runs[0]?1:0])
    postgame=!opts.practice&&config.presentation==='Full'
    if(opts.championship){announce('story-541',true);return beginScene('ceremony')}
    if(!opts.practice&&!game.cage&&game.runs[0]!==game.runs[1]&&(postgame||!opts.multiplayer||opts.championship))return ballparkBreak('handshakes')
    if(postgame||!opts.practice&&!opts.multiplayer)return beginInterview()
  }
  const who=game.runs[1]>game.runs[0]?1:0,team=game.teams[who]
  const star=starOfGame(game)
  ui.innerHTML=`<div class="pregame final${opts.championship?' finals':''}" style="${teamStyle(team)}"><div class="slb-final">${network} ${eventTitle}</div>${logo(team)}
    <span>${opts.multiplayer&&net.spectating?'Spectator · ':''}Final / ${game.inning}</span><h1>${team.nickname} win!</h1>
    <div class="star"><small>★ Player of the game</small><strong>${star.player.name}</strong><span>${star.summary}</span></div>
    ${lineScore()}${seasonResult?'<strong>'+seasonResult+'</strong>':''}
    <div class="actions">${opts.mode?btn('ev-'+opts.mode.kind,'Return to mode','Return to mode','primary'):opts.universe?btn('universe','Return to league','League Universe','primary'):opts.multiplayer?gameOver(game,'primary'):opts.franchise?btn('legacy-season','Return to legacy save','Return to save','primary'):btn('start','Rematch','Rematch','primary')}<button popovertarget="final-tools">More</button>${btn('menu','Main menu','Main menu')}</div>
    <div id="final-tools" popover aria-label="More postgame options">${gameOver(game,'more')}${replay.highlights.length?btn('reel','SLB Tonight highlights',icon('replay')+' SLB Tonight'):''}${playerReels()}${btn('box','Box score','Box score')}${btn('interview','Postgame interview','Interview')}${!opts.practice&&!opts.multiplayer&&game.runs[0]!==game.runs[1]?btn('press-room','Postgame press conference','Press conference'):''}${btn('final-card','Download score card','Save score card')}${!opts.multiplayer&&!opts.practice&&game.runs[0]!==game.runs[1]?btn('victory-photo','View winning lineup photo','Team photo'):''}${!opts.mode&&!opts.universe&&!opts.franchise&&!opts.multiplayer&&!opts.practice?btn('final-swap','Swap host and visitor, keep your club','Swap sides')+btn('final-park','Pick a host club and stadium','Change park'):''}</div></div>`
}

function dugout(){
  if(!game?.canSub)return
  const g=game,club=g.teams[g.opts.user]
  const list=g.hitting?club.bench:club.pen
  const current=g.hitting?g.hitter:g.pitcher
  const bullpen=club.pen.map((r,i)=>btn('warm-'+i,(g.warmingArm===r.id?'Sit down ':'Warm up ')+r.name,
    '<strong>'+r.name+'</strong><span>'+(Math.round(g.readiness(r.id)*100)+'% · '+(g.warmingArm===r.id?'Sit down':'Warm up · '+r.throws+'HP'))+'</span>'+pitchingPreview(r,g.readiness(r.id)),'reserve')).join('')
  const profile=r=>g.hitting?'Contact '+r.contact+' · Power '+r.power+' · Speed '+r.speed:'Arm '+r.arm+' · Fielding '+r.field+(club.pen.includes(r)?' · '+Math.round(g.readiness(r.id)*100)+'% ready':'')
  showOverlay('dugout',`<div class="sheethead"><h2>${g.hitting?'Pinch hitter':'Bullpen'}</h2>${closeButton()}</div>
    <p>Replacing ${current.name} · ${profile(current)}${g.hitting?'':' · '+Math.round(g.energy)+'% energy'}</p>
    ${!g.hitting&&!g.opts.practice&&(g.visits??3)>0?'<h3>Mound visit · '+(g.visits??3)+' left</h3><div class="actions">'+btn('visit-command','Calm pitcher','Regain command')+btn('visit-rest','Rest arm','Rest arm')+(g.warmingArm?btn('visit-pen','Give reliever time','Buy bullpen time'):'')+'</div>':''}
    <p>Choose a replacement for the rest of this game. Removed players cannot return.</p>
    <div class="reserves subs-list">${list.map((r,i)=>btn('sub'+i,'Bring in '+r.name,'<strong>#'+r.number+' '+r.name+'</strong><span>'+profile(r)+'</span>'+(!g.hitting?'<progress max="1" value="'+g.readiness(r.id)+'" aria-label="Readiness"></progress>':''),'reserve')).join('')||'<p>No substitutes left</p>'}</div>
    ${bullpen?'<h3>Warm up a reliever</h3><p>Allow 26 seconds of game time. Cold arms lose speed and command for their first six pitches.</p><div class="reserves">'+bullpen+'</div>':''}
    ${btn('resume','Back to game','Back to game','primary')}`)
  document.querySelectorAll('.subs-list .reserve').forEach((node,i)=>portrait(node,club,list[i],!!g.opts.user))
}
const canReplay=()=>replay.saved&&!game?.decision?.automatic&&(!opts.multiplayer||game?.phase==='final')&&['result','ready','change','final'].includes(game?.phase)
const replayButton=()=>canReplay()?btn('replay','Instant replay',icon('replay')+'Replay '+keycap('R'),'replay-button'):''
function stopCut(cancel=false){
  if(!cut)return
  cut.recording?.stop(cancel)
  if(!cut.recording||cancel)cut.status.textContent=cancel?'Cut canceled.':'Preview finished.'
  cut=null
  replay.paused=true
  $('[data-action=toggle-replay]').textContent='Play'
  $('.broadcast').classList.remove('cutting')
  $('[data-action=preview-cut]').textContent='Preview'
}
function studioAction(action){
  const panel=$('.cut-room section')
  if(action==='open-studio'){
    prepareHighlights()
    panel.hidden=!panel.hidden
    $('[data-action=open-studio]').setAttribute('aria-expanded',!panel.hidden)
    if(!panel.hidden){
      replay.paused=true
      $('[data-action=toggle-replay]').textContent='Play'
    }
    return
  }
  const status=panel.querySelector('small')
  const range=trimRange($('#clip-in').valueAsNumber,$('#clip-out').valueAsNumber,replay.saved.duration)
  if(!range){status.textContent='Pick at least 0.1 seconds within this play.';return}
  try{
    const recording=action==='export-cut'?newRecording(replay.saved,canvas,status):null
    replay.loopStart=replay.loopEnd=null
    const marker=$('[data-action=loop-mark]')
    if(marker){marker.textContent='Set in';marker.title='Set loop start';marker.setAttribute('aria-label',marker.title)}
    cut={recording,status,end:range[1]}
    replay.seek(range[0]);replay.paused=false
    $('.broadcast').classList.add('cutting')
    $('[data-action=preview-cut]').textContent='Cancel'
    status.textContent=recording?'Recording… Keep this tab visible.':'Playing selection…'
  }catch{status.textContent='Video recording failed. Try another browser.'}
}
function playerReels(){
  const players=new Map()
  for(const clip of replay.highlights)for(const p of clip.participants||[])players.set(p.id,p.name)
  if(!players.size)return ''
  const labels=[...players].map(([id,name],i)=>{
    const count=replay.highlights.filter(c=>c.participants?.some(o=>o.id===id)).length
    const text=String(name).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
    return '<option value="'+i+'">'+text+' · '+count+(count===1?' play':' plays')+'</option>'
  })
  return '<label class="slb-reel-picker">Player highlights<select id="reel-player">'+labels.join('')+'</select></label>'+btn('player-reel','Watch the selected player','Watch player')
}
function startReplay(highlights=false,picks=replay.highlights){
  if(!canReplay()||loading||replay.playing)return
  music.stop();booth.stop();fieldMic.stop()
  lastReplay=replay.saved
  reelClips=highlights?[...picks]:[]
  reel=reelClips.slice()
  reelLength=reel.length
  hide();keys.clear();playClip(reel.shift()||lastReplay)
}
let study,catchAt,catchIndex
function stopStudy(){
  study?.close()
  study=null
}
function playClip(clip){
  stopStudy()
  const catchFrame=clip.frames.find(f=>f.play?.caught)
  catchAt=catchFrame?catchFrame.time-clip.start:-2
  catchIndex=catchFrame?.play?.catchIndex??null
  autoCut=!!(clip.walkoff&&reelLength)
  if(autoCut)replay.speed=.5
  else if(reelLength)replay.speed=1
  if(reelLength)replay.angle=clip.contact!=null&&(clip.arc||clip.rank>=8)?'Contact':'Director'
  if(replay.angle==='Zone'&&!clip.pitch?.mph)replay.angle='Director'
  if(replay.angle==='Contact'&&clip.contact==null)replay.angle='Director'
  replay.start(clip)
  if(!reelLength&&clip.baseline&&!clip.shown)announce('host-27')
  else if(reelLength){
    const calls=[reelLength===reel.length+1?'roundup-4':null,clip.recap].filter(Boolean)
    if(clip.walkoff&&clip.contact!=null)calls.push('color-14')
    else if(clip.contact!=null&&clip.rank>=8&&!clip.spectacular)calls.push('color-15')
    if(calls.length)announce(calls,true)
  }
  const list=(values,current)=>values.map(v=>'<option '+(current===v?'selected':'')+'>'+v+'</option>').join('')
  const pitch=clip.pitch
  ui.innerHTML=`<div class="broadcast">
    <div class="film-wipe">${network}</div>
    ${replayHeader(clip,reelLength-reel.length,reelLength,network)}
    ${replayTools(clip)}
    ${studioControls(clip)}
    ${reelLength>1?`<nav class="reel-nav" aria-label="Game highlights">${reelClips.map((h,i)=>
      `<button data-action="highlight-${i}" aria-current="${h===clip}" aria-label="Highlight ${i+1}, ${h.label}">${h.deciding?'Final':(h.half?'▼':'▲')+h.inning}</button>`).join('')}</nav>`:''}
    <div class="replay-strip"><strong>${clip.verdict}${reelLength?' · '+clip.scoreline:''}</strong>
      <span>${pitch.name}${pitch.mph?' · '+pitch.mph+' MPH':''}${clip.stats?' · '+clip.stats:''}</span>
      ${btn('skip-replay','Return to game','Return '+keycap('R'),'skip')}</div>
    <div class="study-row">${studyControls(clip)}<div class="preview-angles" role="group" aria-label="Preview camera angles">
      <small>Preview</small>${['Director','Baseline','Outfield','Plate'].map(name=>'<button data-angle="'+name+'">'+name+'</button>').join('')}
    </div></div>
    <div class="replay-controls">
      ${btn('prev-frame','Previous frame','− 1f')}${btn('toggle-replay','Play or pause replay','Pause')}${btn('next-frame','Next frame','+ 1f')}
      ${!reelLength&&!reviewing?btn('loop-mark','Set loop start, end or clear','Set in'):''}
      ${timeline(clip)}
      <label>Speed <select id="speed">${list([.25,.5,.75,1,1.5,2],replay.speed)}</select></label>
      <label>Camera <select id="camera">${list([...(clip.walkoff?['Walk-off']:[]),'Director','Baseline','Outfield','Plate',...(clip.pitch?.mph?['Zone']:[]),...(clip.contact!=null?['Contact']:[])],autoCut?'Walk-off':replay.angle)}</select></label>
    </div></div>`
  const angles=$('.preview-angles')
  for(const b of angles.querySelectorAll('button')){
    const show=()=>{angles.dataset.preview=b.dataset.angle}
    const clear=()=>{delete angles.dataset.preview}
    b.onpointerenter=show;b.onpointerleave=clear
    b.onfocus=show;b.onblur=clear
    b.onclick=()=>{
      clear()
      const camera=$('#camera')
      camera.value=b.dataset.angle
      camera.dispatchEvent(new Event('change',{bubbles:true}))
      b.blur()
    }
  }
}
function endReplay(){
  stopStudy()
  if(reviewing&&reviewing.game===game){
    const changed=game.reviewPitch()
    replay.baseline=false;replay.speed=reviewing.speed;replay.angle=reviewing.angle;reviewing=null
    if(changed){
      replay.saved.verdict=game.msg
      replay.saved.scoreline=game.teams.map((team,i)=>team.id+' '+game.runs[i]).join(' · ')
      replay.saved.walkoff=!!game.walkoff
      replay.saved.deciding=!!game.walkoff
    }
    called='';lastSave=''
  }
  stopCut(true);autoCut=false
  replay.saved=lastReplay||replay.saved;reel=[];reelClips=[];reelLength=0
  replay.playing=false;dirty=-1;keys.clear();last=performance.now()
  if(game.phase==='ready'&&game.hitting)game.age=0
  refresh()
}
const instruction=(k,txt)=>'<span>'+keycap(k)+' '+txt+'</span>'
function profile(g){
  if(g.cage||!['ready','result'].includes(g.phase)||hasFinish(g))return ''
  const person=g.hitting?g.hitter:g.pitcher
  const stat=g.stat(person)
  const row=g.hitting?
    stat.h+' FOR '+stat.ab+' <em>·</em> '+(stat.rbi||0)+' RBI':
    g.score[1-g.half].stint+' P <em>·</em> '+Math.round(g.energy)+'% ENERGY · '+Math.round(g.confidence)+'% CONF'
  return `<div class="broadcast-card" style="${teamStyle(g.teams[g.opts.user])}"><div><small>${g.hitting?'AT BAT':person.throws+'HP'}</small> ${person.name} <i>#${person.number}</i></div><span>${row}</span></div>`
}
function appearance(g,order){
  const player=g.offense.roster[order%9]
  const clips=playerCall(player,'batter',order+g.inning-1)
  if(g.half&&order%9===3&&clips.length>1&&g.inning%2===1)clips[0]='host-30'
  return {key:[g.inning,g.half,order,player.id,g.challenge?.n].join(':'),clips}
}
function previewHitter(g){
  if(g.opts.practice||g.walkoff||g.outs>=3||muted||!config.announcer||booth.active)return
  if(g.phase==='result'&&g.done&&g.age>=resultTime(g)-.65||g.phase==='change'&&g.age>=2.65){
    // Wait for the manager if the lineup or pitcher could change.
    if(g.hitting?g.energy<55:g.inning>=Math.max(2,g.opts.innings-1))return
    const next=appearance(g,g.score[g.half].order+Number(g.phase==='result'))
    if(introduced!==next.key){
      introduced=next.key
      announce(next.clips,true)
    }
  }
}
function walkup(g){
  if(g.cage&&g.drill.pitches)return ''
  const order=g.score[g.half].order
  if(g.phase==='ready'){
    const current=appearance(g,order)
    if(entryKey!==current.key){
      entryKey=current.key
      stopOrgan();music.play(g.hitter)
      if(!g.opts.tutorial&&(!g.balls&&!g.strikes||g.opts.practice)&&introduced!==entryKey){
        introduced=entryKey
        announce(current.clips,true)
      }
      if(!muted&&config.announcer)booth.preload(appearance(g,order+1).clips)
    }
  }
  if(g.phase!=='ready'&&g.phase!=='meter'||g.balls||g.strikes)return ''
  const h=g.hitter
  const history=gameHistory(g)||g.opts.universeNotes?.[h.uid]
  const last=(g.atBats||[]).filter(a=>a.half===g.half&&a.id===h.id).slice(0,3).reverse()
  return `<aside class="now-batting" style="${teamStyle(g.offense)}">
    ${logo(g.offense)}
    <div><small>${g.opts.championship?'States Cup':g.opts.postseason?'Postseason':'Now batting'} · #${h.number}</small><strong>${h.name}</strong>
    <span>${h.hometown}${story(g)&&!story(g).includes(h.hometown)?' · '+story(g):''}</span>
    ${careerLine(g)?'<small class="career-line">Career · '+careerLine(g)+'</small>':''}
    ${last.length?'<small class="at-bat-strip">Today · '+last.map(a=>a.what).join(' / ')+'</small>':history?'<small class="at-bat-strip">'+history+'</small>':''}
    </div></aside>`
}
// Keep ordinary calls in the scorebug. Leave the field clear for the next pitch.
function highlight(g){
  const p=g.play
  return !!(g.walkoff||g.reviewResult||g.walkRun||p?.runs||p?.homer||p?.insideHomer||
    p?.outs>1||p?.landmark||g.msg==='Hit by pitch'||g.msg==='Grand slam!')
}
const lastCall=new WeakMap()
const roomForComment=(g,pure)=>g.time-(lastCall.get(g)??-Infinity)>(pure?22:13)
function rememberCall(g,call){
  lastCall.set(g,g.time)
  replay.recentCalls=[...(replay.recentCalls||[]),...[call].flat()].slice(-8)
}
function hud(){
  const g=game,p=g.play
  const pure=config.pureBroadcast&&!opts.tutorial
  const hints=!!(config.hints||opts.tutorial),finishPlay=hasFinish(g)
  const big=finishPlay||highlight(g)
  const practice=(opts.practice||opts.tutorial)&&!pure
  const velocity=config.showVelocity
  dirty=g.revision
  if(g.phase==='visit'){ui.innerHTML='<div class="hud"><div class="verdict"><strong>Mound visit</strong><span>'+g.pitcher.name+' · '+Math.round(g.energy)+'% energy · '+Math.round(g.confidence)+'% confidence</span>'+btn('action','Return','Back to game')+'</div></div>';return}
  if(g.phase==='showcase')return special.summary(g)
  if(g.phase==='ready'&&!opts.practice&&pitchers[1-g.half]!==g.pitcher.id){
    pitchers[1-g.half]=g.pitcher.id
    return beginScene('reliefEntry')
  }
  if(currentOrgan&&['delivery','meter','final'].includes(g.phase))stopOrgan()
  if(g.phase==='final')return finish()
  if(g.phase==='change'&&g.inning===7&&g.half===1&&!g.rainDelay&&!opts.multiplayer&&!opts.practice&&!g.cage)return ballparkBreak('stretch')
  if(!g.cage&&!opts.practice&&config.presentation==='Full'&&!interviewed.has(g)){
    const data=coachBreak(g)
    if(data)return beginDugout(data)
  }
  const callId=[g.phase,g.label,g.score[1-g.half].pitches,g.msg,g.reviewResult?.change].join('|')
  if(callId!==called&&!replay.playing&&!g.decision?.automatic){
    called=callId
    if(g.phase==='ready'&&g.half===1&&!g.strikes&&!g.balls&&g.stat(g.hitter).h>=2)view.park.userData.rally()
    if(g.cage&&g.phase==='result'&&p?.homer)announce(cue(g),true)
    if(!opts.practice){
      const urgent=big||g.reviewResult||g.phase==='change'||g.phase==='result'&&(g.outs===3||g.done&&(!p||p.hit||p.dash))
      const space=roomForComment(g,pure)
      const analysis=!pure&&config.presentation==='Full'&&(urgent||space)
      const color=analysis||g.reviewResult?colorCall(g,replay.saved):null
      const analyst=analysis&&space&&!urgent&&g.score[1-g.half].pitches%3===1?analysisCall(g):null
      if(g.phase==='change'&&!g.rainDelay&&g.half&&g.age<.22){
        if(g.inning===7)view.park.userData.rally()
        if(g.inning===7||g.inning%2===1||g.inning%3===0)playOrgan()
      }else if(g.phase==='result'&&g.half&&!g.done&&!p&&g.strikes===2&&g.balls>=2&&!booth.active&&performance.now()-lastOrgan>18000){
        playOrgan()
      }
      if(g.phase!=='change'&&(urgent||space&&!booth.active)){
        const call=nextRead(g,color,analyst,replay.recentCalls)
        if(call!=null){
          rememberCall(g,call)
          announce(call,!!g.reviewResult||g.walkoff||g.play?.homer||g.msg==='Hit by pitch')
        }
      }
    }
  }
  if(!g.opts.practice&&['ready','change','result'].includes(g.phase)){
    const marker=callId+'|'+g.revision
    if(marker!==lastSave){saveGame(g);lastSave=marker}
  }
  const hitter=g.hitter,pitcher=g.pitcher
  const runs=visibleRuns(g)
  const previous=[...ui.querySelectorAll('.scoreline strong')].map(n=>Number(n.textContent))
  const score=g.teams.map((t,i)=>`<div class="scoreline${g.half===i?' batting':''}" style="${teamStyle(t)}">
    ${logo(t)}<b>${t.code??t.id}</b><strong class="${runs[i]+(g.active&&i===g.half?p.runs:0)>previous[i]?'run-added':''}">${runs[i]+(g.active&&i===g.half?p.runs:0)}</strong></div>`).join('')
  const bases=g.on.map(r=>'<i class="'+(r?'occupied':'')+'"></i>').join('')
  const counts=`<div class="counts">
    <div class="pitch-tally"><small>${g.zoneName} zone · Pitches</small> ${g.score[1-g.half].stint}</div>
    <b><small>${g.half?'BOT':'TOP'}</small> ${g.inning}</b><div class="bases" role="img" aria-label="${g.on.some(Boolean)?'Runners on '+g.on.flatMap((r,i)=>r?['first','second','third'][i]:[]).join(', '):'Bases empty'}">${bases}</div>
    <span aria-label="${g.balls} balls, ${g.strikes} strikes">${g.balls}–${g.strikes}</span>
    <div class="outs" aria-label="${g.outs} outs">${[1,2,3].map(i=>'<i class="'+(i<=g.outs?'occupied':'')+'"></i>').join('')}</div></div>`
  let action='',sub='',guide='',control='',center=''
  if(g.phase==='change'){
    if(g.rainDelay){
      center=`<div class="verdict"><strong>Rain delay</strong><span>Grounds crew on the infield · ${g.label} to follow</span>${btn('action','Resume','Resume '+keycap('Space'),'primary')}</div>`
    }else{
      if(g.age<.2)announce(situation(g)??cue(g))
      center=`<div class="inning-strip">${logo(g.offense)}<div><small>${g.opts.championship?'States Cup · ':''}${g.inning===7&&g.half?'Seventh-inning stretch':g.label}</small><strong>${g.offense.nickname} at bat</strong>${!pure&&leagueCutIn(g)||(g.opts.clubStories?.[g.half]?.length?'<small>'+g.opts.clubStories[g.half][(g.inning-1)%g.opts.clubStories[g.half].length]+'</small>':'')}</div>${btn('action','Continue','Continue')}</div>`
    }
  }else if(g.phase==='result'){
    const ms=Math.round(Math.abs(g.feedback?.timing||0)*1000)
    const timing=ms>12?ms+' ms '+(g.feedback.timing>0?'early':'late'):g.feedback?.label
    const extra=[p?.landmark?.name,timing,contactLabel(g.feedback)].filter(Boolean).join(' · ')
    const detail=velocity?g.detail:g.detail?.replace(/\s*·\s*\d+ MPH(?! off the bat)/g,'')
    if(g.decision?.automatic)center='<div class="verdict"><strong>Strike zone challenge</strong><span>'+g.offense.id+' · '+g.hitter.name+' requests a review</span></div>'
    else if(big||practice||g.reviewResult)center='<div class="verdict"><strong>'+g.msg+'</strong>'+(detail?'<span>'+detail+'</span>':'')+(extra?'<small>'+extra+'</small>':'')+'</div>'
    action=g.outs>=3?'Side retired':g.done?'Next batter':'Next pitch';sub=keyLabel(' ')+' to skip'
    if(g.cage){action='Next pitch';sub=g.hitter.name}
    if(finishPlay){
      const label=p?.firstHomer?'First career home run':p?.landmark?.name||g.escape||g.msg
      action=sub=''
      const call=g.walkoff?g.offense.nickname+' win':p.insideHomer?'Inside-the-park home run':'Home run'
      const note=p.firstHomer||p.landmark||g.walkoff&&!p.homer?' · '+label:''
      center=`<div class="victory-call" style="${teamStyle(g.offense)}">${logo(g.offense)}<div><small>${finishHero(g).name}${note}</small><strong>${call}</strong></div></div>`
    }
    control=(g.canReview&&canReplay()?btn('challenge-zone','Challenge ruling',(g.play?'Review first · ':'Challenge · ')+(g.reviews??2),'primary'):'')+(finishPlay?btn('action','Skip celebration','Skip','finish-skip'):replayButton())
  }else if(g.active&&g.cage){
    action=Math.round(p.speed*2.237)+' MPH'
  }else if(g.active&&p.dash){
    action=p.dash.pickoff?'Pickoff attempt':'Throw to '+atBase[p.dash.to]
    sub=p.dash.pickoff?'Runner off the bag':p.expedited?'Quick transfer':'Stolen base attempt'
    if(!g.hitting&&!p.dash.pickoff)guide=instruction(p.dash.to,'Quick throw')
    if(p.dash.pickoff&&g.hitting)guide=instruction('A','Get back')
  }else if(g.active){
    const receiver=p.throw?.base||p.queue
    if(g.hitting){
      action=p.dropped?'Run on strike three':''
      const focus=p.focus<0?(p.runners.length>1?'All runners':''):p.runners[p.focus].player.lastName
      sub=focus+' <b id="coach"></b>'
      guide=instruction('W','Hold to round')+instruction('S','Hold next')+instruction('A','Return')+instruction('Q','Select')+instruction('F',g.overview?'Runner cam':'Overhead')
      const cards=p.runners.map((r,i)=>{
        if(r.out||r.scored)return ''
        const selected=p.focus===i
        const label=selected?'Control all runners':'Control '+r.player.name
        return '<button data-action="runner-'+i+'" aria-pressed="'+selected+'" aria-label="'+label+'" title="'+label+'" class="'+(selected?'chosen':'')+'">'+
          '<span>'+r.player.lastName+'</span><b>'+(r.retouch?'Tag up':atBase[r.goal])+'</b><progress aria-label="Bases reached" value="'+r.pos+'" max="4"></progress></button>'
      }).join('')
      control=cards?'<div class="runner-list">'+cards+'</div>':''
    }else{
      action=p.throw?(p.throw.carry?'Running to ':p.throw.relay?'Relay to ':'Throwing to ')+atBase[receiver]:g.needsReturn()?'Get it in':p.holder>=0?'Throw to a base':''
      sub=names[p.selected]+' · '+g.defender(p.selected).lastName+(p.queue?'  ·  Queued '+atBase[p.queue]:'')
      if(p.throw&&!p.throw.carry&&Number.isInteger(p.throw.from))sub=names[p.throw.from]+' → '+names[p.throw.receiver]+' · '+atBase[p.throw.base]
      else if(p.holder>=0)sub='Ball · '+names[p.holder]+' · '+g.defender(p.holder).lastName+(p.queue?' → '+atBase[p.queue]:'')
      if(p.dropped)action='Dropped third strike'
      if(p.callOff)sub+=' · '+g.defender(p.callOff.index).lastName+' · '+p.callOff.word
      else if(p.collision)sub+=' · Mine!'
      if(!p.throw&&p.routeChangedAt!=null)sub+='<span class="route-status"> · '+(p.route==='direct'?'Direct':p.route==='cutoff'?'Cutoff':'Auto relay')+'</span>'
      if(p.throw?.bag||p.throw?.fumble)action=p.throw.bag?'Off the bag':'Dropped transfer'
      guide=instruction('J','Leap')+instruction('WASD','Move')+(opts.level===0?'<span>Auto chase</span>':instruction('Space','Chase'))+instruction('Q','Switch')+instruction('Shift','Dive')
      control='<div class="throws">'+atBase.slice(1).map((n,i)=>btn('key'+(i+1),'Throw to '+n,instruction(i+1,n),receiver===i+1?'chosen':'')).join('')+
        (p.queue||p.turnTwo?btn('keyz','Cancel queued throw',instruction('Z',p.turnTwo?'2 → 1 ×':'Cancel')):
          g.canTurnTwo?btn('keye','Turn two at second and first',instruction('E','2 → 1')):'')+'</div>'
    }
  }else if(g.hitting){
    const ready=g.phase==='ready'
    action=ready?opts.multiplayer?'Waiting for pitch':'Pitch incoming':g.swing?g.swing.bunt?'Bunt':'Swing':opts.level===0?'Swing on green':'Track the pitch'
    sub=ready?pitcher.name:g.pitch?.tell||''
    guide=instruction('Mouse / WASD','Aim')+instruction('Space','Swing')+instruction('X','Power')+instruction('B','Bunt')
    if(g.stealBase)guide+=instruction('E',g.steal?'Cancel steal':'Steal '+atBase[g.stealBase+1])
    if(g.stealBase&&ready)sub='Lead '+Math.round(g.lead/.3048)+' ft'+(hints?' · '+keyLabel('z')+' / '+keyLabel('c')+' adjust':'')
    control=ready&&opts.multiplayer?'<strong>Live · '+roomCode+'</strong>':ready?'':btn('action','Swing','Swing','swing-cue')
    if(g.swing&&!g.swing.bunt)guide=instruction('C','Check swing')
    if(ready&&g.on[0]&&g.on[1]&&!g.on[2])guide+=instruction('D','Double steal')
    if(g.steal)center='<div class="steal-sign">'+(g.doubleSteal?'Double steal':'Stealing '+atBase[g.steal+1])+'</div>'
  }else{
    const meter=g.phase==='meter',ready=g.phase==='ready'
    action=meter?'Hit the green':ready?'Aim your pitch':g.pitch.name
    sub=ready&&!opts.multiplayer&&!opts.practice?'Catcher · '+catcherSign(g).label:hints?hitter.name:''
    guide=meter?instruction('Space','Release'):ready?instruction('WASD','Aim')+instruction('Space','Meter')+instruction('F',g.shift):''
    if(ready&&g.stealBase)guide+=instruction('Q',g.deception?'Disguised':'Quick pick')+instruction('K','Pickoff')
    if(g.steal)center='<div class="steal-sign">Runner going · '+atBase[g.steal+1]+'</div>'
    if(meter)control='<div class="meter"><i></i><b></b></div>'
    else if(ready)control='<div class="pitchlist">'+g.arsenal.map((v,i)=>{
      const mph=velocity?v.speed+' mph':''
      const movement=pitchDirection(v,g.pitcher.throws)
      const arrow=({Left:' ↙',Right:' ↘',Down:' ↓',Flutter:' ≈'})[movement]||''
      return btn('key'+(i+1),v.name+' · '+movement+(mph?' · '+mph:''),instruction(i+1,v.name+arrow)+
        (mph?'<small style="display:block">'+mph+'</small>':''),g.pitchId===i?'chosen':'')
    }).join('')+'</div>'
    else if(velocity)control='<strong class="speed">'+g.pitch.mph+' MPH</strong>'
  }
  if((opts.multiplayer||opts.watching)&&g.phase==='change')center=center.replace(/<button[^>]*data-action="action"[\s\S]*?<\/button>/,'')
  if(opts.watching||opts.multiplayer&&(net.spectating||opts.onlineDerby&&!g.hitting)){
    action='Watching · '+g.hitter.name;guide=control='';sub=g.offense.nickname
  }
  // Show the short, time-sensitive prompts even when the key guide is off.
  if(!opts.watching&&!hints&&g.phase==='ready'&&g.stealBase&&guide){
    guide=g.hitting?instruction('E',g.steal?'Cancel steal':'Steal '+atBase[g.stealBase+1]):instruction('K','Pickoff')
  }
  const showHints=hints||g.phase==='meter'||p?.dash&&g.active||g.phase==='ready'&&g.stealBase
  const firstPitch=g.phase==='ready'&&!g.balls&&!g.strikes
  const broadcast=!opts.practice&&config.presentation==='Full'&&g.phase==='ready'&&g.age<.5
  const dugoutNote=broadcast&&(g.warmingArm||g.on[2]||['Pinch hitter','New pitcher'].includes(g.events[0]?.what))
  // Walk-up also starts the player's audio. Always run it, even on a clean feed.
  const introduction=walkup(g)
  if(!hints&&!(opts.multiplayer&&(net.spectating||opts.onlineDerby&&!g.hitting))){
    if(g.phase==='result'&&!finishPlay)action=sub=''
    if(g.hitting&&!g.active&&g.phase==='delivery')action=sub=''
    if(g.hitting&&g.phase==='ready'&&!g.cage&&!opts.multiplayer)action=''
  }
  if(pure&&!hints&&!g.active&&!opts.multiplayer&&(!g.stealBase||g.phase!=='ready'))action=sub=''
  if(g.managing&&['ready','delivery','live'].includes(g.phase)){
    action='Manager · '+(g.hitting?'Offense':'Defense')
    guide=control=''
    sub=g.phase==='ready'?(g.hitting?({b:'Bunt',c:'Take'}[g.orderCall]||'Swing away')+(g.steal?' · Steal':''):g.shift+' · '+(g.orderCall?g.arsenal[g.pitchId].name:'Pitcher choice')):'Watching play'
    if(g.phase==='ready')control='<div class="pitchlist">'+(g.hitting?
      btn('keyb','Bunt','Bunt')+btn('keyc','Take','Take')+(g.stealBase?btn('keye','Steal',g.steal?'Cancel steal':'Steal'):''):
      g.arsenal.map((v,i)=>btn('key'+(i+1),v.name,v.name,g.orderCall===String(i+1)?'chosen':'')).join('')+btn('keyf','Shift','Shift'))+
      btn('action','Play pitch','Play','primary')+'</div>'
  }else if(g.path&&['ready','delivery','live'].includes(g.phase)){
    if(g.active?g.hitting?g.autoBat:g.autoField:g.hitting?g.autoBat:g.autoPitch){
      control=guide=''
      action=g.path.label;sub=!g.hitting&&g.active?'Cover your position':'Teammates playing'
    }
  }
  const lower=action||sub?`<div class="left">${sub?`<small>${sub}</small>`:''}${action?`<h2>${action}</h2>`:''}</div>`:''
  ui.innerHTML=`<div class="hud${finishPlay?' is-finish':''}${g.active?' live-ball':''}${hints?' with-hints':''}${opts.championship?' finals':''}">
    ${overlayNet(g)}
    ${opts.weekend?.skill?'<div class="cage-board"><b>'+((weekendTarget(g.challenge.n)&&'Target · '+weekendTarget(g.challenge.n))||'Round complete')+'</b><strong>'+g.challenge.points+' PTS</strong><span>'+g.challenge.n+' / 6 SWINGS</span></div>':g.cage?'<div class="cage-board"><b>'+(opts.onlineDerby?g.teams[0].id+' '+runs[0]+' / '+g.teams[1].id+' '+runs[1]:g.opts.derby?.round?g.opts.derby.round+' · Beat '+g.opts.derby.target+' HR':g.opts.derby?'Home Run Derby':'Batting practice')+'</b><strong>'+g.drill.success+' HR</strong><span>'+(g.opts.derby?g.challenge.outs+' / '+(g.opts.onlineDerby&&g.inning>1?'1 OUT':'10 OUTS')+' · '+g.challenge.best+' FT BEST':g.drill.pitches+' PITCHES')+'</span></div>':'<div class="scoreboard"><div>'+score+'</div>'+counts+(g.phase==='result'&&!pure&&!finishPlay?probabilityLine(g):'')+'</div>'}
    ${config.hideCards||pure||g.phase==='result'&&!practice||firstPitch&&g.hitting&&!dugoutNote?'':profile(g)}
    ${!config.hideCards&&!pure&&firstPitch&&!dugoutNote?introduction:''}
    ${!pure&&dugoutNote?report(g):''}
    ${g.cage?'':g.challenge?'<aside class="session-tag">'+(opts.pro?'Career · '+opts.pro.xp+' XP':'Derby · '+g.challenge.hr+' HR')+' · '+(g.challenge.n+1)+' / '+g.challenge.limit+'</aside>':opts.practice?'<aside class="session-tag">'+(opts.tutorial?(opts.lesson+1)+' / 4 · '+lessons[opts.lesson].name:opts.practice==='bat'?'Batting':'Pitching')+' <b>'+g.drill.success+' / '+g.drill.pitches+'</b>'+(!opts.tutorial?(g.hitting?' hits':' strikes'):'')+'</aside>':''}
    <div class="toolbar">
      ${g.canSub?btn('dugout','Substitutions','Subs'+(hints?' '+keycap('T'):''),'subs'):''}
      ${opts.multiplayer?tools():''}${btn('pause','Pause game',icon('pause'))}
    </div>
    ${g.phase==='result'&&(big||practice||!pure&&p?.hit)?contactGraphic(p):''}
    ${center}
    ${lower||control||guide&&showHints?`<div class="bottom">${lower}${guide&&showHints?`<div class="guidebar">${guide}</div>`:''}${control}</div>`:''}
  </div>`
  const lastPitch=g.heat?.at(-1)
  const bug=ui.querySelector('.scoreboard')
  if(bug&&g.phase==='result'&&!big&&!practice&&g.msg&&(!pure||g.done||g.canReview)){
    const ruling=document.createElement('div')
    ruling.className='ruling'
    ruling.setAttribute('role','status')
    ruling.textContent=g.msg
    bug.append(ruling)
  }
  if(velocity&&bug&&lastPitch&&lastPitch.pitcherId===pitcher.id&&(g.phase==='ready'||g.phase==='result'&&!finishPlay)){
    const strip=document.createElement('div')
    strip.className='last-pitch'
    strip.innerHTML='<small>Last pitch</small><span></span><b></b>'
    strip.querySelector('span').textContent=lastPitch.type
    strip.querySelector('b').textContent=lastPitch.mph+' MPH'
    bug.append(strip)
  }
  const card=ui.querySelector('.broadcast-card')
  if(card){
    const person=g.hitting?g.hitter:g.pitcher
    portrait(card,g.teams[opts.user],person,!!opts.user)
    if(g.phase==='result')card.insertAdjacentHTML('beforeend',pitchPath(g.pitch))
  }
}
function refresh(){
  if(dirty!==game.revision)hud()
  if(opts.clock&&$('#net-seconds'))$('#net-seconds').textContent=Math.max(0,Math.ceil(opts.clock-game.age))+'s'
  if(scene)return
  if(game.phase==='meter')$('.meter b').style.left=(game.meter*100)+'%'
  if(game.active&&!opts.practice){
    const p=game.play
    if(p.callOff&&!p.callOff.heard){
      p.callOff.heard=true
      if(!muted&&config.announcer)fieldMic.call('diamondMic-0',true)
    }
    const event=p.throw||p.pickup||p
    if(deliveryCalled!==event){
      const keyPlay=closeThrow(p)||!p.throw&&(p.dropped||p.broken||p.homer||p.rangeFeet>360)
      const space=roomForComment(game,config.pureBroadcast)
      // Give a busy booth a brief chance to finish, without playing a
      // contact call after the catch or talking over the next throw.
      const waiting=booth.active&&!closeThrow(p)&&!p.pickup&&!p.throw&&game.age<.32
      if(!waiting)deliveryCalled=event
      const call=liveCall(game,replay.recentCalls)
      if(call!=null&&!replay.recentCalls?.includes(call)&&(keyPlay||space&&!booth.active&&(!p.throw||p.throw.relay&&call==='analyst-5'))){
        if(!booth.active||closeThrow(p)){
          rememberCall(game,call)
          announce(call,closeThrow(p))
        }
      }
      if(!muted&&config.announcer&&!booth.active&&!fieldMic.active&&config.presentation==='Full'&&(keyPlay||space&&!p.throw)){
        const call=micLine(p)
        if(call!=null)fieldMic.call('diamondMic-'+call,true)
      }
    }
    if(!booth.active&&!p.throw&&!p.foul&&!p.ground&&!p.wallHit&&p.holder<0&&p.air>3&&game.age>2.2&&game.age<p.air&&p.rangeFeet>365&&lastAtBat!==p){
      lastAtBat=p
      const deep=game.station==='Coastline'?'host-24':p.rangeFeet>425?'host-23':'calls-13'
      const call=roomForComment(game,false)&&[deep,'calls-13'].find(id=>!replay.recentCalls?.includes(id))
      if(call){rememberCall(game,call);announce(call)}
    }
  }
  if(game.active&&game.age>=hs){
    const coach=$('#coach'),route=$('.route-status')
    if(coach){
      const runner=runnerToWatch(game)
      coach.textContent=runnerAdvice(game,runner)
    }
    if(route)route.hidden=game.age-game.play.routeChangedAt>1.4
    if(!game.hitting&&game.opts.level===0&&!game.play.dash){
      const p=game.play
      const pick=p.holder>=0&&!p.throw&&!p.queue?game.bestThrow():0
      document.querySelectorAll('.throws button').forEach((button,i)=>button.classList.toggle('recommended',pick===i+1))
    }
    document.querySelectorAll('.scoreboard .bases i').forEach((el,i)=>{
      const runner=game.play.runners.some(r=>!r.out&&!r.scored&&Math.floor(r.pos)===i+1)
      el.classList.toggle('occupied',runner)
    })
    hs=game.age+.08
    if(game.hitting&&!game.play.dash)game.play.runners.forEach((r,i)=>{
      const card=$('[data-action="runner-'+i+'"]')
      if(card){
        card.querySelector('progress').value=r.pos
        card.querySelector('b').textContent=r.retouch?'Tag up':atBase[r.goal]
      }
    })
  }
  if(hasFinish(game)){
    const p=game.play
    const scoring=p?.homer&&trot(game)>=4
    if(p?.homer){
      const n=visibleRuns(game)[game.half]
      const board=ui.querySelectorAll('.scoreline strong')[game.half]
      if(board&&+board.textContent!==n)board.textContent=n
      const label=$('.victory-call strong')
      if(label&&game.walkoff){
        const text=scoring?game.offense.nickname+' win':'Walk-off homer'
        if(label.textContent!==text)label.textContent=text
      }
    }
    // Use the play clock so pausing never advances the TV graphics.
    const hud=ui.querySelector('.is-finish')
    hud?.classList.toggle('clear-stats',game.age>=2.35)
    hud?.classList.toggle('clear-call',game.age>=3.2&&!(game.walkoff&&scoring&&trot(game)<4.57))
  }
  if(!game.active)hs=0
  if(opts.tutorial&&game.phase==='result'&&!tutorialPause&&game.age>.55)lessonPrompt(true)
}
function nextScene(){
  if(!loading||!view.pregame)return
  if(deskStage>=0){openTime=performance.now();return}
  const {elapsed}=view.pregame
  const stops=[...chapters.filter(t=>t<27.95),...plan.segments.filter(s=>s.part!=='lineup'&&s.part!=='manager').map(s=>s.at)]
  const next=stops.find(t=>t>elapsed+.12&&t<plan.duration)
  if(next==null)return resumeFromIntro()
  booth.stop();fieldMic.stop();stopCeremony()
  openTime=performance.now()-next*1000
  rundown=plan.calls.filter(([t])=>t>=next-.8)
}
function resumeFromIntro(){
  if(game?.opts.multiplayer){ui.innerHTML='<div class="pregame"><h2>Waiting for first pitch…</h2></div>';sendRoom({type:'ready'})}
  deskStage=-1;stopCeremony();view.pregame=null;booth.stop();fieldMic.stop();rundown=[];loading=0;dirty=-1;last=performance.now()}
function press(k){
  if(overlay||!game)return
  if(k===' '&&game.phase==='change'&&!replay.playing){booth.stop();fieldMic.stop()}
  if(replay.playing){
    if(cut&&['r','escape',' '].includes(k))stopCut(true)
    else if(['r','escape',' '].includes(k))endReplay()
    return
  }
  if(scene){if(k===' '||k==='escape')endScene();return}
  if(loading){if(k===' ')resumeFromIntro();return}
  if(opts.multiplayer){
    if(k==='escape'||k==='p')return roomPause()
    if(!roomBusy&&!net.spectating)sendRoom({type:'press',key:k})
    return
  }
  if(k==='r')return startReplay()
  if(k==='t')return dugout()
  if(k==='escape'||k==='p')pause()
  else if(!game.opts.watching)game.input(k)
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el)return
  if(networkActions(el,lobbyConnect)){el.closest(':popover-open')?.hidePopover();return}
  if(el.dataset.bind){
    if(listening)$('[data-bind="'+listening+'"] kbd').textContent=keyName(binding(config,listening))
    listening=el.dataset.bind
    document.querySelector('[data-bind="'+listening+'"] kbd').textContent='Press key'
    return
  }
  if(cut){if(el.dataset.action==='preview-cut')stopCut(true);return}
  if(replay.playing&&el.dataset.study){
    const active=study?.mode===el.dataset.study
    stopStudy()
    if(active)return
    if(replay.reviewSide)reviewAction(replay,'tag',ui)
    if(replay.baseline)reviewAction(replay,'baseline',ui)
    if(replay.pitchLab)reviewAction(replay,'pitch',ui)
    if($('.slb-tunnel:not([hidden])'))reviewAction(replay,'tunnel',ui)
    if($('.cut-room section:not([hidden])'))studioAction('open-studio')
    study=startStudy(view,ui,replay,el.dataset.study)
    return
  }
  if(replay.playing&&(el.dataset.film||el.dataset.action==='open-studio'))stopStudy()
  if(replay.playing&&['open-studio','preview-cut','export-cut'].includes(el.dataset.action)){
    el.blur();return studioAction(el.dataset.action)
  }
  if(el.dataset.jump&&replay.playing){
    replay.seek(Number(el.dataset.jump))
    replay.paused=true
    $('[data-action=toggle-replay]').textContent='Play'
    return
  }
  if(el.dataset.film&&replay.playing){el.blur();return reviewAction(replay,el.dataset.film,ui)}
  const a=el.dataset.action
  if(!a)return
  el.closest('[popover]')?.hidePopover()
  el.blur()
  if(a==='last-match'&&overlay==='presets'){
    hide()
    const match=lastMatch()
    if(!match)return setup()
    Object.assign(exhibition,match.opts)
    heritage=match.historic&&classic(exhibition.home)?exhibition.home.id:''
    lineupCards.clear()
    match.teamCards.forEach((card,i)=>{if(card)lineupCards.set(exhibition[slot(i)].id,card)})
    return beginExhibition()
  }
  if(a==='final-card'&&game?.phase==='final')return saveFinal(game)
  if(a==='victory-photo'&&game?.phase==='final')return openFinalPhoto(game)
  if(a==='download-photo'&&game?.phase==='final'&&overlay==='winning-team')return saveFinal(game,finalPhotos.get(game))
  if(a==='final-swap'&&game?.phase==='final'){
    const {away,home,awayKit,homeKit}=exhibition
    Object.assign(exhibition,{away:home,home:away,awayKit:homeKit,homeKit:awayKit,user:1-exhibition.user})
    heritage=''
    return start()
  }
  if(a==='final-park'&&game?.phase==='final'){setup();return picker(1)}
  if(a==='find')return quickFind()
  if(a==='presets')return openPresets(showOverlay,closeButton(),matchupCard(opts,!!heritage),times,levels,(match,historic)=>{
    hide()
    Object.assign(exhibition,match)
    heritage=historic&&classic(match.home)?match.home.id:''
    setup()
  })
  if(a==='highlights'){
    showOverlay('library','<div class="sheethead"><h2>Replay library</h2>'+closeButton()+'</div><p>Your 12 most recent exports · Stored in this browser only</p><div id="saved-highlights"></div>')
    return showClips()
  }
  if(a==='weekly'){
    weeklyPages=weekly()
    showOverlay('weekly',`<header>${ident('SLB Sports')} <b>State League Weekly</b>${closeButton()}</header>
      <section class="tv-week" aria-live="polite"></section>
      <nav>${btn('week-prev','Previous segment','Previous')}<span class="week-progress"></span>${btn('week-next','Next segment','Next')}</nav>`)
    return weeklyPage(0)
  }
  if(a==='week-next'||a==='week-prev')return weeklyPage(weekIndex+(a==='week-next'?1:-1))
  if(a==='scout'){
    const clubs=[opts.away,opts.home].map(t=>teamPreview(t,lineupCards.get(t.id)))
    const venue=heritage?classic(opts.home):opts.home
    const conditions=[times[opts.time],['Low sun over left center','High sun over right center','Stadium lights'][opts.time],attendanceLabel(opts,isRivalry(opts))].join(' · ')
    showOverlay('scout-report',comparisonSheet(clubs,venue,conditions,closeButton(),opts.time))
    document.querySelectorAll('.scout-pair .ace').forEach((row,i)=>portrait(row,clubs[i],clubs[i].roster[9],!!i))
    return
  }
  if(a==='classic'){heritage=heritage?'':opts.home.id;return setup()}
  if(a==='enter-home')return homeScreen.enter()
  if(a==='home'||a==='menu'){hide();return mainMenu()}
  if(a==='play-now')return setup()
  if(handleFeature(a))return
  if(a==='universe')return openWorld()
  if(a==='season')return openWorld()
  if(a==='legacy-season')return clubhouse()
  if(a==='kits'){
    clearTimeout(parkTimer);overlay='kits'
    return openKits(ui,opts,setup)
  }
  const homeReturn=!!homeScreen,scroll=$('.menu')?.scrollTop||$('.league-home')?.scrollTop||0
  const back=()=>{
    if(homeReturn){
      mainMenu()
      homeScreen.restore(a)
    }
    else setup()
    const parent=homeReturn?$('.league-home'):$('.menu')
    if(parent){
      parent.scrollTop=scroll
      parent.querySelector('[data-action="'+CSS.escape(a)+'"]')?.focus({preventScroll:true})
    }
  }
  if(a==='host-tour')return tourClub(teams.find(t=>t.id===el.dataset.guideClub),back)
  if(a==='club-guide'||a==='museum'){
    leaveHome();clearTimeout(parkTimer);overlay='club-guide'
    return openClubGuide(ui,teams.find(t=>t.id===el.dataset.guideClub)||opts[slot(opts.user)],back,a==='museum'?'museum':'club')
  }
  if(a==='leaders'||a.startsWith('tour-')||a==='settings')leaveHome()
  if(a==='leaders'){
    clearTimeout(parkTimer);overlay='leaders'
    return openLeaders(ui,{onExit:back})
  }
  if(a.startsWith('tour-'))return tourClub(heritage&&a.endsWith('1')?classic(opts.home):opts[slot(+a.slice(-1))],back)
  if(a==='settings'){
    clearTimeout(parkTimer);music.muted=false;overlay='settings'
    return openSettings(ui,{onExit:back,audio:music,club:opts[slot(opts.user)],onImport:transferRoster})
  }
  if(a==='replay')return startReplay()
  if(a.startsWith('highlight-')&&reelLength&&replay.playing){
    const index=Number(a.slice(10))
    if(!reelClips[index])return
    booth.stop();fieldMic.stop()
    reel=reelClips.slice(index+1)
    return playClip(reelClips[index])
  }
  if(a==='skip-replay')return endReplay()
  if(a==='big-board'&&game?.opts.multiplayer)return roomPause()
  if(a==='big-board'&&game){
    const canvas=view.park.userData.boardCanvas
    showOverlay('videoBoard',`<div class="sheethead"><h2>${opts.home.stadium}</h2>${closeButton()}</div><div class="stadium-screen"></div>`)
    canvas.setAttribute('aria-label','Stadium scoreboard with both batting orders')
    $('.stadium-screen').append(canvas)
    const filter=[-1,-1]
    function drawCharts(){
      $('.charts')?.remove()
      $('.stadium-screen').insertAdjacentHTML('afterend',scouting(game,filter))
      $('.charts').onchange=({target})=>{
        filter[target.dataset.scout]=Number(target.value)
        drawCharts()
        $('[data-scout="'+target.dataset.scout+'"]').focus()
      }
    }
    drawCharts()
    return
  }
  if(a?.startsWith('visit-')){game.visit(a.slice(6));hide();return}
  if(a==='challenge-zone'&&game.canReview&&canReplay()){
    reviewing={game,angle:replay.angle,speed:replay.speed}
    replay.angle=game.play?'Director':'Zone';replay.speed=.5;startReplay()
    if(game.play&&replay.saved.baseline){reviewAction(replay,'baseline',ui);announce('spots-1',true)}
    else replay.seek(Math.max(0,replay.saved.duration-1.55))
    $('.replay-strip strong').textContent=game.play?'Manager challenge · First base':'Manager challenge · Strike zone'
    return
  }
  if(a==='dugout')return dugout()
  if(a==='resume')return hide()
  if(a.startsWith('warm-')&&game?.canSub){
    const arm=game.teams[game.opts.user].pen[Number(a.slice(5))]
    if(arm){game.warmingArm=game.warmingArm===arm.id?null:arm.id;game.revision++;dugout()}
    return
  }
  if(a.startsWith('sub')&&game?.substitute(+a.slice(3))){hide();return}
  if(a==='help'&&game?.opts.multiplayer)return roomPause()
  if(a==='help')return help()
  if(a==='close')return closeOverlay()
  if(a==='pause')return pause()
  if(a==='chapter')return nextScene()
  if(a==='skip')return scene?endScene():resumeFromIntro()
  if(a==='sound'){
    muted=!muted;Object.values(clips).forEach(c=>c.muted=muted)
    if(muted){booth.stop();fieldMic.stop();stopCeremony()}
    music.muted=muted
    el.innerHTML=icon(muted?'mute':'sound')
    el.title=muted?'Enable sound':'Mute sound'
    el.setAttribute('aria-label',el.title)
    if(game&&!muted&&!overlay){
      sound('crowd')
      if(game.phase==='ready'||game.phase==='meter')music.play(game.hitter)
    }
    return
  }
  if(a==='full'){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>{})
    return
  }
  if(a.startsWith('runner-')&&game?.active&&game.hitting){
    const index=Number(a.slice(7))
    if(opts.multiplayer)return sendRoom({type:'focus',index:index===game.play.focus?-1:index})
    game.focusRunner(index===game.play.focus?-1:index)
    return
  }
  if(a==='action')return press(' ')
  if(a?.startsWith('key'))return press(a.slice(-1))
  if(a==='start')return game?.phase==='final'?start():beginExhibition()
  if(a==='replace-game')return start()
  if(a==='end')return showOverlay('confirm','<h2>End this game?</h2><p>Current progress will be lost.</p><div class="actions">'+btn('pause','Keep playing','Keep playing','primary')+btn('abandon','End game','End game')+'</div>')
  if(game||!a)return
  const i=+a.slice(-1)
  if(a.startsWith('lineup-')){
    const team=opts[slot(i)]
    return editLineup(team,slot(i),lineupCards.get(team.id),{showOverlay,closeButton,logo,teamStyle,save:card=>{
      if(card)lineupCards.set(team.id,card)
      else lineupCards.delete(team.id)
      hide();setup()
      $('[data-action="lineup-'+i+'"]').focus()
    }})
  }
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
  const next=a.startsWith('team')?'pick'+a[4]:a
  ui.querySelector('[data-action="'+next+'"]')?.focus({preventScroll:true})
})
document.addEventListener('input',e=>{
  if(e.target.id==='scrub'){
    if(replay.reviewSide)reviewAction(replay,'tag',ui)
    replay.seek(+e.target.value*replay.saved.duration)
    replay.paused=true
    $('[data-action="toggle-replay"]').textContent='Play'
  }
  if(e.target.dataset.level){
    const key=e.target.dataset.level,value=e.target.valueAsNumber
    if(key==='tracks')music.volume=value/100
    else{
      config[key]=value
      persist(config);applyPreferences()
      if(key==='crowd')clips.crowd.volume=.36*value/100
    }
    e.target.nextElementSibling.textContent=value+'%'
    return
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='watch-speed'&&opts.watching){opts.watchSpeed=+e.target.value;return}
  if(e.target.id==='live-difficulty'&&game&&!game.opts.multiplayer&&overlay==='paused'){
    const level=Number(e.target.value)
    if(![0,1,2].includes(level))return
    opts.level=game.opts.level=level
    dirty=-1
    if(!game.play&&view.screen)view.strikeZone(game)
    return
  }
  if(e.target.id==='restore-profile')return restoreAccount(e.target.files[0])
  if(e.target.id==='net-team')return sendRoom({type:'club',id:e.target.value})
  const {setting}=e.target.dataset
  if(setting){
    config[setting]=e.target.type==='checkbox'?e.target.checked:e.target.value
    persist(config);applyPreferences();view.configure(config)
    if(game&&setting==='station')tuneIn()
    if(game)game.opts.adaptive=config.adaptive
    if(!config.announcer){booth.stop();fieldMic.stop()}
    if(game)dirty=-1
    return
  }
  if(e.target.id==='speed'){const speed=Number(e.target.value);stopStudy();replay.speed=speed;e.target.value=String(speed);e.target.blur()}
  if(e.target.id==='camera'){
    stopStudy()
    autoCut=e.target.value==='Walk-off'
    if(replay.reviewSide)reviewAction(replay,'tag',ui)
    if(replay.baseline)reviewAction(replay,'baseline',ui)
    if(replay.pitchLab)reviewAction(replay,'pitch',ui)
    replay.angle=autoCut?'Director':e.target.value
    if(replay.angle==='Zone'){
      replay.seek(replay.saved.pitch.wind-.34);replay.paused=false
      $('[data-action=toggle-replay]').textContent='Pause'
    }
    if(replay.angle==='Contact'){replay.seek(Math.max(0,replay.saved.contact-.63));replay.paused=false;$('[data-action=toggle-replay]').textContent='Pause'}
    view.lastPlay=null;e.target.blur()}
  if(e.target.tagName==='SELECT'&&e.target.closest('.menu')){
    const {id,value}=e.target
    opts[id]=Number(value);setup()
    $('#'+id).focus({preventScroll:true})
  }
})
const code=e=>command(config,e.key)
window.addEventListener('keydown',e=>{
  if(overlay==='universe'){
    if(e.key==='Escape'&&e.target.tagName!=='SELECT')ui.querySelector('[data-u="exit"]')?.click()
    return
  }
  if(ui.querySelector(':popover-open'))return
  if(homeScreen&&!homeScreen.title&&!overlay&&(e.key==='/'||(e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey)))){
    e.preventDefault()
    if(!e.repeat)quickFind()
    return
  }
  if(!overlay&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
    if(!game&&!homeScreen&&$('.menu')&&e.key==='Enter'&&e.shiftKey&&!e.repeat){
      e.preventDefault();return beginExhibition()
    }
    if(homeScreen){
      if(e.key==='Escape')return homeScreen.back()
      if(homeScreen.title&&e.key!=='Tab'&&!e.repeat){e.preventDefault();homeScreen.enter();return}
      if(!homeScreen.title&&['ArrowLeft','ArrowRight'].includes(e.key)){
        homeScreen.move(e.key==='ArrowLeft'?-1:1,true)
        return
      }
      if(!homeScreen.title&&['ArrowUp','ArrowDown','w','s'].includes(e.key)){
        e.preventDefault();homeScreen.move(['ArrowUp','w'].includes(e.key)?-1:1);return
      }
      if(['Enter',' '].includes(e.key)&&e.target.tagName!=='BUTTON'){
        e.preventDefault();if(!e.repeat)homeScreen.select()
        return
      }
    }else if(!game&&e.key==='Escape'&&$('.menu'))return mainMenu()
  }
  if(overlay==='playSettings'&&listening){
    e.preventDefault()
    if(e.key==='Escape'||remap(config,listening,e.key.toLowerCase())){
      const action=listening
      persist(config);options()
      $('[data-bind="'+action+'"]')?.focus()
    }
    return
  }
  if(overlay||e.metaKey||e.ctrlKey||e.altKey||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
  if(game&&!loading&&!replay.playing&&e.key.toLowerCase()==='c'&&e.shiftKey){
    e.preventDefault();if(!e.repeat)view.park.userData.chant();return
  }
  if(loading&&e.key.toLowerCase()==='n'){e.preventDefault();if(!e.repeat)nextScene();return}
  const k=code(e)
  if(!game){if(e.key==='Enter'&&!e.repeat&&$('.menu'))beginExhibition();return}
  if([' ','w','a','s','d','q','x','p','escape','1','2','3','4','b','e','t','r','f','shift','k','z','c','j'].includes(k)){
    e.preventDefault()
    if(!e.repeat){keys.add(k);press(k)}
  }
})
window.addEventListener('keyup',e=>keys.delete(code(e)))
window.addEventListener('blur',()=>{keys.clear();if(game?.opts.multiplayer)return holdKeys(keys);if(!overlay&&!replay.playing)pause()})
let pointerAim
const pointer=e=>{
  if(!game||loading||overlay||replay.playing||!view?.screen||game.play||e.target.closest('button'))return
  const [x,y]=view.aim(e.clientX,e.clientY)
  if(opts.multiplayer){
    pointerAim={type:'aim',x,y}
    if(e.type==='pointerdown'){sendRoom(pointerAim);pointerAim=null}
  }else game.aimAt(x,y)
}
let skipHide
function revealSkip(){
  const skip=ui.querySelector('.finish-skip')
  if(!skip)return
  skip.classList.add('revealed')
  clearTimeout(skipHide)
  skipHide=setTimeout(()=>skip.classList.remove('revealed'),1900)
}
window.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&game&&hasFinish(game))revealSkip()
})
canvas.addEventListener('pointermove',pointer)
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||overlay||!game)return
  if(hasFinish(game)){revealSkip();return}
  pointer(e);keys.add(' ');press(' ')
})
window.addEventListener('pointerup',()=>keys.delete(' '))
function pollController(){
  const pad=config.pad&&navigator.getGamepads?.().find?.(p=>p?.connected&&p.mapping==='standard')
  const next=padState(pad)
  for(const key of next){
    if(priorPad.has(key))continue
    const panel=ui.querySelector(':popover-open')
    if(panel){
      if(key==='x')panel.hidePopover()
      else menuPad(panel,key)
      continue
    }
    if($('.cg')){
      if(key==='x')$('.cg [data-exit]')?.click()
      else menuPad($('.cg'),key)
      continue
    }
    if(overlay==='universe'&&$('.universe')){
      if(key==='x')$('.universe [data-u="exit"]')?.click()
      else menuPad($('.universe'),key)
      continue
    }
    if(homeScreen&&!overlay){
      if(key==='x'&&!homeScreen.title)homeScreen.back()
      if(homeScreen.title){homeScreen.enter();break}
      if(key==='a'||key==='3')homeScreen.move(-1,true)
      if(key==='d'||key==='1')homeScreen.move(1,true)
      if(key==='w'||key==='2')homeScreen.move(-1)
      if(key==='s'||key==='4')homeScreen.move(1)
      if(key===' '||key==='p')homeScreen.select()
    }else if(!overlay&&!game&&key==='p'&&$('.menu'))beginExhibition()
    else if(!overlay&&!game&&key==='x'&&$('.menu'))mainMenu()
    else if(!overlay&&!game&&$('.menu'))menuPad($('.menu'),key)
    else if(['picker','scout-report','lineup-editor','paused','dugout','boxscore','videoBoard'].includes(overlay)){
      if(key==='x')closeOverlay()
      else if(overlay==='paused'&&key==='p')hide()
      else menuPad($('dialog'),key)
    }
    else if(!overlay&&game?.phase==='final'&&$('.final'))menuPad($('.final'),key)
    else if(!overlay&&game)press(key)

  }
  priorPad=next
}
window.addEventListener('pagehide',()=>{if(game&&!loading)saveGame(game)})
function frame(now){
  requestAnimationFrame(frame)
  const dt=Math.min(.085,Math.max(0,(now-last)/1000))
  last=now
  if(document.hidden)return
  // Other windows and the film viewer don't need a second stadium render.
  if(!game&&!scene&&!overlay&&document.querySelector('.story-cinema[open]'))return
  if(!game&&!scene&&(!overlay||overlay==='tour')&&!document.hasFocus()){
    if(now-lastPaint<333)return
    if(overlay==='tour')lastPaint=now
  }
  pollController()
  if(overlay==='tour')return view.render(null,now/1000,dt)
  if(overlay)return
  music.duck(booth.active,dt)
  if(scene){
    const age=Math.max(.001,(now-scene.start)*.001)
    // Keep the final chord when media decoding starts a little late.
    const playingStretch=scene.type==='stretch'&&currentOrgan&&!currentOrgan.ended&&!currentOrgan.paused
    if(age>=scene.duration&&(!playingStretch||age>=scene.duration+4))return endScene()
    if(scene.type==='online'){
      updateOnlineIntro(age)
      return view.openingShot(age,dt)
    }
    if(scene.type==='interview')updateInterview(age)
    const value=scene.type==='interview'?{...scene,age}:age
    view.render(Object.assign(Object.create(game),{[scene.type]:value,...(scene.type==='stretch'?{age}:{})}),game.time+age,dt)
    return
  }
  if(game?.phase==='loading')return
  if(game&&!clips.crowd.paused){
    const pre=view.pregame
    const swell=pre?.side===1?(pre.part==='team'?.55:pre.featured?.64*Math.exp(-((pre.age-3.58)**2)/.42):0):0
    const between=!pre&&!booth.active&&!music.active&&(game.phase==='ready'||game.phase==='result'&&!game.play)
    const bed=between?.058+.018*Math.sin(now*.0012):0
    const volume=pre?.part==='anthem'?.035:swell+bed+crowdLevel(game,now/1000,music.active)*(booth.active?.56:fieldMic.active?.78:1)
    const boost=pre?.part==='anthem'?1:opts.championship?1.42:isRivalry(opts)?1.23:1
    fieldAudio.crowdAt(game.active&&game.ball?game.ball[0]:0)
    const delta=clamp(volume*boost)*(config.crowd??100)/100-clips.crowd.volume
    clips.crowd.volume+=delta*(1-Math.exp(-dt*(delta>0?4.5:1.3)))
  }
  if(!game&&now-lastPaint<42)return
  lastPaint=now
  if(replay.playing){
    const preview=!cut&&!replay.pitchLab&&!replay.baseline&&!replay.reviewSide&&$('.preview-angles')?.dataset.preview
    const angle=preview||(autoCut?walkoffShot(replay.saved,replay.time):replay.angle)
    const focus=angle==='Contact'&&!replay.pitchLab&&!replay.baseline&&!replay.reviewSide
    const near=!study&&focus&&Math.abs(replay.time-replay.saved.contact)<.18
    const gap=replay.time-(replay.saved.contact??-20)
    let delta=near&&!cut?dt*(Math.abs(gap)<.036?.079:.34):dt
    const director=!preview&&!cut&&!study&&!replay.pitchLab&&!replay.baseline&&!replay.reviewSide&&angle==='Director'
    const close=replay.saved.review
    const reviewGap=replay.time-(close?.at??-2)
    if(director&&!near&&replay.speed>=.75){
      const proximity=clamp(Math.min(Math.abs(reviewGap)/.39,Math.abs(replay.time-catchAt)/.3,Math.abs(replay.time-(replay.saved.impactAt??-2))/.52))
      delta*=.48+.52*proximity*proximity*(3-2*proximity)
    }
    if(director&&replay.saved.arc&&replay.speed>=.75){
      const landing=gap-(replay.saved.arc.air??Infinity)
      const ramp=clamp(Math.min(Math.abs(gap)/.35,Math.abs(landing)/.47))
      delta*=.28+.72*ramp*ramp*(3-2*ramp)
    }
    if(cut)delta=Math.min(delta,Math.max(0,(cut.end-replay.time)/replay.speed))
    const sample=replay.advance(delta)
    if(!sample){
      if($('.cut-room section:not([hidden])')){
        replay.playing=true;replay.paused=true;replay.seek(replay.saved.duration)
        $('[data-action=toggle-replay]').textContent='Play'
        return
      }
      if(reel.length)playClip(reel.shift())
      else{
        if(reelLength)announce(opts.time===2?'roundup-9':'host-31')
        endReplay()
      }
      return
    }
    sample.station=game.station
    sample.director=director
    sample.infieldFilm=director&&replay.saved.infieldFilm
    sample.reviewGap=reviewGap
    reviewFrame(sample,replay,ui)
    if(director&&close&&close.base!==1&&reviewGap>-.78&&reviewGap<.64&&sample.play)sample.lineCam=close
    if(cut&&!$('#clip-score').checked)sample.arc=null
    sample.impactOffset=replay.time-(replay.saved.contact??-20)
    sample.contactCam=focus&&replay.time<replay.saved.contact+.18
    const catchWindow=director&&catchAt>=0&&replay.time>=catchAt-.72&&replay.time<=catchAt+.46
    sample.catchFocus=catchWindow?catchIndex:null
    sample.replayAngle=director?playCamera(replay.saved,sample,replay.time,catchWindow):angle
    sample.replaySeek=replay.discontinuity;replay.discontinuity=false
    $('#scrub').value=clamp(replay.time/replay.saved.duration)
    view.render(sample,sample.time,replay.paused?0:delta*replay.speed)
    if(!cut)study?.frame()
    if(cut){
      cut.recording?.draw(replay.time)
      if(replay.time>=cut.end-.0001)stopCut()
    }
    return
  }
  if(loading){
    // Use wall time for the tour so the booth and camera stay in sync on slower GPUs.
    const elapsed=(now-openTime)*.001,prior=view.pregame
    if(deskStage>=0){
      if(elapsed<0){
        const stage=elapsed< -6.29?0:elapsed< -2.66?1:2
        if(stage!==deskStage){
          deskStage=stage
          announce(deskCue(game,stage),true)
        }
        return view.openingShot(elapsed+10.2,dt)
      }
      $('.park-opening')?.remove()
      deskStage=-1
      booth.stop()
    }
    loading=clamp(elapsed/plan.duration,.001,1)
    const cue=view.pregame=frameAt(plan,elapsed)
    const next=cue.source==null?cue.at:chapters.findLastIndex(t=>cue.source>=t)
    if(next!==chapter){
      chapter=next
      if(cue.part==='anthem'){
        booth.stop();fieldMic.stop()
        if(!muted){
          anthem.muted=false;anthem.currentTime=Math.max(0,cue.age-.2)
          anthem.play().catch(()=>{})
        }
      }else if(prior?.part==='anthem'){stopCeremony();sound('cheer')}
      const [club,kicker,title,caption]=ceremonyCard(game,cue)||introCard(game,next)
      $('.walkup').classList.toggle('flyover',next!==3)
      $('.venue-intro').innerHTML=logo(club)+'<div><small>'+kicker+'</small><h2>'+title+'</h2><strong>'+caption+'</strong></div>'
      if(next===2&&!opts.records)$('.venue-intro strong').textContent=view.park.userData.tour.site.name+' · '+opts.home.city
      broadcastPanel($('.walkup'),game,cue,next)
    }
    if(cue.part==='anthem'||prior?.part==='anthem'){
      $('.venue-intro').style.opacity=cue.part==='anthem'&&cue.age>=flyoverAt-.4&&cue.age<flyoverAt+9?'0':''
    }
    if(cue.part==='anthem'&&!muted&&cue.age>=flyoverAt&&cue.age<flyoverAt+8&&
      (prior?.part!=='anthem'||prior.age<flyoverAt)){
      jets.muted=false;jets.currentTime=cue.age-flyoverAt
      jets.play().catch(()=>{})
    }
    while(rundown.length&&rundown[0][0]<=elapsed){
      const [at,sequence]=rundown.shift()
      if(elapsed-at<1.2)announce(sequence,true)
    }
    if(cue.part==='firstPitch'&&prior?.part===cue.part&&prior.age<3.51&&cue.age>=3.51){
      sound('mitt');sound('cheer')
    }
    if(cue.side===1&&prior?.at===cue.at){
      const catches=cue.part==='throwdown'?[1.62,3.64]:[1.62,3.28]
      if(catches.some(at=>prior.age<at&&cue.age>=at&&cue.age-at<.23))sound('mitt')
    }
    $('.progress b').style.width=loading*100+'%'
    $('.progress').setAttribute('aria-valuenow',Math.round(100*clamp(loading)))
    if(loading>=1)resumeFromIntro()
  }
  if(game?.opts.multiplayer){
    if(loading)return view.render(game,(loading-1)*plan.duration,dt,loading)
    if(roomBusy||game.phase==='loading')return
    holdKeys(new Set([...keys,...priorPad]))
    if(pointerAim){sendRoom(pointerAim);pointerAim=null}
    if(game.pitchStarted){music.fadeOut(420);game.pitchStarted=false}
    refresh()
    if(scene||replay.playing)return
    const frame=fieldFrame(game)
    view.render(frame,frame.time,dt)
    return
  }
  if(game&&!loading){
    previewHitter(game)
    const held=opts.watching||game.managing||game.path&&game.hitting&&game.autoBat?new Set():priorPad.size?new Set([...keys,...priorPad]):keys
    // Don't fast-forward through the swing window after a delayed frame.
    // Keep 120 Hz collision steps, with at most four per displayed pitch frame.
    const batting=game.hitting&&game.phase==='delivery'&&!opts.watching
    steps+=batting?Math.min(dt,4/120):dt*(opts.watching?opts.watchSpeed||1:1)
    while(steps>=1/120){
      game.tick(1/120,held)
      if(game.phase==='delivery'&&game.age<1/120+.0001&&game.age>0){music.fadeOut(420)}
      replay.record(game)
      steps-=1/120
    }
    if(opts.warmup&&game.drill.pitches>=6&&(game.phase==='result'&&game.age>.56||game.phase==='ready')){
      showOverlay('confirm','<h2>Warmup complete</h2><p>'+game.drill.success+' '+(game.hitting?'home runs':'strikes')+' in six pitches</p><div class="actions">'+btn('take-field','Start game','Play ball','primary')+btn('pregame-bat','Bat again','Batting')+btn('pregame-pitch','Pitch again','Pitching')+'</div>')
      return
    }
    if(config.autoReplay&&config.presentation==='Full'&&!opts.practice&&game.phase==='result'&&!game.decision?.automatic&&!game.reviewResult&&game.age>1.12&&
       !game.walkoff&&replay.saved?.spectacular&&!replay.saved.shown&&!game.moundVisit){
      const clip=replay.saved
      clip.shown=true;replay.angle='Director'
      startReplay()
      const catchFrame=clip.frames.find(f=>f.play?.pickup)
      const highlight=clip.review?.at??(catchFrame?catchFrame.time-clip.start:null)
      if(highlight!=null)replay.seek(Math.max(0,highlight-(clip.review?2.15:1.65)))
      if(clip.recap)announce(clip.recap,true)
      return
    }
    if(game.phase==='result'&&game.play?.firstHomer&&game.age>game.play.followTime+3&&!game.play.milestoneCalled){
      game.play.milestoneCalled=true;announce('roundup-8',true)
    }
    refresh()
    if(scene||replay.playing)return
  }
  // Keep input and scoring on fixed ticks. Show the fractional flight
  // between ticks so a 90 or 144 Hz screen gets a continuous pitch.
  const offset=!loading&&game?.phase==='delivery'?steps:0
  view.render(game,game?(loading?(loading-1)*plan.duration:game.time+offset):now/1000,dt,loading)
}
ui.innerHTML='<div class="pregame splash">'+brand+'<div class="progress"><b></b></div></div>'
async function boot(){
  try{
    await Promise.all([document.fonts.load('italic 900 48px "Barlow Condensed"'),document.fonts.load('700 20px Barlow')])
    view=new View(canvas);view.configure(config)
    loaded=true
    const search=new URLSearchParams(location.search)
    const park=search.get('park')
    const club=teams.find(t=>t.id===park)
    if(import.meta.env.DEV&&search.has('stretch')){
      const home=teams.find(t=>t.id==='VA'),away=teams.find(t=>t.id==='AK')
      view.setPark(home,0)
      overlay='stretchDemo'
      ui.innerHTML=`<div class="pregame">${brand}<h2>Alaska at Virginia</h2>
        <span>Top of the 7th · 2 outs · 0–2</span>
        <div class="actions"><button class="primary" id="watch-seventh">Watch from the 7th</button>
        <button id="play-stretch">Play the stretch now</button></div></div>`
      const watch=stretchDemo=>start({home,away,stretchDemo,watching:true,user:1,level:0,time:0,innings:9})
      $('#watch-seventh').onclick=()=>watch('seventh')
      $('#play-stretch').onclick=()=>watch('song')
    }else if(search.has('room')){
      setup();openLobby();$('#lobby-code').value=search.get('room').slice(0,5).toUpperCase()
      $('#lobby-status').textContent='Select Join lobby to accept this invite.'
    }else if(club){
      hide();clearTimeout(parkTimer);overlay='tour'
      const angle=new Map([['downtown',13],['skyline',1],['landmark',11],['entrance',7],['shops',15],['tailgate',16],['suites',18],['rooftop',21],['cookout',22],['upper',23],['fans',24],['concourse',25],['renovation',26],['lawn',27],['dugout',2],['bullpen',3]]).get(search.get('view'))
      const light=['golden','day','night'].indexOf(search.get('light'))
      const aurora=club.id==='AK'&&angle!==13
      openTour(ui,view,club,light>=0?light:aurora?2:opts.time,mainMenu,angle??(aurora?1:club.id==='VA'?6:0))
    }else mainMenu(true)
    view.render(null,performance.now()*.001,0)
    requestAnimationFrame(frame)
  }catch(err){
    console.error(err)
    ui.innerHTML='<div class="pregame">'+brand+'<h2>Unable to open the ballpark</h2><p>Enable WebGL 2 and hardware acceleration in your browser, then reload.</p><p id="reason"></p></div>'
    $('#reason').textContent=err.message
  }
}
boot()
