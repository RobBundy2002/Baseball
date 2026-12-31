import test from 'node:test'
import assert from 'node:assert/strict'
import {Replay} from '../src/replay.js'
import {receivingBase} from '../src/defense-camera.js'

test('replay stays on the bag from a near throw through a delayed ruling without following a relay',()=>{
  const play={throw:{base:2,duration:1,elapsed:.75}}
  assert.equal(receivingBase(play,.75),2)
  play.throw=null;play.pickup={base:2,at:1}
  assert.equal(receivingBase(play,1.18),2)
  assert.equal(receivingBase(play,2.6),null)
  play.ruling={base:2}
  assert.equal(receivingBase(play,2.6),2)
  play.throw={base:1,relay:true,duration:1,elapsed:.88}
  assert.equal(receivingBase(play,2.65),null)
})
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {throwPath,thrownBall} from '../src/fielding.js'

test('replay keeps moving during the last fraction of a throw and samples the catch immediately',()=>{
  const game=new Game({home:teams[0],away:teams[1],user:1,innings:9,level:1},()=>{})
  const replay=new Replay()
  game.deliver();replay.record(game)
  const th={from:7,receiver:5,base:2,duration:1,setup:.2,elapsed:.992,...throwPath([0,-68],[0,-39],1)}
  game.set('live')
  game.age=game.time=1
  game.play={throw:th,holder:-1,runners:[],touches:[7]}
  game.ball=thrownBall(th)
  replay.record(game)
  game.time+=.008;game.age+=.008
  game.play.touches.push(5)
  game.play.throw=null;game.play.holder=5
  replay.record(game)
  assert.equal(replay.current.frames.length,3)
  replay.start({...replay.current,duration:1.008})
  replay.paused=true;replay.seek(1.004)
  const frame=replay.advance(0)
  assert.deepEqual(frame.play.touches,[7])
  const expected=thrownBall({...th,elapsed:.996})
  assert.ok(frame.ball.every((v,i)=>Math.abs(v-expected[i])<1e-7))
  replay.seek(1.008)
  assert.equal(replay.advance(0).play.holder,5)
})

test('a paused replay interpolates a sweep between tag samples without changing the ruling',()=>{
  const replay=new Replay()
  const frames=[0,1].map(i=>({time:2+i*.04,age:1+i*.04,phase:'live',fielders:[[0,-39]],
    play:{runners:[{pos:1.98+i*.01,velocity:.2-i*.1}],tag:{owner:5,runner:1,sweep:i,
      touch:!!i,target:[i,-39],glove:[i,1-i,-39]}}}))
  replay.start({frames,duration:.04});replay.paused=true;replay.seek(.02)
  const sample=replay.advance(0)
  assert.equal(sample.play.tag.touch,false)
  assert.ok(Math.abs(sample.play.tag.glove[1]-.5)<1e-7)
  assert.ok(Math.abs(sample.play.runners[0].velocity-.15)<1e-7)
  assert.equal(frames[0].play.tag.glove[1],1)
})
