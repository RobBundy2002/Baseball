import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {overWall,throwFault} from '../src/defense.js'

test('a planted leap can steal a homer but cannot scale a high wall',()=>{
  const jump={at:2,plant:true}
  assert.ok(overWall(3.86,3.62,.51,jump,2.38))
  assert.ok(!overWall(3.86,4,.51,jump,2.38))
  assert.ok(!overWall(3.86,3.62,.51,jump,2.02))
  assert.ok(!overWall(3.86,3.62,3,jump,2.38))
})

test('outfield route choice overrides the automatic cutoff before a throw',()=>{
  const g=new Game({home:teams[2],away:teams[3],user:1,innings:3,level:0},()=>{})
  g.play={holder:7};g.set('live')
  g.liveInput('c')
  assert.equal(g.play.route,'direct')
  assert.ok(!g.routeTo(4).relay)
  g.liveInput('c')
  assert.ok(g.routeTo(4).relay)
  g.liveInput('c')
  assert.equal(g.play.route,undefined)
})

test('a wide throw moves the receiver off the base, a bobble costs time',()=>{
  for(const wide of [true,false]){
    const g=new Game({home:teams[2],away:teams[3],user:1,innings:3,level:0},()=>{})
    g.play={holder:5,log:[]}
    const th=g.routeTo(1),target=th.destination,setup=th.setup
    const values=[0,wide?.99:.1,.5]
    throwFault(g,th,()=>values.shift())
    assert.equal(g.score[1].errors,1)
    if(wide){assert.equal(th.bag,target);assert.notDeepEqual(th.destination,target)}
    else assert.ok(th.setup>setup)
  }
})
