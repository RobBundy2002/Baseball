import test from 'node:test'
import assert from 'node:assert/strict'
import {planSwing,impactPhase,batPhase,contactGrip,boxDepth,boxOffset,contactGap} from '../src/batting.js'
import {catchable,diveExtension,throwPath,thrownBall} from '../src/fielding.js'
import {bases,positions} from '../src/ground.js'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {release} from '../src/pitching.js'
import {Replay} from '../src/replay.js'

const create=(user=1)=>new Game({away:teams[0],home:teams[1],user,level:0,innings:1},()=>{})
const step=g=>g.tick(1/120,new Set())
function live(user=1){
  const g=create(user)
  g.ball=[0,1,0]
  g.startPlay(.25,21,-5,.3)
  return g
}

test('both batting boxes reach all nine zone targets with a swing or a held bunt',()=>{
  for(const side of [-1,1])for(const bunt of [false,true]){
    for(const x of [-1,0,1])for(const y of [-1,0,1]){
      const grip=contactGrip(side*x,y,bunt)
      const along=(boxOffset+side*x*.284-grip.z)/Math.cos(grip.angle)
      assert.ok(along>.2&&along<=.858)
      assert.ok(Math.abs(grip.x+contactGap-boxDepth)<1e-8)
      assert.ok(Math.abs(grip.y+along*Math.sin(grip.angle)+.01-(1.027+.432*y))<1e-8)
    }
  }
  const pitch={x:0,y:0,wind:1.12,travel:.73}
  const time=pitch.wind+pitch.travel
  for(const lead of [.095,.14,.176,.228,.308]){
    const s=planSwing(pitch,time-lead,[0,0])
    assert.ok(s.inTime)
    assert.equal(batPhase(s,time),impactPhase)
    let previous=-1
    for(let i=0;i<90;i++){
      const phase=batPhase(s,s.at+i/120)
      assert.ok(phase>=previous)
      previous=phase
    }
  }
  assert.equal(planSwing(pitch,time-.025,[0,0]).inTime,false)
  const bunt=planSwing(pitch,0,[0,0],false,true)
  assert.equal(batPhase(bunt,time),impactPhase)
})

test('a swing started just before the ball arrives cannot produce a hit',()=>{
  const g=create(0)
  g.deliver()
  Object.assign(g.pitch,{x:0,y:0})
  g.age=g.pitch.wind+g.pitch.travel-.02
  g.input(' ')
  while(g.phase==='delivery')step(g)
  assert.equal(g.strikes,1)
  assert.equal(g.msg,'Too late')
})

test('left-handed pitchers mirror the release and slider movement',()=>{
  const g=create()
  g.pitcher.throws='L';g.pitchId=1;g.deliver()
  assert.ok(g.pitch.dx<0)
  g.age=g.pitch.wind+1e-8;g.pitchStep()
  assert.ok(Math.abs(g.ball[0]-(positions[0][0]-release[0]))<1e-5)
})

test('only an extended dive gets extra reach, and it cannot catch a high fly',()=>{
  assert.equal(catchable(1.87,.3,0),false)
  assert.equal(catchable(1.87,.3,diveExtension(.32)),true)
  assert.equal(catchable(1.87,.3,diveExtension(.9)),false)
  assert.equal(catchable(.3,2.2,1),false)
  assert.equal(catchable(.3,2.2,0),true)
})

test('throws start from the correct hand and land in the receiving pocket',()=>{
  for(const side of [1,-1]){
    const th={...throwPath([0,0],[0,20],side),setup:.21,duration:.97}
    th.elapsed=th.setup
    assert.deepEqual(thrownBall(th),th.release)
    assert.equal(Math.sign(th.release[0]),-side)
    th.elapsed=th.duration
    assert.deepEqual(thrownBall(th),th.pocket)
  }
})

test('a nearby fielder can run to the bag without throwing to themselves',()=>{
  const g=live(),p=g.play
  g.fielders[2]=[bases[1][0]-1.1,bases[1][1]]
  g.possess(2)
  g.input('1')
  step(g)
  assert.equal(p.throw,null)
  for(let i=0;i<40&&!p.throw;i++)step(g)
  assert.ok(p.throw.carry)
  for(let i=0;i<60&&p.throw;i++)step(g)
  assert.equal(g.outs,1)
  assert.deepEqual(g.fielders[2],bases[1])
})

test('cutoff is a real possession and a new queued base redirects the relay',()=>{
  const g=live(),p=g.play
  g.fielders[7]=[0,-91]
  g.fielders[5]=[0,-50]
  g.fielders[3]=bases[2].slice()
  g.possess(7);g.throwTo(4)
  assert.ok(p.throw.relay)
  const relay=p.throw.receiver
  g.input('2')
  for(let i=0;i<400&&p.throw;i++)step(g)
  assert.equal(p.holder,relay)
  assert.equal(p.queue,2)
  for(let i=0;i<60&&!p.throw;i++)step(g)
  assert.equal(p.throw.from,relay)
  assert.equal(p.throw.base,2)
  assert.equal(g.outs,0)
})

test('focused runners advance individually and return to touch up after a catch',()=>{
  const g=create(0)
  g.on[0]=g.offense.roster[2];g.ball=[0,1,0]
  g.startPlay(0,18,30,.4)
  const [lead,batter]=g.play.runners
  g.focusRunner(0);g.input('w')
  assert.equal(lead.goal,3)
  assert.equal(batter.goal,1)
  const p=g.play
  g.fielders[p.selected]=[0,-17]
  p.checked=true // Require a clean catch for the retouch scenario, without a random fielding error.
  for(let i=0;i<500&&!p.caught&&!p.ground;i++)step(g)
  assert.ok(p.caught&&lead.retouch)
  const before=lead.pos
  assert.ok(before>1)
  g.input('w')
  // The runner now breaks on command instead of stopping at a short
  // lead. Isolate the retouch from a possible appeal by the CPU.
  p.gather=3
  for(let i=0;i<300&&lead.retouch;i++)step(g)
  assert.equal(lead.pos,1)
  assert.equal(lead.retouch,false)
  assert.equal(lead.goal,2)
})

test('replay retains the throw and featured fielders after the play',()=>{
  const g=create(),replay=new Replay()
  g.deliver()
  replay.record(g)
  g.ball=[0,1,0];g.startPlay(.25,21,-5,.3);g.input('1')
  for(let i=0;i<1600&&g.active;i++){step(g);replay.record(g)}
  const flight=replay.saved.frames.find(f=>f.play?.throw&&!f.play.throw.carry)
  assert.ok(flight)
  assert.ok(flight.featured.has(flight.play.throw.from))
  assert.ok(flight.featured.has(flight.play.throw.receiver))
  assert.ok(flight.play.throw.elapsed<flight.play.throw.duration)
})
