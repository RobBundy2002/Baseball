import test from 'node:test'
import assert from 'node:assert/strict'
import {defenseFrame,fieldGuide} from '../src/defense-camera.js'

test('a fly target stays put through route changes and fielder switches',()=>{
  const p={air:4.2,dest:[26,-87],holder:-1,selected:0}
  const g={active:true,play:p,fielders:[[21,-90],[21,-90]]}
  for(let frame=0;frame<=250;frame++){
    g.age=frame/60
    p.selected=frame%2
    p.target=[15+frame%20,-85-frame%12]
    const first=defenseFrame(g,[20,7,-80],1.78)
    assert.deepEqual(fieldGuide(p,g.age),{point:p.dest,opacity:.88})
    p.target=[50,-118]
    assert.deepEqual(defenseFrame(g,[20,7,-80],1.78),first)
  }
})

test('fade at the first bounce or wall hit, then guide the chase without moving a visible circle',()=>{
  for(const impact of [undefined,{time:2}]){
    const p={ground:true,air:3.8,impact,dest:[20,-91],target:[10,-78]}
    const t=impact?.time??p.air
    const fading=fieldGuide(p,t+.09)
    assert.equal(fading.point,p.dest)
    assert.ok(fading.opacity>0&&fading.opacity<.88)
    assert.equal(fieldGuide(p,t+.21).opacity,0)
    assert.deepEqual(fieldGuide(p,t+.45),{point:p.target,opacity:0})
    assert.equal(fieldGuide({...p,air:.2},t).point,p.target)
  }
})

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
