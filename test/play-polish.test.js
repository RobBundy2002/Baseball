import test from 'node:test'
import assert from 'node:assert/strict'
import {battingPlan} from '../src/strategy.js'
import {trajectory} from '../src/flight.js'
import {defenseFrame} from '../src/defense-camera.js'

test('CPU protects with two strikes and changes plans when chasing runs or scoring a runner',()=>{
  const g={balls:0,strikes:0,opts:{innings:9},inning:9,hitter:{contact:80,power:87},half:0,score:[{runs:1},{runs:1}],on:[],outs:0}
  const neutral=battingPlan(g,.85,0)
  g.strikes=2
  const protect=battingPlan(g,.85,0)
  assert.ok(protect.chance>neutral.chance&&protect.power<neutral.power)
  g.strikes=0
  g.on[2]={}
  assert.ok(battingPlan(g,.5,0).lift>0)
  g.score[1].runs=4
  assert.ok(battingPlan(g,.85,0).chance<neutral.chance)
  assert.equal(battingPlan(g,.5,0).lift,0)
})
test('spin and ground softness affect hop height without changing the crossing point',()=>{
  const hop=(spin,grass)=>{
    const p=trajectory(29,11,1,110,{spin,grass,cutout:45})
    assert.ok(Math.abs(p.elev(p.air)-.037)<.002)
    return p.elev(p.air+.14)
  }
  assert.ok(hop(1800,1)>hop(-1200,1))
  assert.ok(hop(1800,1)>hop(1800,.82))
})
test('camera hands off to the receiver without jumping at the catch',()=>{
  const g={active:true,age:3,fielders:[[0,-67],[19,-19]],play:{holder:-1,selected:0,throw:{elapsed:1,duration:1,destination:[19,-19]}}}
  const before=defenseFrame(g,[18.95,1,-19.05],1.8)
  Object.assign(g.play,{holder:1,throw:null,receivedAt:3})
  assert.deepEqual(defenseFrame(g,[19,1,-19],1.8),before)
})

import {playReaction} from '../src/crowd.js'
import {closeThrow} from '../src/broadcast.js'
import {finishPhase} from '../src/player-motion.js'

test('home fans reward defensive gems and anticipate deep fair drives',()=>{
  const play={rangeFeet:389}
  const g={play,age:.3,half:0,active:true}
  const early=playReaction(g)
  g.age=1.5
  assert.ok(playReaction(g)>early)
  play.foul=true
  assert.ok(playReaction(g)<.2)
  play.foul=false
  play.robbed=true
  assert.ok(playReaction(g)>playReaction({...g,half:1}))
})
test('a throw is close according to its remaining flight and only threatened bags count',()=>{
  const p={throw:{duration:1.25,elapsed:.93,base:2},runners:[{goal:2,pos:1.91,rate:.3}]}
  assert.ok(closeThrow(p))
  p.runners[0].goal=1
  assert.ok(!closeThrow(p))
})
test('the follow-through preserves contact and moves only forward to the final frame',()=>{
  assert.equal(finishPhase(.45),.45)
  assert.equal(finishPhase(1),1)
  for(let i=1;i<=120;i++)assert.ok(finishPhase(i/120)>finishPhase((i-1)/120))
})
