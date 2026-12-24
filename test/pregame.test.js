import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {planFor,frameAt,ceremonyCard,anthemLength,pitcherLine} from '../src/pregame-plan.js'
import {opening} from '../src/broadcast.js'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
const opts={away:teams[1],home:teams[45],user:0,level:1,time:0,innings:3}
const g=new Game(opts,()=>{})
const calls=opening(opts,0,false,1,g)
test('full presentation announces twenty starters then clears the booth for the flag and run-out',()=>{
  const plan=planFor(g,'Full',3,calls)
  const line=plan.segments.filter(s=>s.part==='lineup')
  assert.equal(line.length,20)
  for(const cue of line)assert.equal(ceremonyCard(g,cue)[2],g.teams[cue.side].roster[cue.i].name)
  const at=plan.segments.find(s=>s.part==='anthem').at
  const wav=readFileSync('public/sounds/service-1918.wav')
  assert.ok((wav.length-44)/wav.readUInt32LE(28)<anthemLength)
  assert.ok(!plan.calls.some(([t])=>t>=at&&t<at+anthemLength))
  assert.equal(frameAt(plan,at+1).part,'anthem')
  assert.equal(frameAt(plan,at+anthemLength+1).part,'field')
  assert.ok(Math.abs(frameAt(plan,plan.duration-1).source-44)<1e-6)
  assert.equal(g.time,0)
})
test('short presentation skips the ceremony, instant mode skips all pregame calls',()=>{
  assert.equal(planFor(g,'Abbreviated',0,calls).duration,17.3)
  assert.deepEqual(planFor(g,'Instant',0,calls).calls,[])
  assert.match(pitcherLine({season:{outs:25,era:3.24,so:9}}),/8.1 IP · 3.24 ERA · 9 K/)
})
