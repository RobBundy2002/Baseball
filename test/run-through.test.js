import test from 'node:test'
import assert from 'node:assert/strict'
import {runThroughFirst} from '../src/finish.js'
import {bases} from '../src/ground.js'
test('force at first preserves stride through the base without changing scoring',()=>{
  const run=Object.freeze({start:0,throughFirst:true,out:true,outAt:3,pos:.92,meters:25,velocity:.3})
  const before=runThroughFirst(run,3),bag=runThroughFirst(run,3+.08/.3),past=runThroughFirst(run,3.6)
  assert.ok(before.position[0]<bases[1][0]&&Math.abs(bag.position[0]-bases[1][0])<.0001)
  assert.ok(past.position[0]>bases[1][0]&&past.position[1]<bases[1][1])
  assert.equal(before.pace,bag.pace)
  assert.equal(runThroughFirst(run,7).pace,0)
  assert.deepEqual(runThroughFirst(run,3.6),past)
  for(const patch of [{start:1},{slide:{}},{throughFirst:false},{out:false}])assert.equal(runThroughFirst({...run,...patch},4),null)
})
import {coverPlate,batteryExit} from '../src/fielding.js'
import {teams} from '../src/data/teams.js'
import {player} from '../src/player.js'
import {Quaternion} from 'three'
test('the catcher rises before stepping out, then covers the plate',()=>{
  for(const hz of [30,60,120]){
    let d=0
    for(let i=1;i<=hz;i++){
      const age=i/hz
      d+=coverPlate(age,1/hz)
      if(age<.31)assert.equal(d,0)
      if(age<.2)assert.equal(batteryExit(age).scale,0)
      if(age>.5)assert.equal(batteryExit(age).rise,1)
    }
    assert.ok(d>=1.25&&d<1.5)
  }
})
test('pitcher tracks home without an extreme head turn and neck pivot stays attached',()=>{
  const team=teams[0]
  for(const model of ['woman','man']){
    const p=player(team,true,'pitch',{...team.roster[9],model},true,0)
    const trunk=p.head.parent
    let sk
    p.body.traverse(o=>{if(o.isSkinnedMesh)sk=o.skeleton})
    for(const mode of ['wind','throwing'])for(let j=0;j<132;j++){
      p.pose(j/60,{[mode]:j/60,live:mode==='throwing',distance:50})
      assert.ok(p.head.quaternion.angleTo(new Quaternion())<=1.161)
      const anchor=sk.bones[4].position.clone().sub(trunk.position).applyQuaternion(trunk.quaternion.clone().invert())
      assert.ok(Math.abs(anchor.x)<1e-6&&Math.abs(anchor.z+.014)<1e-6)
    }
  }
})
