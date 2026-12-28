import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {teams} from '../src/data/teams.js'
import {project,weatherRoof,roofDemand} from '../src/park-season.js'
import {circuit,wayPoint} from '../src/concourse.js'
import {departures} from '../src/park-events.js'
import {planFor,ceremonyCard} from '../src/pregame-plan.js'
import {heritage} from '../src/data/heritage.js'
test('concourse completes a closed circuit and stays inside railings',()=>{
  assert.ok(wayPoint(0).distanceTo(wayPoint(circuit))<1e-8)
  assert.ok(wayPoint(0,-100).distanceTo(wayPoint(0))<3)
  assert.ok(wayPoint(0,100).distanceTo(wayPoint(0))<3)
})
test('storm closes the five modern field roofs and rolls panels back in dry weather',()=>{
  let moving=0
  for(const home of teams){
    const root=new T.Group(),step=weatherRoof(root,home)
    assert.equal(roofDemand({...home,historic:true},1),0)
    if(!roofDemand(home,1)){assert.equal(step(1,8),0);continue}
    moving++
    assert.equal(step(1,3),.5)
    assert.equal(step(1,3),1)
    assert.equal(root.children.length,8)
    assert.deepEqual(root.children.map(m=>m.position.x),[-98,-70,-42,-14,98,70,42,14])
    assert.equal(step(0,6),0)
    assert.ok(root.children.every(m=>!m.visible))
  }
  assert.equal(moving,5)
})
test('the first pitch belongs to the home club legend and does not move the anthem into the game',()=>{
  for(const home of teams){
    const g={opts:{home},teams:[teams[(home.index+1)%50],home]}
    const plan=planFor(g,'Full',0,[])
    const cue=plan.segments.find(s=>s.part==='firstPitch')
    assert.equal(ceremonyCard(g,cue)[2],heritage[home.id].legend)
    assert.equal(plan.segments.filter(s=>s.part==='firstPitch').length,1)
    assert.ok(cue.at<plan.segments.find(s=>s.part==='anthem').at)
  }
})
test('franchise renovation stages cap at ring of honor and playoff crowds stay through blowouts',()=>{
  assert.deepEqual([1,2,3,4,23].map(project),[0,1,2,3,3])
  const g={opts:{innings:9},runs:[14,0],inning:9}
  assert.ok(departures(g)>0)
  g.opts.postseason=true
  assert.equal(departures(g),0)
})
