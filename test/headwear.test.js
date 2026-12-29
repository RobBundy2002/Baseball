import test from 'node:test'
import assert from 'node:assert/strict'
import {headwear,billPoint,crestPatch} from '../src/headwear.js'
import {teams} from '../src/data/teams.js'
import {parkApproach,arteryZ,sideRoad} from '../src/park-approach.js'

test('both headwear detail levels have a curved peak and a clear catcher cage',()=>{
  for(const detail of [false,true])for(const helmet of [false,true]){
    for(const catcher of helmet?[false,true]:[false]){
      const g=headwear({detail,helmet,catcher,cap:'#153456',trim:'#ff9911'})
      g.computeBoundingBox()
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
      assert.ok(catcher?g.boundingBox.max.z<.12:g.boundingBox.max.z>.16)
      assert.equal(g.boundingBox.min.y<-.075,helmet)
      g.dispose()
    }
    assert.ok(billPoint(0,1,helmet)[1]>billPoint(.9,1,helmet)[1])
    const patch=crestPatch(helmet),p=patch.attributes.position
    assert.ok(p.getZ(7)>p.getZ(0))
    patch.dispose()
  }
})

test('park roads span the downtown junction and stadium street without buildings in either lane',()=>{
  for(const team of teams){
    const blocks=[]
    const collect=(c,...args)=>{assert.ok(args.every(Number.isFinite));blocks.push(args)}
    parkApproach(team,{box:collect,cylinder:()=>{},put:()=>{},sign:()=>{},lettering:()=>{}})
    for(const side of [-1,1]){
      const x=side*sideRoad
      assert.ok(blocks.some(([a,y,z,w,h,d])=>a===x&&w===8&&z-d/2===101&&z+d/2===arteryZ))
      for(const [a,y,z,w,h,d] of blocks){
        if(y<1||w<6||h<3||z+d/2<101||z-d/2>arteryZ)continue
        assert.ok(Math.abs(a-x)>=w/2+4,team.id)
      }
    }
  }
})

import {fitScanCrown} from '../src/local-uniform.js'
test('scan visor and temple edges tuck inside the cap without moving the eyes',()=>{
  const eye={x:.034,y:.661,z:.107}
  fitScanCrown(eye)
  assert.deepEqual(eye,{x:.034,y:.661,z:.107})
  for(const sign of [-1,1])for(const [x,y,z] of [[.085,.698,.031],[.044,.712,.164],[.081,.717,-.082],[.072,.774,.053]]){
    const p={x:x*sign,y,z}
    fitScanCrown(p)
    assert.ok(Math.hypot(p.x/.079,(p.z+.0062)/.09,Math.max(0,p.y-.723)/.077)<1.001)
  }
})
