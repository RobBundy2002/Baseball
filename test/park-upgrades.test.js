import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {teams,fence} from '../src/data/teams.js'
import {waterfront} from '../src/riverfront.js'
import {foulLimit} from '../src/plays.js'
import {bases,foulTerritory} from '../src/ground.js'
import {canopyTravel,slidingRoof} from '../src/park-canopy.js'
import {passingScene,plazaVehicle,pedestrianLight} from '../src/passing-scene.js'
import {turfCuts,turfCut} from '../src/turf.js'
import {boardReplay} from '../src/stadium-graphics.js'
import {rakePass} from '../src/park-events.js'

test('foul rays meet the surveyed pole, corner return, straight and backstop in all parks',()=>{
  const radii=new Set()
  for(const team of teams){
    const r=foulTerritory(team)
    radii.add(r)
    for(const side of [-1,1]){
      const pole=fence(team,side*Math.PI/4)
      const wall=a=>foulLimit(side*(Math.PI/4+a),pole,team)
      assert.equal(wall(0),pole)
      assert.equal(wall(Math.PI/2),r)
      const turn=Math.atan2(r,pole-r)
      for(const k of [.1,.5,.99,1,1.01,2]){
        const a=turn*k,d=wall(a),x=d*Math.cos(a),y=d*Math.sin(a)
        assert.ok(Math.abs((k<=1?Math.hypot(x-pole+r,y):y)-r)<1e-6,team.id)
      }
    }
  }
  assert.ok(radii.size>5)
})

test('weather moves grandstand panels in a single draw and historic roofs stay fixed',()=>{
  const moving=teams.filter(canopyTravel)
  assert.equal(moving.length,5)
  for(const team of moving){
    const root=new T.Group()
    const update=slidingRoof(root,team,[[[3,12,1],[4,12,1],[3,13,8],[4,13,8]]])
    assert.equal(root.children.length,1)
    const roof=root.children[0]
    update(0,1)
    assert.equal(roof.morphTargetInfluences[0],1)
    update(0,0)
    assert.ok(roof.morphTargetInfluences[0]>=0&&roof.morphTargetInfluences[0]<=1)
    assert.equal(roof.geometry.attributes.position.count,roof.geometry.morphAttributes.position[0].count)
    assert.equal(canopyTravel({...team,historic:true}),0)
    roof.geometry.dispose();roof.material.dispose()
  }
})

test('the crossing stays clear during the walk cycle and moving city parts fit a single buffer',()=>{
  for(let t=0;t<60;t+=.1)if(pedestrianLight(t)){
    for(let j=0;j<4;j++)assert.ok(plazaVehicle(t,j)<-7)
  }
  for(const team of teams){
    const root=new T.Group()
    const move=passingScene(root,waterfront(team.id),team.seed,team.id,{x:43,z:-164},team.primary)
    const mesh=root.children[0]
    for(const t of [0,1,9,13,18,24,35,49,61]){
      move(t,false,t===9)
      assert.ok(mesh.count>0&&mesh.count<=mesh.instanceMatrix.count,team.id)
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    }
    move(64,true)
    mesh.dispose();mesh.geometry.dispose();mesh.material.dispose()
  }
})

test('mowing overrides preserve park defaults and the crew rotates between bags',()=>{
  const team=teams.find(t=>t.id==='VA')
  assert.equal(turfCut(team),'Blue Ridge')
  for(const cut of turfCuts)assert.equal(turfCut({...team,turfCut:cut}),cut)
  assert.equal(turfCut({...team,turfCut:'unknown'}),'Blue Ridge')
  for(let base=1;base<=3;base++){
    const g={phase:'change',half:0,inning:base+1,age:0}
    assert.equal(rakePass(g).x,bases[base][0])
    assert.ok(rakePass(g).z<bases[base][1]-3)
    g.age=3.4
    assert.ok(rakePass(g).z>bases[base][1]+3)
    assert.equal(rakePass({...g,rainDelay:true}),null)
  }
})

test('replay board redraws on seek and restores the original lineup map',t=>{
  const original=globalThis.document
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
  const titles=[]
  const context=new Proxy({fillText:label=>titles.push(label)},{get:(obj,key)=>obj[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>context})}
  const originalMap=new T.Texture(),screen=new T.MeshBasicMaterial({map:originalMap})
  const update=boardReplay(screen,teams[1],originalMap)
  const game={replay:true,teams,time:2,inning:1,half:0,ball:[4,8,-32],play:{speed:42}}
  update(game)
  assert.notEqual(screen.map,originalMap)
  assert.ok(titles.includes('REPLAY')&&titles.includes(94))
  const version=screen.map.version
  update(game);assert.equal(screen.map.version,version)
  update({...game,time:.5});assert.ok(screen.map.version>version)
  update(null);assert.equal(screen.map,originalMap)
  screen.dispose();originalMap.dispose()
})
