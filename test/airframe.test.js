import test from 'node:test'
import assert from 'node:assert/strict'
import {airframe} from '../src/aircraft.js'
import {flyover} from '../src/flyover.js'
import {Group} from 'three'

test('both aircraft have a solid swept silhouette and finite normals in one batch',()=>{
  for(const demo of [true,false]){
    const {geometry:g}=airframe(demo)
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    assert.ok(Object.values(g.attributes).every(a=>a.array.every(Number.isFinite)))
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert.ok(max.x>6&&min.x< -6&&max.z>7&&min.z< -6&&max.y>2.5)
    assert.equal(g.attributes.position.count,g.attributes.color.count)
  }
})
test('flyover shares five airframes and seeking restores formation and bank',()=>{
  const v={crew:new Group(),models:new Map(),camera:{aspect:16/9},shot(){}}
  const sample=t=>{
    flyover(v,t)
    const [formation]=v.crew.children
    assert.equal(formation.children.length,5)
    assert.equal(new Set(formation.children.map(j=>j.children[0].geometry)).size,1)
    return formation.children[0].children[0].rotation.z
  }
  const start=sample(1)
  assert.notEqual(sample(8),start)
  assert.equal(start,sample(1))
  assert.equal(v.crew.children.length,1)
})
