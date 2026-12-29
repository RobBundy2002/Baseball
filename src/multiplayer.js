import {Game,clamp,mix} from './game.js'

export function recovery(){
  try{const r=JSON.parse(sessionStorage.getItem('slb:room'));if(r?.server===endpoint())return r}catch{}
}
export function endpoint(){
  if(import.meta.env.VITE_MULTIPLAYER_URL)return import.meta.env.VITE_MULTIPLAYER_URL
  const url=new URL('/multiplayer',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  if(import.meta.env.DEV)url.port='3001'
  return url.href
}
let probe,socket,room,timer,turn,held='',retryUntil=0
export function sendRoom(m){
  if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({...m,turn}))
}
export function closeRoom(){
  clearTimeout(timer);clearInterval(probe)
  if(room)try{sessionStorage.removeItem('slb:room')}catch{}
  sendRoom({type:'leave'})
  const old=socket
  room=socket=null;held='';turn=undefined;retryUntil=0
  old?.close()
}
export function connectLobby(request,receive){
  closeRoom()
  let attempts=0
  function open(){
    let ws
    try{ws=socket=new WebSocket(endpoint())}
    catch{return receive({type:'error',message:'This site needs a secure lobby server.'})}
    const deadline=setTimeout(()=>{if(ws===socket&&ws.readyState===WebSocket.CONNECTING)ws.close()},room?.playing?8000:35000)
    ws.onopen=()=>{clearTimeout(deadline);if(ws===socket)sendRoom(room?{type:'resume',code:room.code,token:room.token,auth:request.auth}:request)}
    ws.onmessage=e=>{
      if(ws!==socket)return
      const m=JSON.parse(e.data)
      if(m.type==='joined'){room=m;attempts=0;retryUntil=0;clearInterval(probe)
        sendRoom({type:'ping',at:Date.now()})
        probe=setInterval(()=>sendRoom({type:'ping',at:Date.now()}),3000)}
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
      if(m.type==='start'){
        room.playing=true
        if(room.token)try{sessionStorage.setItem('slb:room',JSON.stringify({server:endpoint(),code:room.code,token:room.token}))}catch{}
      }
      if(m.type==='ended'||m.type==='record'||m.type==='error')try{sessionStorage.removeItem('slb:room')}catch{}
      receive(m)
    }
    ws.onclose=()=>{
      clearTimeout(deadline)
      if(ws!==socket)return
      clearInterval(probe)
      socket=null;held='';turn=undefined
      if(room?.playing&&room.token){
        retryUntil||=Date.now()+87000
        if(Date.now()<retryUntil){
          receive({type:'status',missing:true,paused:[],reconnecting:true,retrySeconds:Math.ceil((retryUntil-Date.now())/1000)})
          timer=setTimeout(open,Math.min(4300,550*1.55**attempts++)+Math.random()*160)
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

export function onlineGame({teams,side,options,ranked,round,deskSeed},sound){
  const players=teams.map(t=>[...t.roster,...t.bench,...t.pen])
  const opts={...options,away:teams[0],home:teams[1],user:Math.max(side,0),multiplayer:true,ranked,round,deskSeed,derby:options.onlineDerby?{}:undefined}
  const byId=new Map(players.flat().map(p=>[p.id,p]))
  return Object.assign(Object.create(Game.prototype),{opts,teams,players,sound,byId,cameraId:{},stats:new Map(),
    events:[],heat:[],atBats:[],phase:'loading'})
}

// Keep the same play and runner objects between frames for the follow camera,
// commentary triggers and player animation. Player data comes from the server.
const motion=new WeakMap()
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
function previousFrame(g,next){
  const gap=next.time-g.time,p=g.play,q=next.play
  if(!g.active||next.phase!=='live'||!p||!q||gap<=0||gap>.135||p.holder!==q.holder||
     p.throw?.from!==q.throw?.from||p.throw?.base!==q.throw?.base||p.runners.length!==q.runners.length){
    motion.delete(g);return
  }
  const previous=motion.get(g)
  motion.set(g,{start:performance.now(),gap,fielders:g.fielders,ball:g.ball,time:g.time,age:g.age,
    flight:p.throw?.elapsed,positions:p.runners.map(r=>[r.pos,r.meters??0]),
    actors:previous?.actors||p.runners.map(()=>({}))})
}
// Only smooth fielding. Keep pitch timing and input on the newest server clock.
export function fieldFrame(g,now=performance.now()){
  const a=motion.get(g)
  if(!a||!g.active)return g
  const t=clamp((now-a.start)/(1000*Math.min(.06,a.gap)))
  const frame=Object.create(g),p=g.play
  frame.time=mix(a.time,g.time,t);frame.age=mix(a.age,g.age,t)
  frame.fielders=a.fielders.map((x,i)=>blend(x,g.fielders[i],t))
  if(a.ball&&g.ball)frame.ball=blend(a.ball,g.ball,t)
  frame.play=Object.create(p);frame.play.token=p
  if(p.throw)frame.play.throw={...p.throw,elapsed:mix(a.flight,p.throw.elapsed,t)}
  frame.play.runners=p.runners.map((r,i)=>Object.assign(a.actors[i],r,{
    pos:mix(a.positions[i][0],r.pos,t),meters:mix(a.positions[i][1],r.meters??0,t)}))
  return frame
}

export function updateGame(g,m){
  previousFrame(g,m.state)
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
