import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {teams} from '../src/data/teams.js'
import {Game} from '../src/game.js'
import {Replay} from '../src/replay.js'
import {walkoffShot,trimRange} from '../src/replay-studio.js'
import {scoreSlate,forecast,coachBreak,colorCall,hitNumbers,pitchPoint,tunnel} from '../src/coverage.js'

const game=()=>new Game({away:teams[1],home:teams[46],user:1,level:0,time:0,innings:3},()=>{})
test('broadcast odds follow the starting lineup and the matchup sums to 100%',()=>{
  const g=game()
  const start=forecast(g.teams)
  assert.equal(start.odds[0]+start.odds[1],100)
  g.pitcher.arm-=20
  assert.ok(forecast(g.teams).odds[1]<start.odds[1])
})
test('simulated score feed excludes the two live clubs and advances through final',()=>{
  const g=game(),first=scoreSlate(g,123)
  const ids=first.flatMap(m=>m.clubs)
  assert.equal(new Set(ids).size,ids.length)
  assert.ok(g.teams.every(t=>!ids.includes(t.id)))
  g.inning=5
  const next=scoreSlate(g,123)
  assert.equal(next.length,first.length)
  assert.ok(next.every((m,i)=>m.score.every((r,j)=>first[i].score[j]<=r)))
  g.phase='final'
  const last=scoreSlate(g,123)
  assert.ok(last.every((m,i)=>m.label==='Final'&&m.score[0]!==m.score[1]&&m.score.every((r,j)=>next[i].score[j]<=r)))
})
test('manager interview adapts to the score, and the analyst follows the count',()=>{
  const g=game()
  assert.equal(coachBreak(g),undefined)
  g.phase='change';g.inning=2;g.half=1
  assert.equal(coachBreak(g).lines[1][1],'dugout-3')
  g.score[1].runs=2
  assert.equal(coachBreak(g).lines[1][1],'dugout-1')
  g.score[0].runs=3
  assert.equal(coachBreak(g).lines[1][1],'dugout-2')
  g.phase='result';g.strikes=2
  assert.equal(colorCall(g),'color-2')
  for(const [key,count] of [['dugout',4],['color',16]])for(let i=0;i<count;i++)
    assert.ok(existsSync('public/sounds/broadcast/'+key+'-'+i+'.wav'))
})
test('pitch tunnel measures plate separation with the same trajectory as live pitches',()=>{
  const g=game()
  g.deliver()
  const p=g.pitch
  g.age=p.wind+p.travel*.55;g.pitchStep()
  const [x,y]=pitchPoint(p,.55)
  assert.ok(Math.abs(g.ball[0]-x)<1e-6&&Math.abs(g.ball[1]-1.027-y)<1e-6)
  assert.deepEqual(tunnel(p,p),{early:0,plate:0})
  assert.equal(Math.round(tunnel(p,{...p,x:p.x+.254/.284}).plate),10)
  assert.deepEqual(hitNumbers({speed:45,launch:21,air:4,catchTime:3.45}),{exit:101,angle:21,hang:3.45})
  assert.equal(hitNumbers({dash:{}}),null)
})
test('multiplayer replay keeps one delivery as network snapshots replace pitch objects',()=>{
  const g=game(),replay=new Replay()
  g.opts.multiplayer=true
  for(let i=0;i<2;i++){
    g.prepare();g.deliver()
    for(let t=0;t<320&&g.phase==='delivery';t++){
      g.pitch={...g.pitch}
      replay.record(g)
      g.tick(1/120,new Set())
    }
    replay.record(g)
    assert.ok(replay.saved.frames.length>10)
    assert.equal(Boolean(replay.saved.previous),!!i)
  }
})
test('walk-offs switch cameras and trim limits stay inside the replay',()=>{
  const c={contact:1,duration:6}
  assert.deepEqual([.9,1.4,4].map(t=>walkoffShot(c,t)),['Contact','Baseline','Plate'])
  assert.equal(walkoffShot({...c,arc:{}},4),'Outfield')
  assert.equal(trimRange(NaN,1,3),null)
  assert.equal(trimRange(1,4,3),null)
  assert.deepEqual(trimRange(1,2.5,3),[1,2.5])
})
