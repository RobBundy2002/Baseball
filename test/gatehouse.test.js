import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {teams} from '../src/data/teams.js'
import {entrance,approach} from '../src/park-arrival.js'
import {streetDesign} from '../src/gatehouse.js'
import {diningDeck,suiteLounge} from '../src/club-terrace.js'

test('district entrances cover every park with finite, textured elevations and clear arrivals',t=>{
  const old=globalThis.document
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const fronts=new Set(),materials=new Set(),profiles=new Set()
  for(const team of teams){
    const root=new Group(),style=streetDesign(team)
    fronts.add(style.crown);materials.add(style.finish)
    profiles.add([style.sign,style.crown,style.side,style.height,style.bays].join('/'))
    let count=0
    const piece=(color,...args)=>{
      assert.match(color,/^#[a-fA-F0-9]{6}$/,team.id)
      assert.ok(args.flat().every(Number.isFinite),team.id)
      count++
    }
    const guests=[]
    const parts={root,box:piece,beam:piece,cylinder:piece,put:(type,...args)=>piece(...args),
      sign:()=>{},night:team.index%2===0,fan:(x,y,z)=>guests.push([x,y,z]),lettering:()=>{}}
    const flutter=entrance(team,parts)
    flutter({phase:2.6,strength:.52})
    assert.equal(root.userData.gates.length,style.bays+2)
    assert.ok(Math.max(...root.userData.gates.map(Math.abs))<14.5)
    let previous=Infinity
    for(const u of [0,.1,.25,.52,.77,.9,1]){
      const [camera,target,fov]=approach(team,u)
      assert.ok(camera.y<previous&&camera.y>3&&camera.z>71&&target.z<46&&fov>34)
      previous=camera.y
    }
    diningDeck(team,parts);suiteLounge(team,16,26,parts)
    assert.ok(count>300&&count<1400,team.id+' · '+count)
    assert.ok(guests.length>=8)
    assert.ok(guests.every(([x,y,z])=>x>-51&&x<-41&&y>=8.3&&z>56&&z<68))
    const walls=root.children.filter(o=>o.name.startsWith('Gatehouse · '))
    assert.equal(walls.length,2)
    const lights=root.getObjectByName('Gatehouse lamps')
    assert.ok(lights.isInstancedMesh&&lights.count>0&&lights.count<=lights.instanceMatrix.count)
    for(const mesh of root.children){
      for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
      mesh.geometry.dispose()
      mesh.material.map?.dispose()
      mesh.material.dispose()
    }
  }
  assert.equal(profiles.size,50)
  assert.equal(fronts.size,9)
  assert.equal(materials.size,5)
})
