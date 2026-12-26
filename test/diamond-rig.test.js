import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {diamondRig} from '../src/diamond-rig.js'
import {uniformWear} from '../src/player-uniform.js'
import {dispose} from '../src/park.js'

function athlete(woman){
  const body=new T.Group(),pelvis=new T.Group(),trunk=new T.Group()
  const wear=uniformWear({},7)
  const trousers=new T.MeshStandardMaterial(),arm=new T.MeshStandardMaterial()
  const rig=diamondRig({body,pelvis,trunk,woman,frame:0,wear,trousers,arms:[arm],pants:'#fafafa'})
  return {...rig,body,pelvis,trunk,wear}
}

test('the detailed player has one connected, outward-facing body with normalized weights',()=>{
  for(const woman of [true,false]){
    const {mesh,body}=athlete(woman)
    const {index,attributes}=mesh.geometry
    const {position,skinWeight,skinIndex}=attributes
    const parent=Array.from({length:position.count},(_,i)=>i)
    const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
    const a=new T.Vector3(),b=a.clone(),c=a.clone()
    let volume=0
    for(let i=0;i<index.count;i+=3){
      const [x,y,z]=[index.getX(i),index.getX(i+1),index.getX(i+2)]
      parent[root(y)]=root(x)
      parent[root(z)]=root(x)
      a.fromBufferAttribute(position,x)
      b.fromBufferAttribute(position,y)
      c.fromBufferAttribute(position,z)
      volume+=a.dot(b.cross(c))/6
    }
    assert.ok(volume>.04&&volume<.1)
    assert.equal(new Set(Array.from(index.array,root)).size,1)
    const joints=new Set()
    for(let i=0;i<position.count;i++){
      let sum=0
      for(let j=0;j<4;j++){
        const weight=skinWeight.getComponent(i,j)
        assert.ok(weight>=0)
        sum+=weight
        if(weight)joints.add(skinIndex.getComponent(i,j))
      }
      assert.ok(Math.abs(sum-1)<1e-5)
    }
    assert.equal(joints.size,14)
    assert.ok(Math.max(...joints)<mesh.skeleton.bones.length)
    dispose(body)
  }
})

test('cuffs follow the wrist, even in deep flexion, and stains stay on the individual kit',()=>{
  for(const woman of [true,false]){
    const {mesh,body,pelvis,trunk,side,wear}=athlete(woman)
    const {color,skinIndex,skinWeight,position}=mesh.geometry.attributes
    const start=color.array.slice()
    wear.stain('slide')
    assert.notDeepEqual(start,color.array)
    wear.clean()
    assert.deepEqual(start,color.array)
    const vertex=new T.Vector3()
    for(const sign of [-1,1]){
      const limb=side(sign),bone=sign<0?5:9
      const end=mesh.skeleton.boneInverses[bone].clone().invert()
      const cuff=new T.Vector3(0,-.321,0).applyMatrix4(end)
      let closest=-1,distance=Infinity
      for(let i=0;i<position.count;i++){
        if(skinIndex.getX(i)!==bone||skinWeight.getX(i)<.99)continue
        const d=vertex.fromBufferAttribute(position,i).distanceTo(cuff)
        if(d<distance){closest=i;distance=d}
      }
      assert.ok(closest>=0)
      for(let i=0;i<=30;i++){
        const t=i/30
        trunk.rotation.y=t*1.2
        pelvis.rotation.y=t*.7
        const shoulder=new T.Vector3(sign*.17,.401,0).applyQuaternion(trunk.quaternion)
        const elbow=shoulder.clone().add(new T.Vector3(0,-.2,.25))
        const wrist=elbow.clone().add(new T.Vector3(-.21*sign,.18*t,.21-.3*t))
        limb.arm(shoulder,elbow,wrist)
        limb.leg(new T.Vector3(sign*.09,-.032,0),new T.Vector3(sign*.1,-.45+.4*t,.4*t),new T.Vector3(sign*.14,-.9+.48*t,.18*t))
        body.updateMatrixWorld(true)
        mesh.getVertexPosition(closest,vertex)
        assert.ok(vertex.distanceTo(wrist)<.04)
        for(const b of mesh.skeleton.bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
      }
    }
    let freed=0
    for(const material of mesh.material)material.addEventListener('dispose',()=>freed++)
    dispose(body)
    assert.equal(freed,2)
  }
})
