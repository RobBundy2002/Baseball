import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {attachLobby} from '../server/lobby.js'
import {league,lineup,elo} from '../server/league.js'
import {setup,Match} from '../server/match.js'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {onlineGame,updateGame} from '../src/multiplayer.js'
import {restore,snapshot} from '../src/checkpoint.js'

const options={away:'AK',home:'VA',level:1,time:1,innings:3,user:0}
const game=user=>new Game({...options,user,away:teams[1],home:teams[46]},()=>{})
const key=i=>({key:String(i).padStart(64,'0'),name:'Tester '+i,avatar:i})
function lobby(t,dir=null){
  const hub=attachLobby(createServer(),dir)
  t.after(()=>hub.close())
  return i=>{
    const w=new EventEmitter(),log=[]
    w.readyState=1;w.send=raw=>log.push(JSON.parse(raw));w.bufferedAmount=0
    w.close=()=>{w.readyState=3;w.emit('close')}
    w.msg=(type,data={})=>w.emit('message',JSON.stringify({type,auth:key(i),...data}))
    w.read=type=>log.findLast(m=>m.type===type)
    hub.emit('connection',w,{socket:{},headers:{}})
    return w
  }
}
test('season invite locks clubs and starts the correct fixture only once both are ready',t=>{
  const peer=lobby(t),a=peer(1),b=peer(2),late=peer(3)
  a.msg('season',{team:'AK'})
  const code=a.read('season').code
  b.msg('join',{code,team:'VA'})
  b.msg('lockSeason')
  assert.equal(a.read('season').games.length,0)
  a.msg('lockSeason')
  late.msg('join',{code,team:'TN'})
  assert.ok(late.read('error'))
  assert.equal(b.read('season').games.length,2)
  a.msg('seasonReady',{index:0})
  assert.equal(a.read('start'),undefined)
  b.msg('seasonReady',{index:0})
  assert.equal(a.read('start').round,'Season · Round 1')
  assert.equal(b.read('start').options.home,'VA')
  assert.ok(!JSON.stringify(a.read('season')).includes(key(1).key))
})

