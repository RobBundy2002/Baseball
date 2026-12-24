import {Game} from './game.js'

function endpoint(){
  if(import.meta.env.VITE_MULTIPLAYER_URL)return import.meta.env.VITE_MULTIPLAYER_URL
  const url=new URL('/multiplayer',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  if(import.meta.env.DEV)url.port='3001'
  return url.href
}
let socket,room,timer,turn,held='',retryUntil=0
export function sendRoom(m){
  if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({...m,turn}))
}
export function closeRoom(){
  clearTimeout(timer)
  sendRoom({type:'leave'})
  const old=socket
  room=socket=null;held='';turn=undefined;retryUntil=0
  old?.close()
}
export function connectLobby(request,receive){
  closeRoom()
  function open(){
    let ws
    try{ws=socket=new WebSocket(endpoint())}
    catch{return receive({type:'error',message:'This site needs a secure lobby server.'})}
    ws.onopen=()=>{if(ws===socket)sendRoom(room?{type:'resume',code:room.code,token:room.token}:request)}
    ws.onmessage=e=>{
      if(ws!==socket)return
      const m=JSON.parse(e.data)
      if(m.type==='joined'){room=m;retryUntil=0}
      if(m.type==='state'){
        if(turn!==m.turn)held=''
        turn=m.turn
      }
      if(m.type==='status')held=''
      if(m.type==='ended'||m.type==='error'){
        const playing=room?.playing||retryUntil
        closeRoom()
        if(playing)m.type='ended'
      }
      if(m.type==='start')room.playing=true
      receive(m)
    }
    ws.onclose=()=>{
      if(ws!==socket)return
      socket=null
      if(room?.playing){
        retryUntil||=Date.now()+42000
        if(Date.now()<retryUntil){
          receive({type:'status',missing:true,paused:[],reconnecting:true})
          timer=setTimeout(open,1200)
          return
        }
      }
      receive({type:room?.playing?'ended':'error',message:'Lobby disconnected. Open the same multiplayer site on both devices.'})
      closeRoom()
    }
  }
  open()
}
export function holdKeys(keys){
  const value=[...keys].sort().join(',')
  if(value===held)return
  held=value
  sendRoom({type:'keys',keys:[...keys]})
}

export function onlineGame({teams,side,options},sound){
  const players=teams.map(t=>[...t.roster,...t.bench,...t.pen])
  const opts={...options,away:teams[0],home:teams[1],user:side,multiplayer:true}
  const byId=new Map(players.flat().map(p=>[p.id,p]))
  return Object.assign(Object.create(Game.prototype),{opts,teams,players,sound,byId,cameraId:{},stats:new Map(),
    events:[],heat:[],atBats:[],phase:'loading'})
}

// Keep the same play and runner objects between frames for the follow camera,
// commentary triggers and player animation. Player data comes from the server.
export function updateGame(g,m){
  const {state,stats,sounds,events,atBats}=m
  if(stats){g.stats=new Map(stats);g.events=events;g.atBats=atBats}
  const athlete=id=>g.byId.get(id)||null
  state.on=state.on.map(athlete)
  state.winningRunner=athlete(state.winningRunner)
  const p=state.play,prev=g.play
  if(p){
    if(!p.dash)Object.assign(p,g.trajectory(p.speed,p.launch,p.initial,p.wall,p.conditions))
    for(let i=0;i<p.runners.length;i++){
      const r=p.runners[i]
      r.player=athlete(r.player)
      const prior=prev?.runners[i]
      if(prior&&prior.player===r.player)p.runners[i]=Object.assign(prior,r)
    }
    if(prev){
      for(const key of ['throw','pickup','callOff','delivery']){
        if(p[key]&&prev[key]&&p[key].at===prev[key].at&&p[key].from===prev[key].from)
          p[key]=Object.assign(prev[key],p[key])
      }
      state.play=Object.assign(prev,p)
    }
  }
  if(state.phase==='meter'&&state.half===g.opts.user)state.phase='ready'
  if(state.phase==='delivery'&&g.phase!=='delivery')g.pitchStarted=true
  Object.assign(g,state,{aim:m.aim})
  for(const key of sounds)g.sound(key)
}
