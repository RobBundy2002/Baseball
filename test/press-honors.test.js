import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {heritage} from '../src/data/heritage.js'
import {honorPages,pressHonors} from '../src/press-honors.js'

test('the press roof keeps founders separate from the selected league and pages every honoree',()=>{
  const club=teams[0],captain=heritage[club.id]
  const founders=[{name:'Founder',num:8}]
  assert.deepEqual(honorPages(club,founders),[founders])
  for(const n of [0,1,5,6,13,67]){
    const retired=Array.from({length:n},(_,i)=>({name:'Alumnus '+i,number:i%50}))
    const pages=honorPages({...club,universeCity:{retired}},founders)
    assert.ok(pages.every(page=>page.length>0&&page.length<=6))
    const [first,...others]=pages.flat()
    assert.deepEqual(first,{name:captain.legend,num:captain.number})
    assert.deepEqual(others,retired.map(p=>({name:p.name,num:p.number})).reverse())
  }
})

test('all team displays sit on the press roof and stay clear of the outfield',t=>{
  const original=globalThis.document
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  for(const club of teams){
    const motion=[]
    const team={...club,universeCity:{retired:club.roster.slice(0,9)}}
    let map
    const box=(_,x,y,z,w,h,d)=>{
      assert.ok(Math.abs(x)+w/2<=8.2&&y-h/2>=32.49&&z-d/2>=31,team.id)
    }
    pressHonors(team,[],{motion,box,put:(_, ...args)=>box(...args),beam(){},sign(x,y,z,w,h,angle,texture){
      box('',x,y,z,w,h,0)
      assert.equal(angle,Math.PI)
      map=texture
      return {}
    }})
    const version=map.version
    for(const update of motion){update(1);update(5)}
    assert.equal(map.version,version)
    for(const update of motion)update(6.1)
    assert.equal(map.version,version+1)
    map.dispose()
  }
})
