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
test('full presentation announces visitors then clears the booth for the flag and run-out before the home lineup',()=>{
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
  assert.equal(frameAt(plan,plan.duration-1).part,'throwdown')
  assert.equal(plan.segments.at(-2).part,'manager')
  assert.ok(!plan.segments.some(s=>s.part==='warmup'))
  assert.equal(g.time,0)
})
test('short presentation skips the ceremony, instant mode skips all pregame calls',()=>{
  assert.equal(planFor(g,'Abbreviated',0,calls).duration,17.3)
  assert.deepEqual(planFor(g,'Instant',0,calls).calls,[])
  assert.match(pitcherLine({season:{outs:25,era:3.24,so:9}}),/8.1 IP · 3.24 ERA · 9 K/)
})

test('home and road calls use distinct positions and introduce each manager last',()=>{
  assert.equal(new Set(teams.map(t=>t.manager)).size,50)
  for(const team of teams)assert.ok(team.manager.length>4)
  const {segments,calls:audio}=planFor(g,'Full',0,calls)
  const meetings=segments.filter(s=>s.part==='meeting')
  assert.equal(meetings.length,1)
  assert.equal(segments[segments.indexOf(meetings[0])+1].part,'anthem')
  for(const side of [0,1]){
    const last=segments.find(s=>s.part==='manager'&&s.side===side)
    assert.equal(ceremonyCard(g,last)[2],g.teams[side].manager)
    assert.equal(segments[segments.indexOf(last)-1].i,9)
  }
  assert.equal(segments.find(s=>s.part==='team'&&s.side===1).at,segments.find(s=>s.part==='field').at+13)
  for(const [i,cue] of segments.entries()){
    if(!['team','lineup'].includes(cue.part))continue
    const [at,keys]=audio.find(([time])=>time>=cue.at&&time<segments[i+1].at)
    if(cue.part==='team')assert.equal(keys[0],'lineupPASolo-'+cue.side)
    else if(cue.side)assert.equal(keys[0],'lineupPASolo-'+(cue.i+2))
    else assert.equal(keys[0],cue.i<2?'lineupPASolo-'+(cue.i+2):'visitor-'+cue.i)
    let duration=0
    for(const key of keys){
      const file=readFileSync('public/sounds/broadcast/'+key+'.wav')
      duration+=(file.length-44)/file.readUInt32LE(28)+.008
    }
    assert.ok(at+duration<segments[i+1].at)
  }
})
