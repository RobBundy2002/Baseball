import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {teams,fence} from '../src/data/teams.js'
import {backstopRadius} from '../src/ground.js'
import {sidelines,benchSpot,laneDepth,moundHeight} from '../src/park-sidelines.js'

test('both baseline walkouts stay clear and each pen has two raised rubbers in all parks',t=>{
  const ctx=new Proxy({},{get:(obj,prop)=>obj[prop]??(()=>{})})
  const saved=globalThis.document
  t.after(()=>{if(saved)globalThis.document=saved;else delete globalThis.document})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  for(const team of teams){
    const root=new T.Group(),dugouts=[],pens=[],solids=[]
    for(const side of [0,1]){
      const dir=side?1:-1
      const len=(fence(team,dir*Math.PI/4)-backstopRadius)/8
      const section={side,len,rot:0}
      for(let i=-1;i<=1;i++){
        const panel=(side?5:2)+i
        const d={...section,panel,P:(x,y,z)=>[side*100+i*len+x,y,z]}
        dugouts.push(d)
        for(let j=0;j<5;j++)for(const stand of [true,false]){
          const [x,,z]=benchSpot(d,j,stand)
          assert.ok(Math.abs(x+i*len-dir*len)>1.83,team.id+' batter path')
          assert.ok(z>.88&&z<2.25,team.id+' padded rail')
        }
      }
      pens.push({...section,P:(x,y,z)=>[side*100+50+x,y,z]})
    }
    const check=(...args)=>assert.ok(args.every(Number.isFinite),team.id)
    sidelines({team,root,dugouts,pens,
      beam:(_,a,b,w)=>check(...a,...b,w),
      cylinder:(_,...params)=>check(...params),
      box:(_,...params)=>{check(...params);solids.push(params)}})
    assert.equal(root.children.length,3,'one draw each for all crests, screens and mound slopes')
    for(const mesh of root.children){
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
      mesh.material.map?.dispose()
      mesh.material.dispose()
      mesh.geometry.dispose()
    }
    for(const {side,len} of pens){
      const entry=side*100+(side?1:-1)*len
      assert.ok(!solids.some(([x,y,z,w,h,d])=>Math.abs(x-entry)<1+w/2&&
        y-h/2<2.09&&y+h/2>.08&&z-d/2<2.4),team.id+' blocked entrance')
      for(const lane of [0,1]){
        const rubber=solids.find(([x,,z,w])=>w===.15&&Math.abs(x-(side*100+50-9.15))<.001&&z===laneDepth(lane))
        assert.ok(rubber&&rubber[1]>moundHeight,team.id+' missing pitching rubber')
      }
    }
  }
})
