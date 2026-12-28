import {test} from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {penLayout,laneDepth} from '../src/park-sidelines.js'
import {ribbonFeed} from '../src/stadium-graphics.js'
import {closeThrow} from '../src/broadcast.js'
import {preferences,persist} from '../src/controls.js'

test('broadcast preferences upgrade old saves and persist independently',t=>{
  const saved=globalThis.localStorage
  t.after(()=>{if(saved)globalThis.localStorage=saved;else delete globalThis.localStorage})
  let data='{"hints":true,"autoReplay":true}'
  globalThis.localStorage={getItem:()=>data,setItem:(_,s)=>{data=s}}
  const prefs=preferences()
  assert.equal(prefs.showVelocity,false)
  assert.equal(prefs.pureBroadcast,false)
  persist({...prefs,pureBroadcast:true})
  assert.deepEqual(preferences(),{...prefs,pureBroadcast:true})
  persist({...prefs,showVelocity:true})
  assert.deepEqual(preferences(),{...prefs,showVelocity:true})
})

test('ribbons hold through the meter and release, then resume without jumping',t=>{
  const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})})
  const saved=globalThis.document
  t.after(()=>{if(saved)globalThis.document=saved;else delete globalThis.document})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const {maps,update}=ribbonFeed(teams[0],{show:'League'})
  t.after(()=>maps.forEach(map=>map.dispose()))
  const snapshot=()=>maps.map(m=>[m.offset.x,m.version])
  update(1,{phase:'ready'})
  const before=snapshot()
  update(4,{phase:'meter'})
  update(9,{phase:'delivery',half:1,on:[null,null,{}]})
  assert.deepEqual(snapshot(),before)
  update(9.04,{phase:'live'})
  const diff=maps[0].offset.x-before[0][0]
  assert.ok(diff>0&&diff<.005)
})

test('both bullpen lanes are usable across the different shelter layouts',()=>{
  const layouts=new Set()
  for(const team of teams)for(const side of [0,1]){
    const plan=penLayout(team,side)
    assert.deepEqual(plan.lanes,[laneDepth(0),laneDepth(1)])
    assert.ok(Number.isFinite(plan.lanes[plan.active]))
    for(const bench of [plan.left,plan.right])assert.ok(bench.depth>2.7&&bench.depth<3.6)
    layouts.add(JSON.stringify(plan))
  }
  assert.ok(layouts.size>=4)
})

test('close throws account for travel time at the cutoff and ignore retired runners',()=>{
  const runner={goal:4,pos:3.5,rate:.25}
  const p={throw:{base:4,duration:.86,relayTime:1},runners:[runner]}
  assert.ok(closeThrow(p))
  runner.out=true
  assert.equal(closeThrow(p),false)
  runner.out=false
  p.throw.relayTime=0
  assert.equal(closeThrow(p),false)
  runner.pos=3.79
  assert.ok(closeThrow(p))
  p.throw.carry=true
  assert.equal(closeThrow(p),false)
})
