import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {chugach} from '../src/alaska.js'
import {dispose} from '../src/park.js'

test('Aurora Basin keeps three continuous terrain layers outside the field and the tram follows replay time',()=>{
  const park=new Group()
  const sky={material:{uniforms:{night:{value:1}}}}
  const finite=(...numbers)=>assert.ok(numbers.flat().every(Number.isFinite))
  const box=(_, ...args)=>finite(...args)
  chugach(park,sky,2,{box,beam:box,put:(_,color,...args)=>box(color,...args)})
  const {geometry}=park.getObjectByName('Chugach Mountains')
  const {position,normal,layer}=geometry.attributes
  assert.equal(new Set(layer.array).size,3)
  assert.ok(normal.array.every(Number.isFinite))
  for(let i=0;i<position.count;i++){
    const r=Math.hypot(position.getX(i),position.getZ(i))
    assert.ok(r>150&&r<500&&Number.isFinite(position.getY(i)))
  }
  const indices=geometry.index.array
  for(let i=0;i<indices.length;i+=3){
    assert.equal(layer.getX(indices[i]),layer.getX(indices[i+1]))
    assert.equal(layer.getX(indices[i]),layer.getX(indices[i+2]))
  }
  const cars=park.getObjectByName('Aerial tram')
  const matrices=t=>{
    park.userData.tram(t)
    return cars.instanceMatrix.array.slice()
  }
  const first=matrices(2)
  assert.notDeepEqual(first,matrices(18))
  assert.deepEqual(first,matrices(2))
  dispose(park)
})
