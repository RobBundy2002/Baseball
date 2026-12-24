import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {teams} from '../src/data/teams.js'
import {approach} from '../src/park-arrival.js'
import {breeze,nightLights} from '../src/park-lights.js'
import {homeRunWave,responseAt,standFor} from '../src/crowd.js'
import {showers} from '../src/park-venue.js'
import {roofMascot} from '../src/park-mascot.js'

function canvas(t){
  const original=globalThis.document
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
  const ctx=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
}

test('a home run reaches the landing section before the opposite stands, also on a seek',()=>{
  const g={phase:'result',age:.45,play:{homer:true,pos:[0,-120],air:5,flight:t=>26*t}}
  const wave=homeRunWave(g)
  assert.equal(wave.z,-130)
  assert.equal(responseAt(wave,0,-130),1)
  assert.equal(responseAt(wave,0,15),0)
  g.age=2.67
  assert.equal(responseAt(homeRunWave(g),0,15),1)
  assert.equal(responseAt(homeRunWave(g),0,-130),0)
  g.age=.45
  assert.deepEqual(homeRunWave(g),wave)
  g.phase='ready'
  assert.equal(homeRunWave(g),null)
})

test('all entrances stay outside the gates and the mascots perform within their buffers',t=>{
  canvas(t)
  const dugouts=[{side:1,panel:5,len:11,P:(...v)=>v,rot:0}]
  for(const team of teams){
    const root=new T.Group()
    const update=roofMascot(root,team,dugouts)
    for(const n of [0,.3,1]){
      const [pos,focus,fov]=approach(team,n)
      assert.ok(pos.z>70&&focus.z<46&&fov>30)
      update(n,{phase:'change',inning:7,half:1,age:n})
      const [from,to]=root.userData.stretch(n)
      assert.ok(from.distanceTo(to)>5)
      const suit=root.children[0].children[0]
      assert.ok(suit.count>20&&suit.count<suit.instanceMatrix.count)
      assert.ok(suit.instanceMatrix.array.every(Number.isFinite))
    }
  }
})

test('night shadows track visible actors without extra shadow cameras and rain exposes wetness',t=>{
  canvas(t)
  const root=new T.Group(),crew=new T.Group(),key=new T.DirectionalLight()
  const update=nightLights(root,key,new T.DirectionalLight())
  const actor=new T.Group()
  actor.position.set(-2,0,-18.44)
  crew.add(actor);update(crew)
  const shadows=root.children.find(m=>m.isInstancedMesh)
  assert.equal(shadows.count,3)
  assert.ok(shadows.instanceMatrix.array.every(Number.isFinite))
  actor.visible=false;update(crew);assert.equal(shadows.count,0)
  const rain=showers(root,teams.find(team=>team.biome==='coast'))
  assert.equal(rain(10,.3,false),0)
  assert.equal(rain(10,1,false),1)
  assert.equal(rain(10,1,true),1)
  assert.ok(breeze(10,46,.9).strength>breeze(10,46,.1).strength)
})

test('the crowd gets up for late close counts, ceremonies and mascot prompts',()=>{
  const g={phase:'ready',inning:9,opts:{innings:9},runs:[2,3],strikes:2}
  assert.ok(standFor(g))
  assert.ok(!standFor({...g,inning:6}))
  assert.ok(!standFor({...g,runs:[3,7]}))
  assert.ok(standFor({...g,phase:'change',half:1,inning:3}))
  assert.ok(standFor({...g,warming:true,pregame:{part:'anthem'}}))
  assert.ok(!standFor({...g,cage:true}))
})
