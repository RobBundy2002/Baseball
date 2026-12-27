import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createMitt} from '../src/field-mitt.js'

const kinds=['infield','outfield','pitcher','first','catcher']
function create(kind,detail=true){
  const glove=new T.Group()
  const mesh=(group,geometry,material)=>{
    const m=new T.Mesh(geometry,material)
    group.add(m)
    return m
  }
  const rig=createMitt({glove,mesh,detail,kind,leather:'#86502c',seam:'#d0b563'})
  return {...rig,glove}
}

test('position-specific glove builds work with both leather shaders and the distant skin batch',()=>{
  for(const detail of [false,true]){
    const heights=[]
    for(const kind of kinds){
      const {glove}=create(kind,detail)
      const bounds=new T.Box3().setFromObject(glove)
      const size=bounds.getSize(new T.Vector3())
      heights.push(size.y)
      let calls=0,vertices=0
      glove.traverse(m=>{
        if(!m.geometry)return
        const g=m.geometry
        calls++;vertices+=g.attributes.position.count
        for(const key of ['position','normal','color','uv']){
          const attr=g.attributes[key]
          assert.equal(attr.count,g.attributes.position.count)
          assert.ok(attr.array.every(Number.isFinite))
        }
        assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
        if(detail)assert.ok(m.material.bumpMap&&m.material.roughnessMap)
      })
      assert.equal(calls,4)
      assert.ok(vertices<(detail?5000:1300))
      assert.ok(size.x>.29&&size.x<.39)
    }
    assert.ok(heights[0]<heights[1]&&heights[0]<heights[3])
    assert.equal(new Set(heights).size,kinds.length)
  }
})

test('web lacing follows the thumb hinge and returns to bind pose without accumulating error',()=>{
  for(const kind of kinds){
    const {glove,thumb,web,flex}=create(kind)
    const {position}=glove.getObjectByName('Laced web').geometry.attributes
    const source=position.array.slice()
    // The final five rings of six vertices form the top horizontal cord.
    const anchor=position.count-30
    const first=new T.Vector3().fromBufferAttribute(position,anchor).add(web.position).sub(thumb.position)
    for(const u of [.15,.5,1,.8,.02,0]){
      thumb.rotation.set(.19*u,.82*u,-.36*u)
      web.rotation.set(.78*u,-.46*u,.12*u)
      flex()
      const left=first.clone().applyMatrix4(thumb.matrix)
      const right=new T.Vector3().fromBufferAttribute(position,anchor).applyMatrix4(web.matrix)
      assert.ok(left.distanceTo(right)<1e-6)
      assert.ok(position.array.every(Number.isFinite))
    }
    assert.ok(source.every((v,i)=>Math.abs(v-position.array[i])<1e-6))
  }
})
