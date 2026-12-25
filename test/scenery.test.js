import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {teams} from '../src/data/teams.js'
import {cityView} from '../src/city.js'
import {crossings,waterfront} from '../src/riverfront.js'
import {passingScene} from '../src/passing-scene.js'
import {streetscape} from '../src/streetscape.js'
import {ridgelines} from '../src/ridgelines.js'
import {dispose} from '../src/park.js'

test('each skyline has a district, terrain, and only named bridges cross the water',()=>{
  const uniforms={night:{value:0},sun:{value:new Vector3(0,.5,-1)},cover:{value:0}}
  const sky={material:{uniforms}}
  for(const team of teams){
    if(team.id==='AK')continue // Chugach Mountains have a separate renderer and test.
    const root=new Group(),site=cityView(team,122,1)
    const check=(_, ...args)=>assert.ok(args.flat().every(Number.isFinite),team.id)
    streetscape(root,team,site,sky,{box:check,cylinder:check,beam:check,put:(_,c,...args)=>check(c,...args)})
    ridgelines(root,team,sky)
    assert.equal(!!root.getObjectByName('Waterfront'),waterfront(team.id))
    assert.equal(crossings.has(team.id),site.name.endsWith('Bridge'))
    assert.ok(root.getObjectByName('District facades').count>5)
    const geo=root.getObjectByName('Regional terrain').geometry
    assert.ok(geo.attributes.position.array.every(Number.isFinite))
    assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count))
    if(team.id==='VA')assert.ok(geo.attributes.position.array.every((y,i)=>i%3!==1||y<90))
    dispose(root)
  }
})

test('distant traffic respects the instance budget and follows replay time',()=>{
  for(const team of teams){
    const root=new Group(),site=cityView(team,122,1)
    const tick=passingScene(root,waterfront(team.id),team.seed,team.id,site)
    const mesh=root.children[0]
    const frame=t=>{
      tick(t,false)
      assert.ok(mesh.count<=mesh.instanceMatrix.count)
      const data=mesh.instanceMatrix.array.slice(0,16*mesh.count)
      assert.ok(data.every(Number.isFinite))
      return data
    }
    const initial=frame(0)
    assert.notDeepEqual(frame(18),initial)
    assert.deepEqual(frame(0),initial)
    tick(1,true)
    assert.equal(mesh.visible,false)
    dispose(root)
  }
})
