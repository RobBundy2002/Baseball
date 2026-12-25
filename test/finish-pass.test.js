import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {bases} from '../src/ground.js'
import {snapshot,restore} from '../src/checkpoint.js'
import {standings} from '../server/standings.js'
import {league} from '../server/league.js'
import {Match} from '../server/match.js'
import {onlineGame,updateGame,fieldFrame} from '../src/multiplayer.js'

const opts={away:teams[1],home:teams[46],level:1,innings:3,user:0,time:0}
const start=(user=0)=>new Game({...opts,user},()=>{})
function edge(g,x){
  g.pitch={name:'Slider',mph:86,x,y:0,side:1,wind:1,travel:.7}
  g.ball=[.284*x,1,0]
  g.contact()
}
test('a full-count overturn replaces a strikeout with a bases-loaded walk exactly once',()=>{
  const g=start()
  g.plateChief=2;g.strikes=2;g.balls=3;g.outs=2
  g.on=g.offense.roster.slice(1,4)
  edge(g,1.035)
  assert.equal(g.outs,3)
  const h=restore(snapshot(g),()=>{})
  assert(h.reviewPitch())
  assert.deepEqual(h.runs,[1,0])
  assert.equal(h.outs,2)
  assert.equal(h.stat(h.hitter).k,0)
  assert.equal(h.stat(h.pitcher).outs,0)
  assert.equal(h.stat(h.hitter).bb,1)
  assert.equal(h.atBats.length,1)
  assert.equal(h.on[0],h.hitter)
  assert.equal(h.reviewPitch(),undefined)
})
test('a corrected fourth ball removes the provisional winning run and restores runners',()=>{
  const g=start()
  g.half=1;g.inning=3;g.prepare()
  g.balls=3;g.strikes=2;g.plateChief=3;g.defender(1).field=55
  const on=g.offense.roster.slice(1,4);g.on=on.slice()
  edge(g,.986)
  assert(g.walkoff)
  assert(g.reviewPitch())
  assert(!g.walkoff);assert.equal(g.msg,'Strikeout')
  assert.equal(g.stat(g.pitcher).bba,0);assert.equal(g.stat(g.pitcher).so,1)
  assert.equal(g.stat(on[2]).r,0);assert.deepEqual(g.runs,[0,0]);assert.deepEqual(g.on,on)
})
test('close force reviews use the front edge of first and restore the entire scoring line',()=>{
  for(const [time,change] of [[.018,true],[.103,false]]){
    const g=start();g.outs=2
    g.ball=[0,1,0];g.startPlay(.15,28,-6,.8)
    const p=g.play,r=p.runners[0]
    p.ground=true;g.age=3.2
    r.pos=1-r.rate*time;r.velocity=r.rate
    g.fielders[2]=bases[1].slice()
    g.possess(2,{base:1,start:[2,-19]});g.putout(1)
    assert.equal(g.outs,3);assert.equal(g.phase,'result')
    assert.equal(g.reviewPitch(),change)
    assert.equal(g.outs,change?2:3)
    assert.equal(g.score[0].hits,change?1:0)
    assert.equal(g.stat(g.pitcher).outs,change?0:1)
    assert.equal(g.stat(g.hitter).ab,1)
    assert.equal(g.atBats.length,1)
  }
})
test('server storage persists career results without account keys, private names or roster objects',async()=>{
  let saved=[]
  const db=standings('a'.repeat(20),'sb_secret_dummy',async(url,options)=>{
    assert.equal(options.headers.apikey,'sb_secret_dummy')
    if(options.method==='POST')saved=JSON.parse(options.body)
    return {ok:true,json:()=>saved}
  })
  const players=league(null,db)
  const accounts=['a','b'].map(key=>({key:key.repeat(64),name:'Tester '+key,avatar:0}))
  const game=start()
  game.hitter.name='Hidden Example'
  game.stat(game.hitter).hr++
  game.score[0].runs++
  players.settle({players:accounts.map(players.identify),match:{game},ranked:true},0,'Final')
  await db.flush()
  const raw=JSON.stringify(saved)
  assert(!raw.includes('Hidden Example'));assert(!raw.includes(accounts[0].key))
  const restored=league(null,db,await db.load()).identify(accounts[0])
  assert.equal(restored.rating,1214);assert.equal(restored.totals.hr,1)
  assert.equal(restored.totals.games,1);assert.equal(restored.totals.runs,1)
})
test('fielding interpolation leaves the server sample and pitch clock untouched',()=>{
  const options={...opts,away:'AK',home:'VA'}
  const m=new Match(options),g=m.game
  const client=onlineGame({teams:g.teams,side:0,options},()=>{})
  const receive=()=>updateGame(client,JSON.parse(JSON.stringify({...m.frame(),aim:[0,0]})))
  g.deliver();receive();assert.equal(fieldFrame(client),client)
  g.ball=[0,1,0];g.startPlay(.23,29,21,.82);receive()
  const before=client.ball.slice()
  for(let i=0;i<4;i++)m.step(1/120)
  receive()
  const after=client.ball.slice()
  assert.notDeepEqual(before,after)
  assert.deepEqual(fieldFrame(client,0).ball,before)
  assert.deepEqual(client.ball,after)
  assert.deepEqual(fieldFrame(client,Infinity).ball,after)
})
