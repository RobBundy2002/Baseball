import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {teams} from '../src/data/teams.js'
import {pitchingPose,release,ballOffset,moundHeight} from '../src/pitching.js'
import {positions} from '../src/ground.js'
import {Game} from '../src/game.js'
import {Replay} from '../src/replay.js'
import {rosterFor} from '../src/rosters.js'
import {trackFor,tracks} from '../src/walkups.js'
import {prepareImport,applyImport,rosterCsv} from '../src/roster-transfer.js'

const create=(user=0)=>new Game({away:teams[1],home:teams[46],level:0,user,innings:1},()=>{})
const tick=g=>g.tick(1/120,new Set())
test('CPU pitches without input and pitching stays manual',()=>{
  const atBat=create(),onMound=create(1)
  for(let i=0;i<359;i++){tick(atBat);tick(onMound)}
  assert.equal(atBat.phase,'delivery')
  assert.equal(onMound.phase,'ready')
  onMound.input('f')
  assert.equal(onMound.shift,'Infield in')
  onMound.input(' ')
  assert.equal(onMound.phase,'meter')
  onMound.input(' ')
  assert.equal(onMound.phase,'delivery')
  assert.ok(onMound.energy<100)
  assert.equal(onMound.substitute(0),false)
})
test('relief pitcher restores energy and is isolated to the match',()=>{
  const g=create(1)
  const starter=g.pitcher.id
  g.score[1].stint=80
  assert.ok(g.energy<20)
  assert.ok(g.substitute(0))
  assert.equal(g.energy,100)
  assert.notEqual(g.pitcher.id,starter)
  assert.equal(create(1).pitcher.id,starter)
})
test('bunt puts a ball in play and a dive can be commanded',()=>{
  const g=create()
  g.deliver()
  Object.assign(g.pitch,{x:0,y:0})
  g.input('b')
  while(g.phase==='delivery')tick(g)
  assert.ok(g.active)
  assert.ok(g.play.speed<15)
  const pitcher=create(1)
  pitcher.ball=[0,1,0]
  pitcher.startPlay(0,36,20,.7)
  pitcher.input('shift')
  assert.equal(pitcher.play.dive.index,pitcher.play.selected)
})
test('stealing can end the half without using up a plate appearance',t=>{
  const g=create()
  g.on[0]=g.offense.roster[8]
  g.outs=2
  g.input('e')
  g.deliver()
  Object.assign(g.pitch,{x:0,y:0})
  g.lead=.45
  g.stealAt=g.pitch.wind-.1
  g.contact()
  assert.ok(g.active&&g.play.dash)
  assert.equal(g.outs,2)
  for(let i=0;i<360&&g.active;i++)tick(g)
  assert.equal(g.outs,3)
  g.advance()
  assert.equal(g.half,1)
  assert.equal(g.strikes,0)
  assert.equal(g.score[0].order,0)
})
test('instant replay preserves a play without mutating score, hitter, clock or runners',t=>{
  t.mock.method(Math,'random',()=>.5)
  const g=create(),replay=new Replay()
  for(let i=0;i<2600&&g.phase!=='result';i++){
    if(g.phase==='delivery'&&!g.swing&&g.age>=g.pitch.wind+g.pitch.travel-.176)g.input(' ')
    tick(g);replay.record(g)
  }
  assert.equal(g.phase,'result')
  assert.ok(replay.saved.frames.some(f=>f.active))
  const original=JSON.stringify(g)
  replay.start()
  let count=0
  while(replay.playing&&count++<2800){
    const sample=replay.advance(1/60)
    if(sample?.ball)assert.ok(sample.ball.every(Number.isFinite))
  }
  assert.ok(count>90&&count<2800)
  assert.equal(JSON.stringify(g),original)
})
test('each default club has 16 different playable entrance clips for its 16 players',()=>{
  for(const {id} of tracks){
    const bytes=readFileSync(new URL('../public/walkups/'+id+'.wav',import.meta.url))
    assert.equal(bytes.subarray(0,4).toString(),'RIFF')
    assert.equal(bytes.subarray(8,12).toString(),'WAVE')
    assert.ok(bytes.length>190000)
  }
  for(const team of teams)assert.equal(new Set(rosterFor(team).map(trackFor)).size,16)
})
test('paste a multi-team list, validate it and round-trip the CSV',()=>{
  const entries=new Map()
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)
  }})
  try{
    const plan=prepareImport('Casey Rowan,AK,woman,"Anchorage, AK"\nDevon Wiley,Washington,man,Bellevue',teams[0])
    assert.equal(plan.groups.size,2)
    assert.equal(entries.size,0)
    applyImport(plan)
    assert.equal(create().hitter.name,'Casey Rowan')
    assert.equal(create().hitter.model,'woman')
    const backup=prepareImport(rosterCsv(),teams[0])
    assert.equal(backup.entries.length,2)
    assert.equal(backup.entries[0].patch.hometown,'Anchorage, AK')
    assert.equal(backup.entries[1].patch.lastName,'Wiley')
    assert.equal(prepareImport(rosterCsv(teams[46]),teams[3]).entries.length,16)
    assert.throws(()=>prepareImport('Bad <img>,AK',teams[0]))
    assert.throws(()=>prepareImport('name,team,slot\nA Test,AK,1\nB Test,AK,1',teams[0]))
    assert.throws(()=>prepareImport('Name Here,XX',teams[0]))
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})

test('the delivery plants the lead foot and releases the ball at the fingertips',()=>{
  for(const stretch of [false,true]){
    const pose=pitchingPose(1,stretch)
    for(const t of [.87,.95,1.15,1.4,1.78])assert.deepEqual(pitchingPose(t,stretch).lead,pose.lead)
    assert.deepEqual(pitchingPose(0,stretch),pitchingPose(2.5,stretch))
    const game=create()
    if(stretch)game.on[0]=game.offense.roster[3]
    game.deliver()
    game.age=game.pitch.wind+1e-8
    game.pitchStep()
    const origin=[positions[0][0],moundHeight,positions[0][1]]
    for(let i=0;i<3;i++){
      assert.ok(Math.abs(pose.hand[i]+ballOffset[i]-release[i])<1e-9)
      assert.ok(Math.abs(game.ball[i]-origin[i]-release[i])<1e-5)
    }
  }
  assert.ok(pitchingPose(.425,true).lead[1]<pitchingPose(.425).lead[1])
})
