import test from 'node:test'
import assert from 'node:assert/strict'
import {defenseFrame} from '../src/defense-camera.js'

test('fielding, relay and tag share one zoom, including the result',()=>{
  const game={active:true,fielders:[[0,-64],[19,-19]],play:{holder:-1,selected:0}}
  for(const aspect of [.65,1.8]){
    const frame=()=>defenseFrame(game,[4,2,-48],aspect)
    const first=frame()
    for(const phase of [{holder:0,queue:1,holdTime:1},{throw:{destination:[19,-19],elapsed:.24}},{holder:1,throw:null}]){
      Object.assign(game.play,phase)
      assert.equal(frame().fov,first.fov)
      frame().eye.forEach((x,i)=>assert.ok(Math.abs(x-frame().aim[i]-first.eye[i]+first.aim[i])<1e-6))
    }
    game.phase='result';game.active=false
    assert.equal(frame().fov,first.fov)
    game.active=true
    for(const key of ['hitting','replay','cage']){
      game[key]=true;assert.equal(frame(),null);game[key]=false
    }
  }
})

test('deep contact keeps the selected player in frame while the ball is still near the plate',()=>{
  const g={active:true,play:{holder:-1,selected:0,target:[-31,-112]},fielders:[[-19,-95]]}
  const {eye,aim,fov}=defenseFrame(g,[1,4,-5],1.77)
  assert.ok(Math.hypot(aim[0]+19,aim[2]+95)<=9.01)
  assert.ok(eye[1]>=21&&fov>=48)
})

test('one continuous push then a single pull back after receipt, even on a double play',()=>{
  const g={active:true,fielders:[[1,-50]],play:{holder:-1,selected:0,target:[3,-53]}}
  const height=t=>{g.age=t;return defenseFrame(g,[2,1,-45],1.6).eye[1]}
  const wide=height(.2),mid=height(.88),held=height(1.6)
  assert.ok(wide>mid&&mid>held)
  g.play.throw={destination:[19,-19]}
  assert.equal(height(3),held)
  g.play.receivedAt=3.1
  assert.equal(height(3.15),held)
  assert.ok(height(3.8)>held&&height(4.4)>height(3.8))
  assert.equal(height(4.4),height(7))
})
