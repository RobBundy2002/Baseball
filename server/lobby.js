import {seasonDesk} from './seasons.js'
import {WebSocketServer} from 'ws'
import {randomInt,randomBytes} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {Match,setup} from './match.js'
import {league,chats,lineup} from './league.js'
import {teams} from '../src/data/teams.js'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')
const token=()=>randomBytes(24).toString('hex')
const send=(ws,m)=>{
  if(ws?.readyState!==1)return
  if(ws.bufferedAmount>1_000_000)return ws.terminate()
  ws.send(JSON.stringify(m))
}
const all=r=>[...r.peers,...r.watch]
const both=(r,m)=>all(r).forEach(ws=>send(ws,m))
const error=(ws,message)=>send(ws,{type:'error',message})
const blocked=r=>r.paused.size||!r.peers.every(Boolean)||!r.ready.every(Boolean)
const club=id=>teams.some(t=>t.id===id)
const standard={away:'AK',home:'VA',user:0,level:1,time:0,innings:3,clock:15}
function broadcast(r){
  const frame=r.match.frame()
  r.peers.forEach((ws,i)=>{
    // Routine intermediate frames can be skipped on a slow connection.
    // Always deliver scoring, transitions and audio events to both players.
    if(!ws||ws.bufferedAmount>96000&&!frame.stats&&!frame.sounds.length&&ws.turn===frame.turn)return
    ws.turn=frame.turn;send(ws,{...frame,aim:r.match.aims[i]})
  })
  for(const w of r.watch)if(w.bufferedAmount<192000)send(w,{...frame,aim:[0,0]})
}
function status(r){
  both(r,{type:'status',missing:!r.peers.every(Boolean),paused:[...r.paused],loading:!r.ready.every(Boolean)})
  r.match.inputs=[new Set(),new Set()]
  r.last=performance.now()
}

