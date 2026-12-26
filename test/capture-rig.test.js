import {test} from 'node:test'
import assert from 'node:assert/strict'
import {motionDeck,legGuide} from '../src/capture-rig.js'
import {garmentFit} from '../src/local-likeness.js'
import {Vector3} from 'three'

test('all five retargeted captures blend from the previous pose and preserve unit limb axes',()=>{
  const deck=motionDeck()
  for(const name of ['walk','run','pitch','swing','bunt','fit']){
    const before=deck.update(0)
    deck.play(name)
    const start=deck.update(0)
    assert.ok(Math.abs(start.turn-before.turn)<1e-5)
    for(let i=0;i<130;i++){
      const pose=deck.update(1/60)
      for(const axis of pose.limbs.flat())assert.ok(Math.abs(axis.length()-1)<1e-5)
      assert.ok(Number.isFinite(pose.yaw+pose.turn+pose.lean+pose.tilt))
    }
  }
  assert.equal(deck.update(0).turn,0)
})

test('leg guidance is seekable, clamps both ends and leaves zero weight untouched',()=>{
  for(const name of ['pitch','swing','bunt'])for(const i of [0,1]){
    const guide=(t,w=1)=>{
      const pole=new Vector3(0,0,1)
      legGuide(name,t,i,pole,w)
      return pole
    }
    assert.deepEqual(guide(-1),guide(0))
    assert.deepEqual(guide(2),guide(1))
    assert.deepEqual(guide(.25,0),new Vector3(0,0,1))
    assert.ok(guide(.7).distanceTo(guide(.70001))<.01)
  }
})

test('garment measurements are optional, bounded and local to the player',()=>{
  const rows=Array.from({length:4},()=>[120,110,108,100,100,100])
  assert.equal(garmentFit(null),undefined)
  assert.equal(garmentFit(rows.slice(0,2)),undefined)
  const fit=garmentFit(rows)
  for(const amount of fit.flat())assert.ok(amount>0&&amount<=.095)
  rows[0][2]=0
  assert.equal(garmentFit(rows),undefined)
})
