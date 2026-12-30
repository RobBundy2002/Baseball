import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {aerialFrame,landmarkFrame} from '../src/park-framing.js'
import {teams} from '../src/data/teams.js'
import {classic,fence} from '../src/data/parks.js'
import {cityView} from '../src/city.js'
import {blueprint} from '../src/park-venue.js'

function check([eye,target,fov],aspect,points,id){
  const c=new PerspectiveCamera(fov,aspect,.2,800)
  c.position.set(...eye)
  c.lookAt(...target)
  c.updateMatrixWorld()
  for(const point of points){
    const {x,y,z}=new Vector3(...point).project(c)
    assert.ok(Math.max(Math.abs(x),Math.abs(y))<1&&z>-1&&z<1,id+' '+point+' at '+aspect)
  }
}

test('park tour keeps the diamond, fence and landmark crowns in frame throughout the pan',()=>{
  for(const t of [...teams,...teams.map(classic).filter(Boolean)]){
    const cf=fence(t,0),site=cityView(t,cf,blueprint(t).side)
    for(const aspect of [9/16,1,16/9])for(const slide of [-1,0,1]){
      const points=[[0,0,0],[0,34,39]]
      for(const a of [-Math.PI/4,0,Math.PI/4]){
        const r=fence(t,a)+14
        points.push([Math.sin(a)*r,14,-Math.cos(a)*r])
      }
      check(aerialFrame(cf,slide,aspect),aspect,points,t.id)
      if(!['VA','AK','HI'].includes(t.id)){
        const {x,z,top,fit}=site
        check(landmarkFrame(site,slide,aspect),aspect,[[x,top*fit,z],[x,top*fit*.4,z]],t.id)
      }
    }
  }
})
