import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {decodeLikeness,sculptedFace,likenessFor} from '../src/local-likeness.js'

test('only complete, bounded private model grids can be rendered',()=>{
  const rgb=Buffer.alloc(9*9*3,128).toString('base64')
  const data={rows:8,cols:8,color:rgb,blink:rgb,smile:rgb,position:Buffer.alloc(9*9*6).toString('base64')}
  assert.throws(()=>decodeLikeness({...data,cols:5000}))
  assert.throws(()=>decodeLikeness({...data,position:'AA=='}))
  assert.equal(decodeLikeness(data).seatDepth,0)
  assert.equal(decodeLikeness({...data,seatDepth:.015}).seatDepth,.015)
  assert.equal(decodeLikeness({...data,seatDepth:Infinity}).seatDepth,0)
  assert.equal(decodeLikeness({...data,seatDepth:1}).seatDepth,.035)
  const root=new Group()
  const pose=sculptedFace(root,decodeLikeness(data))
  pose(1.1,-.5)
  const head=root.children[0]
  assert.deepEqual(head.morphTargetInfluences,[1,0,0,0,0])
  pose(.2,.4,.1,.25,.8)
  assert.deepEqual(head.morphTargetInfluences,[.2,.4,.8,.25,.06])
  pose(0,0)
  assert.deepEqual(head.morphTargetInfluences,[0,0,0,0,0])
  assert.equal(head.geometry.index.count,8*8*6)
  assert.ok(head.geometry.index.array.every(i=>i<81))
  assert.equal(likenessFor({id:'AK'},{id:'club-9',name:'Example Name'}),undefined)
})
