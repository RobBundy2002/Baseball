import {WebSocketServer} from 'ws'
import {randomInt,randomBytes} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {Match,setup} from './match.js'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')
const token=()=>randomBytes(24).toString('hex')
const send=(ws,m)=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))}
const both=(room,m)=>room.peers.forEach(ws=>send(ws,m))
const error=(ws,message)=>send(ws,{type:'error',message})
const blocked=r=>r.paused.size||!r.peers.every(Boolean)||!r.ready.every(Boolean)
function broadcast(r){
  const frame=r.match.frame()
  r.peers.forEach((ws,i)=>send(ws,{...frame,aim:r.match.aims[i]}))
}
function status(r){
  both(r,{type:'status',missing:!r.peers.every(Boolean),paused:[...r.paused],loading:!r.ready.every(Boolean)})
  r.match.inputs=[new Set(),new Set()]
  r.last=performance.now()
}
function launch(r,side){
  const {game:g}=r.match
  send(r.peers[side],{type:'start',side,teams:g.teams,options:r.options})
  r.match.sent=null
  broadcast(r)
  status(r)
}
export function attachLobby(server){
  const rooms=new Map()
  const wss=new WebSocketServer({server,path:'/multiplayer',maxPayload:2048})
  function end(r,message){
    rooms.delete(r.code)
    both(r,{type:'ended',message})
    for(const peer of r.peers)peer?.close()
  }
  wss.on('connection',(ws,req)=>{
    // Only offer a LAN address to a browser on the server machine itself.
    const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
      &&/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
    const lan=local&&Object.values(networkInterfaces()).flat().find(n=>n.family==='IPv4'&&!n.internal&&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address))
    const inviteBase=lan?'http://'+lan.address+':'+req.socket.localPort+'/Baseball/':undefined
    let room,side,last=Date.now(),count=0
    ws.alive=true
    ws.on('pong',()=>{ws.alive=true})
    ws.on('error',()=>ws.terminate())
    ws.on('message',raw=>{
      if(Date.now()-last>1000){last=Date.now();count=0}
      if(++count>240)return ws.close(1008)
      let m
      try{m=JSON.parse(raw)}catch{return ws.close(1007)}
      if(!m||typeof m.type!=='string')return
      if(!room){
        if(m.type==='host'){
          const options=setup(m.options)
          if(!options||rooms.size>=128)return error(ws,'Could not create a room. Check the selected teams.')
          let id
          do{id=code()}while(rooms.has(id))
          room={code:id,peers:[null,null],tokens:[token(),token()],ready:[false,false],options,
            paused:new Set(),expires:Date.now()+900000}
          rooms.set(id,room)
          side=options.user
        }else if(m.type==='join'||m.type==='resume'){
          const target=rooms.get(m.code)
          if(!target)return error(ws,'Room not found. Check the code or create a new room.')
          side=m.type==='resume'?target.tokens.indexOf(m.token):1-target.options.user
          if(side<0||target.peers[side]||target.match&&m.type!=='resume')return error(ws,'That room is full or already playing.')
          room=target
        }else return
        room.peers[side]=ws
        send(ws,{type:'joined',side,inviteBase,code:room.code,token:room.tokens[side],options:room.options})
        if(room.match){
          if(room.peers.every(Boolean))room.expires=Date.now()+10800000
          launch(room,side)
        }else both(room,{type:'lobby',full:room.peers.every(Boolean)})
        return
      }
      if(room.peers[side]!==ws||!rooms.has(room.code))return
      if(m.type==='leave')return end(room,'Your friend left the room.')
      if(!room.match){
        if(m.type!=='start'||side!==room.options.user||!room.peers.every(Boolean))return
        room.match=new Match(room.options)
        room.expires=Date.now()+10800000
        for(const i of [0,1])launch(room,i)
        return
      }
      if(m.type==='ready'&&!room.ready[side]){room.ready[side]=true;status(room);return}
      if(m.type==='pause'&&typeof m.value==='boolean'){
        if(m.value)room.paused.add(side)
        else room.paused.delete(side)
        status(room);return
      }
      if(!blocked(room)&&room.match.game.phase!=='final'){
        room.match.control(side,m)
        if(room.match.game.phase==='final')broadcast(room)
      }
    })
    ws.on('close',()=>{
      if(!room||rooms.get(room.code)!==room||room.peers[side]!==ws)return
      room.peers[side]=null
      if(!room.match||room.match.game.phase==='final')return end(room,'Your friend left the room.')
      room.ready[side]=false
      room.paused.delete(side)
      room.expires=Date.now()+45000
      status(room)
    })
  })
  const timer=setInterval(()=>{
    for(const r of rooms.values()){
      if(Date.now()>r.expires){end(r,'Room expired. Create a new room to play again.');continue}
      if(!r.match||blocked(r)||r.match.game.phase==='final')continue
      const now=performance.now()
      if(r.peers.some(ws=>ws.bufferedAmount>256000)){r.last=now;continue}
      if(now-r.last>250)r.last=now-250
      try{
        while(now-r.last>=1000/120&&r.match.game.phase!=='final'){
          r.match.step(1/120)
          r.last+=1000/120
        }
        broadcast(r)
      }catch(e){console.error(e);end(r,'The game stopped. Start a new room.')}
    }
  },1000/30)
  const ping=setInterval(()=>{
    for(const ws of wss.clients){
      if(!ws.alive){ws.terminate();continue}
      ws.alive=false;ws.ping()
    }
  },15000)
  wss.on('close',()=>{clearInterval(timer);clearInterval(ping)})
  return wss
}
