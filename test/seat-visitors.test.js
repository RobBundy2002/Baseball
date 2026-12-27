import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {seatsInView,seatVisitors} from '../src/seat-visitors.js'

function cameraAt(x=0){
  const camera=new T.PerspectiveCamera(56,16/9,.1,300)
  camera.position.set(x,1,0)
  camera.lookAt(x,1,-5)
  camera.updateMatrixWorld()
  return camera
}
function group(count){
  const mesh=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),count)
  const hats=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  const faces=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
  const rows=Array.from({length:count},(_,i)=>{
    const pos=[(i%9-4)*.65,i%4*.3,-5-i*.08]
    hats.setW(i,i%2)
    mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(...pos))
    mesh.setColorAt(i,new T.Color('#9fbbaa'))
    return [pos,0,.93]
  })
  return {mesh,hats,faces,rows}
}
test('nearest seats in front of the lens outrank side seats, all decks use the same test',()=>{
  const rows=[[[0,0,-9]],[[3.5,0,-4]],[[0,0,-4]],[[0,0,3]],[[0,0,-45]],[[0,18,-4]]]
  assert.deepEqual(seatsInView([{rows}],cameraAt()).map(s=>s.i),[2,1,0])
})
test('stadium explorer upgrades exactly one copy of each seat and restores reused parks',()=>{
  const root=new T.Group()
  root.userData.tour={team:{}}
  const g=group(90)
  let generated=0,mid
  function makeMiddle(){
    mid=group(448)
    mid.mesh.geometry.setAttribute('skinTone',mid.faces)
    mid.mesh.geometry.setAttribute('headwear',mid.hats)
    return mid.mesh
  }
  const before=g.hats.array.slice()
  seatVisitors(root,[g],makeMiddle,()=>{
    generated++
    return {root:new T.Group(),place(){},pose(){}}
  })
  const {visitSeats,clearSeats}=root.userData
  const camera=cameraAt()
  visitSeats(camera,1)
  assert.equal(generated,0)
  root.userData.tourSeats=true
  visitSeats(camera,2)
  assert.equal(generated,32)
  assert.equal(mid.mesh.count,58)
  for(let i=0;i<g.rows.length;i++)assert.equal(g.hats.getW(i),-1)
  visitSeats(camera,3,true)
  assert.equal(mid.mesh.count,72)
  visitSeats(cameraAt(84),4)
  assert.deepEqual(g.hats.array,before)
  visitSeats(camera,5)
  assert.equal(generated,32)
  clearSeats()
  assert.deepEqual(g.hats.array,before)
  assert.equal(root.children[0].visible,false)
})