export function attachLobby(server,dir,store,rankings){
  const rooms=new Map(),cups=new Map(),queue=new Set(),db=league(dir,store,rankings)
  const wss=new WebSocketServer({server,path:'/multiplayer',maxPayload:8192})
  const busy=w=>[...queue].some(q=>w.profile===q.profile)||[...rooms.values()].some(r=>!r.scored&&r.players.includes(w.profile))
  const seasons=seasonDesk(dir,send,unique,(a,b,label)=>pair(a,b,'season',null,label),busy)
  function unique(){
    let id
    do{id=code()}while(rooms.has(id)||cups.has(id)||seasons.has(id))
    return id
  }
  function create(options){
    const r={code:unique(),peers:[null,null],players:[null,null],tokens:[token(),token()],watch:new Set(),
      ready:[false,false],custom:[null,null],consent:[false,false],rematch:new Set(),options,
      paused:new Set(),expires:Date.now()+900000}
    rooms.set(r.code,r)
    return r
  }
  function end(r,message){
    if(!rooms.delete(r.code))return
    seasons.release(r)
    both(r,{type:'ended',message})
    for(const w of all(r))if(w?.room===r){w.room=null;w.close()}
  }
  function lobby(r){
    both(r,{type:'lobby',full:r.peers.every(Boolean),options:r.options,players:r.players.map(db.badge),
      consent:r.consent,shared:r.custom.map(Boolean),ranked:!!r.ranked,private:!r.cup&&!r.queue})
  }
  function seat(w,r,side){
    w.room=r;w.side=side
    if(side<0)r.watch.add(w)
    else{r.peers[side]=w;r.players[side]=w.profile}
    send(w,{type:'joined',side,inviteBase:w.inviteBase,code:r.code,token:r.tokens[side],options:r.options})
  }
  function launch(r,w,resume=false){
    send(w,{type:'start',side:w.side,teams:r.match.game.teams,options:r.options,players:r.players.map(db.badge),
      ranked:r.ranked,round:r.round,resume,deskSeed:r.deskSeed})
    r.match.sent=null
  }
  function start(r){
    r.deskSeed=randomInt(65536)
    r.match=new Match(r.options,r.custom)
    r.expires=Date.now()+10800000;r.ready=[false,false];r.rematch.clear();r.paused.clear();r.scored=false
    all(r).forEach(w=>launch(r,w))
    broadcast(r);status(r)
  }
  function pair(a,b,mode,cup,round){
    const away=a.team,home=away===b.team?(away==='VA'?'NY':'VA'):b.team
    const r=create({...standard,away,home,innings:cup?1:3})
    r.cup=cup;r.round=round;r.queue=mode;r.ranked=mode==='ranked'
    for(const [i,w] of [a,b].entries()){
      queue.delete(w);w.cup=null
      seat(w,r,i)
    }
    start(r)
    return r
  }
  function findOpponent(ws){
    const spread=ws.mode==='ranked'?100+Math.floor((Date.now()-ws.queuedAt)/5000)*100:Infinity
    const gap=w=>Math.abs(w.profile.rating-ws.profile.rating)
    return [...queue].filter(w=>w.mode===ws.mode&&w.profile!==ws.profile&&w.readyState===1&&gap(w)<=spread)
      .sort((a,b)=>gap(a)-gap(b)||a.queuedAt-b.queuedAt)[0]
  }
  function settle(r,winner,reason='Final'){
    if(r.scored)return
    r.scored=true
    db.settle(r,winner,reason)
    seasons.release(r,winner,reason)
    r.peers.forEach((w,i)=>send(w,{type:'record',player:r.players[i],winner,reason,round:r.round}))
    r.expires=Date.now()+600000
    if(!r.cup||r.round==='Final')return
    const w=r.peers[winner]
    if(!w)return
    const cup=r.cup
    const rival=cup.winner
    if(rival?.readyState===1){
      const old=rival.room
      old.peers[rival.side]=null;r.peers[winner]=null
      pair(rival,w,'cup',cup,'Final')
    }else if(rival){
      send(w,{type:'notice',message:'Cup winner · finalist withdrew'})
    }else{
      cup.winner=w
      r.expires=Date.now()+10800000
      send(w,{type:'notice',message:'Semifinal won · Stay here for the final'})
    }
  }
  function completed(r){
    if(r.match.game.phase==='final'&&!r.scored){
      const [a,h]=r.match.game.runs
      settle(r,Number(h>a))
    }
  }
  function bracket(c){
    const full=c.members.length===4
    c.members.forEach((p,i)=>send(p,{type:'cup',code:c.code,host:!i,full,players:c.members.map(w=>db.badge(w.profile))}))
  }
  wss.on('connection',(ws,req)=>{
    const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
      &&/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
    const lan=local&&Object.values(networkInterfaces()).flat().find(n=>n.family==='IPv4'&&!n.internal&&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address))
    if(lan)ws.inviteBase='http://'+lan.address+':'+req.socket.localPort+'/Baseball/'
    let last=Date.now(),count=0,chatAt=0
    ws.alive=true
    ws.on('pong',()=>{ws.alive=true;ws.lag=Math.min(.115,(Date.now()-ws.pingAt)/1000)||0})
    ws.on('error',()=>ws.terminate())
    ws.on('message',raw=>{
      if(Date.now()-last>1000){last=Date.now();count=0}
      if(++count>240)return ws.close(1008)
      let m
      try{m=JSON.parse(raw)}catch{return ws.close(1007)}
      if(!m||typeof m.type!=='string')return
      if(m.type==='ping')return send(ws,{type:'pong',at:m.at})
      if(!ws.profile&&m.auth){
        ws.profile=db.identify(m.auth)
        if(ws.profile)db.presence(ws,ws.profile)
      }
      if(m.type==='directory'&&ws.profile&&Date.now()-(ws.listed||0)>500){ws.listed=Date.now();return db.directory(ws,ws.profile,m.ids)}
      if(m.type==='leave')return ws.close()
      if(ws.cup){
        const c=ws.cup
        if(m.type==='start'&&ws===c.members[0]&&c.members.length===4){
          cups.delete(c.code)
          const [a,b,x,y]=c.members
          pair(a,b,'cup',c,'Semifinal');pair(x,y,'cup',c,'Semifinal')
          c.members=[]
        }
        return
      }
      if(queue.has(ws))return
      if(ws.season||!ws.room&&(m.type==='season'||m.type==='join'&&seasons.has(m.code))){
        return seasons.handle(ws,m,club(m.team)?m.team:'VA')
      }
      if(!ws.room){
        if(rooms.size+queue.size+cups.size>=128&&['queue','host','cup'].includes(m.type))return error(ws,'Server busy. Try again later.')
        if(m.type==='queue'||m.type==='cup'||m.type==='join'&&cups.has(m.code)){
          if(!ws.profile)return error(ws,'Create a player profile first.')
          ws.team=club(m.team)?m.team:'VA'
          if(m.type==='queue'){
            if([...queue].some(w=>w.profile===ws.profile)||[...rooms.values()].some(r=>!r.scored&&r.players.includes(ws.profile)))
              return error(ws,'Finish or rejoin your current game before queuing.')
            ws.mode=m.ranked?'ranked':'casual'
            ws.queuedAt=Date.now()
            const rival=findOpponent(ws)
            if(rival)return pair(rival,ws,ws.mode)
            queue.add(ws)
            return send(ws,{type:'queued',mode:ws.mode})
          }
          const c=m.type==='cup'?{code:unique(),members:[]}:cups.get(m.code)
          if(c.members.length>=4||c.members.some(w=>w.profile===ws.profile))return error(ws,'Cup full or already entered.')
          c.members.push(ws);ws.cup=c;cups.set(c.code,c);return bracket(c)
        }
        if(m.type==='host'){
          const o=setup(m.options)
          if(!o)return error(ws,'Check the selected teams.')
          seat(ws,create(o),o.user)
        }else if(['join','resume','watch'].includes(m.type)){
          const r=rooms.get(m.code)
          if(!r)return error(ws,'Room not found. Check your code.')
          if(m.type==='watch'){
            if(r.watch.size>=8||r.consent.some(Boolean)||r.scored)return error(ws,'Spectating unavailable in this room.')
            seat(ws,r,-1)
          }else{
            const i=m.type==='resume'?r.tokens.indexOf(m.token):1-r.options.user
            if(i<0||r.peers[i]||r.match&&m.type!=='resume'||r.scored)return error(ws,'Room full or in progress.')
            if(m.type==='resume'&&r.players[i]&&r.players[i]!==ws.profile)return error(ws,'Sign in with the original player.')
            seat(ws,r,i)
          }
          if(r.match){
            if(ws.side>=0&&r.peers.every(Boolean))r.expires=Date.now()+10800000
            launch(r,ws,true);broadcast(r);status(r)
            return
          }
        }else return
        lobby(ws.room);return
      }
      const r=ws.room,side=ws.side
      if(side<0||r.peers[side]!==ws||!rooms.has(r.code))return
      if(r.match&&m.type==='chat'&&Number.isInteger(m.index)&&chats[m.index]&&Date.now()-chatAt>1400){
        chatAt=Date.now();both(r,{type:'chat',side,message:chats[m.index]});return
      }
      if(!r.match){
        const team=side?'home':'away'
        if(m.type==='club'&&club(m.id)){
          if(m.id===r.options[side?'away':'home'])return send(ws,{type:'notice',message:'Your opponent has that club.'})
          r.options[team]=m.id;r.custom=[null,null];r.consent=[false,false];return lobby(r)
        }
        if(m.type==='consent'){
          if(r.watch.size)return send(ws,{type:'notice',message:'Rosters stay private while spectators are present.'})
          r.consent[side]=m.value===true
          if(!r.consent[side])r.custom=[null,null]
          return lobby(r)
        }
        if(m.type==='lineup'&&r.consent.every(Boolean)&&m.club===r.options[team]){
          r.custom[side]=lineup(m.players)
          if(!r.custom[side])return send(ws,{type:'notice',message:'Invalid lineup. Check the names and ratings.'})
          return lobby(r)
        }
        if(m.type==='start'&&side===r.options.user&&r.peers.every(Boolean))start(r)
        return
      }
      if(r.scored){
        if(m.type==='rematch'&&!r.cup&&!r.ranked&&r.queue!=='season'&&r.peers.every(Boolean)){
          r.rematch.add(side)
          if(r.rematch.size===2)start(r)
          else both(r,{type:'notice',message:'Rematch requested · Both players must accept'})
        }
        return
      }
      if(m.type==='ready'&&!r.ready[side]){r.ready[side]=true;status(r);return}
      if(m.type==='pause'&&typeof m.value==='boolean'){
        if(m.value){r.paused.add(side);r.pauseAt=Date.now()}
        else r.paused.delete(side)
        status(r);return
      }
      if(!blocked(r)&&r.match.game.phase!=='final'){
        r.match.lag[side]=Math.max(0,ws.lag||0)
        r.match.control(side,m)
        if(r.match.game.phase==='final'){broadcast(r);completed(r)}
      }
    })
    ws.on('close',()=>{
      queue.delete(ws);seasons.leave(ws)
      if(ws.cup){
        const c=ws.cup;c.members=c.members.filter(p=>p!==ws)
        if(!c.members.length)cups.delete(c.code)
        else bracket(c)
      }
      const r=ws.room,side=ws.side
      if(!r||rooms.get(r.code)!==r)return
      if(side<0){r.watch.delete(ws);return}
      if(r.peers[side]!==ws)return
      r.peers[side]=null
      if(!r.match)return end(r,'Your friend left the room.')
      if(r.scored){if(!r.peers.some(Boolean))end(r,'Game complete.');return}
      r.ready[side]=false;r.paused.delete(side)
      r.expires=Date.now()+90000
      status(r)
    })
  })
  let searchAt=0
  const timer=setInterval(()=>{
    if(queue.size>1&&Date.now()>=searchAt){
      searchAt=Date.now()+1000
      for(const w of queue){
        if(w.readyState!==1)continue
        const rival=findOpponent(w)
        if(rival)pair(w,rival,w.mode)
      }
    }
    for(const r of rooms.values()){
      if(Date.now()>r.expires){
        if(r.match&&!r.scored&&r.peers.filter(Boolean).length===1)settle(r,r.peers[1]?1:0,'Forfeit')
        end(r,'Room expired. Create a new room to play again.');continue
      }
      if(r.paused.size&&Date.now()-r.pauseAt>60000){r.paused.clear();status(r)}
      if(!r.match||blocked(r)||r.scored)continue
      const now=performance.now()
      if(r.peers.every(ws=>ws.bufferedAmount>256000)){r.last=now;continue}
      if(now-r.last>250)r.last=now-250
      try{
        while(now-r.last>=1000/120&&r.match.game.phase!=='final'){
          r.match.step(1/120);r.last+=1000/120
        }
        broadcast(r);completed(r)
      }catch(e){console.error(e);end(r,'The game stopped. Start a new room.')}
    }
  },1000/30)
  const ping=setInterval(()=>{
    for(const w of wss.clients){
      if(!w.alive){w.terminate();continue}
      w.alive=false;w.pingAt=Date.now();w.ping()
    }
  },10000)
  wss.on('close',()=>{clearInterval(timer);clearInterval(ping)})
  return wss
}
