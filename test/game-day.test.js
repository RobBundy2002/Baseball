import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {Game} from '../src/game.js'
import {attendance} from '../src/crowd.js'
import {trajectory,conditions} from '../src/flight.js'
import {snapshot,restore} from '../src/checkpoint.js'
import {seating} from '../src/video-wall.js'
import {releaseFor,moundHeight} from '../src/pitching.js'
import {positions} from '../src/ground.js'
import {pitchDiagram} from '../src/replay-tools.js'
import {planFor} from '../src/pregame-plan.js'
import {opening} from '../src/broadcast.js'
import {playerName} from '../src/pa.js'

const game=()=>new Game({away:teams[1],home:teams[45],user:1,innings:3,time:0,level:1},()=>{})
test('warming an arm uses the game clock and survives a checkpoint',()=>{
  const g=game(),id=g.defense.pen[0].id
  g.warmingArm=id
  for(let i=0;i<1300;i++)g.tick(.01,new Set())
  const saved=restore(snapshot(g),()=>{})
  assert.ok(Math.abs(saved.readiness(id)-.5)<.001)
  saved.warmingArm=null
  saved.tick(.1,new Set())
  assert.ok(saved.readiness(id)<.5)
  for(let i=0;i<1400;i++)g.tick(.01,new Set())
  assert.equal(g.readiness(id),1)
  assert.ok(g.substitute(0))
  assert.equal(g.score[1].cold,0)
  assert.equal(g.energy,100)
  const cold=game()
  cold.substitute(0)
  assert.equal(cold.score[1].cold,1)
})

test('pitch origin matches delivery and pitch maps preserve metadata without audio',()=>{
  const g=game()
  g.deliver()
  const p=g.pitch,release=releaseFor(g.pitcher.armSlot)
  assert.deepEqual(p.origin,[release[0]*p.side,moundHeight+release[1],positions[0][1]+release[2]])
  assert.match(pitchDiagram(p),/Release .*ft high/)
  g.result('Called strike','',false)
  assert.equal(g.heat.length,1)
  assert.deepEqual(restore(snapshot(g),()=>{}).heat,g.heat)
  assert.equal(snapshot(g).includes('"wav"'),false)
})

test('wind changes carry and wet dirt shortens the roll',()=>{
  const carry=wind=>trajectory(46,33,1,130,{wind}).distance
  assert.ok(carry(-3)<carry(0)&&carry(0)<carry(3))
  const roll=wet=>trajectory(32,-8,1,130,conditions(teams[5],0,0,wet)).flight(3)
  assert.ok(roll(1)<roll(0))
})

test('pregame seats fill, better records draw more, and decks leave the board and eye clear',()=>{
  const g=game()
  g.warming=true
  const start=attendance(g)
  g.time=50
  assert.ok(attendance(g)>start)
  g.opts.records=[{w:5,l:5},{w:1,l:9}]
  const sparse=attendance(g)
  g.opts.records[1]={w:9,l:1}
  assert.ok(attendance(g)>sparse)
  for(const team of teams){
    const {terrace,screen,ads}=seating(team)
    if(terrace==null)continue
    assert.ok(![11,12,...screen.bays,...ads.flatMap(a=>a.bays)].includes(terrace))
  }
})

test('the last home announcement precedes the throw to second, with no standalone practice calls',()=>{
  const g=game()
  for(const station of ['SLB Sports','Night Shift','Coastline']){
    const plan=planFor(g,'Full',1,opening(g.opts,.2,true,1,g,station))
    assert.equal(plan.segments.at(-1).part,'throwdown')
    assert.equal(plan.segments.at(-2).part,'manager')
    assert.ok(!plan.calls.flatMap(([,keys])=>keys).some(k=>['opening-10','opening-12'].includes(k)))
    assert.ok(playerName(g.pitcher).length)
  }
})
