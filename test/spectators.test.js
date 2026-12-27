import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {teams} from '../src/data/teams.js'
import {autographPose,parkPeople} from '../src/park-people.js'
import {crowdSeat,souvenirHand} from '../src/stand-detail.js'
import {populate} from '../src/crowd.js'

test('a souvenir reaches an occupied seat, dips into its glove and is then held up',()=>{
  const fans=[[[0,2,-88],0,1],[[1,2,-88],0,1]]
  assert.equal(crowdSeat(fans,[0,80,-88],1.65,1,true),null)
  const selected=crowdSeat(fans,[1,3.42,-88],1.65,1,true)
  assert.deepEqual(selected.pos,[1,2,-88])
  const hand=t=>souvenirHand(selected.pos,0,1,t)
  assert.ok(hand(.11)[1]<hand(0)[1]&&hand(.7)[1]>hand(0)[1])
  assert.ok(hand(.7)[2]<hand(.11)[2])
  const root=new T.Group()
  populate(root,[[[0,2,-88],0,1,'#fff','#aaa',false]],c=>new T.Color(c),'#446688')
  const g={phase:'result',age:.5,play:{homer:true,elapsed:2,landing:{kind:'stands',point:[0,3.44,-88],time:2}}}
  root.userData.animate(1,1,g)
  const target=root.userData.souvenir(g)
  assert.ok(target&&target[1]>3.5)
  g.age=.09
  assert.ok(root.userData.souvenir(g)[1]<target[1])
  g.age=.5
  assert.deepEqual(root.userData.souvenir(g),target)
  g.play={...g.play,landing:{kind:'wall'}}
  assert.equal(root.userData.souvenir(g),null)
})

test('autograph exchange follows the signing stroke and fits full gate capacity',()=>{
  assert.equal(autographPose(1).signing,1)
  assert.equal(autographPose(3.8).exchange,1)
  assert.equal(autographPose(5).hold,1)
  assert.deepEqual(autographPose(0),autographPose(7.5))
  const root=new T.Group()
  root.userData.gates=[-12,-8,-4,0,4,8,12]
  const panel=i=>({P:(x,y,z)=>[x,y,z],len:11,side:i%2,panel:i,rot:.45})
  const aisles=Array.from({length:12},(_,i)=>[[0,0,0],[10,i,0]])
  const update=parkPeople(root,teams[0],Array.from({length:6},(_,i)=>panel(i)),[panel(0),panel(1)],aisles)
  for(const t of [0,1,2,3.85,5,7,24]){
    update(t,null,false)
    for(const mesh of root.children){
      assert.ok(mesh.count>0&&mesh.count<=mesh.instanceMatrix.count,mesh.count+' / '+mesh.instanceMatrix.count)
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    }
  }
})
