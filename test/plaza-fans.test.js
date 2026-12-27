import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {fanLook} from '../src/plaza-fans.js'
import {teams} from '../src/data/teams.js'
import {ridgelines} from '../src/ridgelines.js'
import {dispose} from '../src/park.js'

test('supporters keep independent looks on the same block without roster identity',()=>{
  for(const team of teams){
    const fans=Array.from({length:35},(_,id)=>fanLook(team,id))
    assert.equal(new Set(fans.map(f=>f.woman)).size,2)
    assert.equal(new Set(fans.map(f=>f.seed)).size,35)
    assert.ok(new Set(fans.map(f=>f.skin)).size>=4)
    for(const [id,f] of fans.entries()){
      assert.deepEqual(f,fanLook({...team,roster:[]},id))
      assert.ok(f.height>=.85&&f.height<=1.06)
      assert.ok(!('name' in f))
    }
  }
})

test('regional terrain tapers below the horizon at both rooftop sightlines',()=>{
  const root=new Group()
  const uniforms={night:{value:0},cover:{value:0},sun:{value:new Vector3(0,.6,-1)}}
  for(const id of ['VA','CO','AZ','ME']){
    ridgelines(root,teams.find(t=>t.id===id),{material:{uniforms}})
    const mesh=root.getObjectByName('Regional terrain')
    const points=mesh.geometry.attributes.position
    assert.ok(points.getY(0)<0&&points.getY(points.count-1)<0)
    dispose(mesh)
  }
})