test('ranked identities retain results across restarts without publishing credentials',t=>{
  const dir=mkdtempSync(join(tmpdir(),'slb-league-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const db=league(dir),players=[1,2].map(i=>db.identify(key(i)))
  assert.deepEqual(elo(1200,1200,true),[1214,1186])
  const match=new Match(options)
  match.game.score[0].runs=2
  db.settle({players,match,ranked:true},0,'Final')
  const saved=league(dir).identify(key(1))
  assert.equal(saved.rating,1214)
  assert.equal(saved.history[0].vs,'Tester 2')
  assert(!JSON.stringify(players).includes(key(1).key))
})
test('spectators cannot opt in or control play and private rosters require both votes',t=>{
  const peer=lobby(t),a=peer(1),b=peer(2),watch=peer(3)
  a.msg('host',{options})
  const code=a.read('joined').code
  b.msg('join',{code});watch.msg('watch',{code})
  a.msg('consent',{value:true})
  assert.deepEqual(a.room.consent,[false,false])
  watch.close()
  const players=a.room.custom.map(()=>null)
  assert(!lineup(players))
  const team=game(0).offense.roster.map(p=>({...p,name:'Sample Person',race:'omitted'}))
  a.msg('consent',{value:true});a.msg('lineup',{club:'AK',players:team})
  assert.equal(a.room.custom[0],null)
  b.msg('consent',{value:true});a.msg('lineup',{club:'AK',players:team})
  assert(!('race' in a.room.custom[0][0]))
  const other=peer(4);other.msg('watch',{code});assert(other.read('error'))
  a.msg('start')
  assert.equal(b.read('start').teams[0].roster[0].name,'Sample Person')
  assert.equal(new Match(options).game.teams[0].roster[0].name===team[0].name,false)
})
test('queue matches different profiles, observers are read-only and only the disconnected account can resume',t=>{
  const peer=lobby(t),a=peer(1),b=peer(2),s=peer(3)
  a.msg('queue',{ranked:true,team:'WA'});b.msg('queue',{ranked:true,team:'HI'})
  assert(a.read('start').ranked)
  const {code,token}=b.read('joined')
  s.msg('watch',{code});assert.equal(s.read('start').side,-1)
  s.msg('pause',{value:true});assert.equal(a.room.paused.size,0)
  a.msg('chat',{index:0});assert.equal(b.read('chat').message,'Good luck!')
  b.close()
  const wrong=peer(4);wrong.msg('resume',{code,token});assert(wrong.read('error'))
  const right=peer(2);right.msg('resume',{code,token});assert(right.read('start').resume)
  assert.equal(right.room,a.room)
})
test('a private season resumes after restart and plays through the championship',t=>{
  const dir=mkdtempSync(join(tmpdir(),'slb-season-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  let code
  for(let i=0;i<=3;i++){
    const peer=lobby(t,dir),a=peer(1),b=peer(2)
    a.msg(code?'join':'season',{code,team:'AK'})
    code=a.read('season').code
    b.msg('join',{code,team:'VA'})
    if(!i)a.msg('lockSeason')
    const board=a.read('season')
    assert.ok(board.saved)
    assert.equal(board.games.filter(g=>g.win!=null).length,i)
    if(i===3){
      assert.equal(board.champion,board.games.at(-1).a)
      break
    }
    for(const w of [a,b])w.msg('seasonReady',{index:i})
    const r=a.room,g=r.match.game
    for(const p of r.peers)p.msg('ready')
    g.half=1;g.inning=3;g.score[0].runs=1;g.outs=3;g.set('result');g.age=2
    a.msg('press',{key:' ',turn:r.match.turn})
    assert.ok(r.scored)
    a.close();b.close()
  }
})
test('four-player cup sends only both semifinal winners to the final',t=>{
  const peer=lobby(t),a=peer(1),b=peer(2),c=peer(3),d=peer(4)
  a.msg('cup',{team:'CA'})
  for(const p of [b,c,d])p.msg('join',{code:a.read('cup').code,team:'WA'})
  a.msg('start')
  assert.equal(a.read('start').round,'Semifinal')
  assert.notEqual(a.room,c.room)
  for(const w of [a,c]){
    const r=w.room,g=r.match.game
    for(const p of r.peers)p.msg('ready')
    g.half=1;g.inning=1;g.score[0].runs=1;g.outs=3;g.set('result');g.age=2
    w.msg('press',{key:' ',turn:r.match.turn})
  }
  assert.equal(a.read('start').round,'Final')
  assert.equal(a.room,c.room)
  assert.notEqual(b.room,d.room)
})
test('online derby has 16 valid players on each side, centered pitches, ten outs and sudden death',()=>{
  const settings=setup({...options,onlineDerby:true})
  const match=new Match(settings),g=match.game
  const client=onlineGame({teams:JSON.parse(JSON.stringify(g.teams)),side:0,options:settings},()=>{})
  updateGame(client,{...match.frame(),aim:[0,0]})
  assert.equal(client.players.flat().length,32)
  assert.equal(client.hitter.power,Math.max(...g.offense.roster.slice(0,9).map(p=>p.power)))
  for(let i=0;i<4000&&g.phase==='ready';i++)match.step(1/120)
  assert.equal(g.pitch.x,0);assert.equal(g.pitch.y,0)
  for(let k=0;k<20;k++){g.result('Taken','',false);g.advance()}
  assert.equal(g.inning,2)
  g.result('Taken','',false);g.advance()
  g.score[1].runs++;g.result('Taken','',false);g.advance()
  assert.equal(g.phase,'final')
})
test('watched and played games charge the batter’s team and restore the count after a challenge',t=>{
  t.mock.method(Math,'random',()=>0)
  for(const watching of [false,true]){
    const g=game(1)
    g.opts.watching=watching
    if(watching)g.opts.universe=true
    g.plateChief=2
    for(const remaining of [1,0]){
      g.strikes=2
      g.pitch={x:1.025,y:0,name:'Sweeper',mph:82}
      g.contact()
      assert.equal(g.decision?.automatic,true)
      assert.equal(g.msg,'Strikeout')
      const resumed=restore(snapshot(g),()=>{})
      resumed.age=1.15
      resumed.tick(1/120,new Set())
      assert.equal(resumed.msg,'Ball')
      assert.equal(resumed.outs,0)
      assert.equal(resumed.strikes,2)
      assert.equal(resumed.cpuReviews,remaining)
      assert.equal(resumed.reviews,2)
      g.advance()
      assert.equal(g.cpuReviews,remaining)
      g.prepare()
    }
    g.pitch={x:1.025,y:0,name:'Sweeper',mph:82}
    g.contact()
    assert.equal(g.decision,null)
  }
})
test('each review consumes one of two challenges, including an overturn',()=>{
  const g=game(0)
  g.pitch={x:1.02,y:0};g.strikes=1;g.result('Called strike','',false)
  assert(g.reviewPitch());assert.equal(g.balls,1);assert.equal(g.strikes,0)
  assert.equal(g.reviewPitch(),undefined)
  g.prepare();g.pitch={x:.98,y:0};g.strikes=1;g.result('Called strike','',false)
  assert.equal(g.reviewPitch(),false);assert.equal(g.reviews,0)
})
test('manual visits save and resume, interference awards first without an AB',()=>{
  const g=game(1)
  g.confidence=32;g.visit('command')
  assert.equal(g.visits,2);assert(g.confidence>32)
  const h=restore(snapshot(g),()=>{})
  h.input(' ');assert.equal(h.phase,'ready')
  h.awardFirst('Catcher interference','')
  assert.equal(h.on[0],h.hitter);assert.equal(h.stat(h.hitter).ab,0)
  assert.equal(h.stat(h.defender(1)).errors,1)
})
