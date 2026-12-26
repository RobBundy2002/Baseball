import test from 'node:test'
import assert from 'node:assert/strict'
import {NoColorSpace} from 'three'
import {equipmentMaterial,resin,stainHandle} from '../src/equipment-surface.js'

test('fabric, leather and timber share deterministic linear surface maps only within a material type',()=>{
  const maps=new Set()
  for(const kind of ['cloth','leather','bat']){
    const mat=equipmentMaterial(kind)
    const texture=mat.roughnessMap
    assert.equal(mat.bumpMap,texture)
    assert.equal(texture.colorSpace,NoColorSpace)
    assert.equal(texture,equipmentMaterial(kind).roughnessMap)
    maps.add(texture)
    const {data}=texture.image
    let lo=255,hi=0
    for(let i=1;i<data.length;i+=4){
      lo=Math.min(lo,data[i])
      hi=Math.max(hi,data[i])
    }
    assert.ok(lo>0&&hi-lo>25)
    mat.dispose()
  }
  assert.equal(maps.size,3)
})

test('pine tar changes colour and roughness together and stays off the barrel',()=>{
  const {data}=equipmentMaterial('bat').roughnessMap.image
  const patch={data:new Uint8ClampedArray(256*260*4).fill(255)}
  stainHandle({getImageData:()=>patch,putImageData:()=>{}})
  let coated=0,clean=0
  for(let x=0;x<256;x++){
    assert.equal(resin(x/256,.8,x,819),0)
    assert.equal(resin(x/256,.15,x,154),0)
    assert.ok(patch.data[((1023-305-552)*256+x)*4]<250)
    coated+=data[(305*256+x)*4+1]
    clean+=data[(819*256+x)*4+1]
  }
  assert.ok(coated<clean*.8)
})
