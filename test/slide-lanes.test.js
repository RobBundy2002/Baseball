import test from 'node:test'
import assert from 'node:assert/strict'
import {bases} from '../src/ground.js'
import {slideLane,clearSlide,slideTiming} from '../src/basepaths.js'
import {readiness} from '../src/universe-engine.js'
import {pitchPlan,pitches} from '../src/strategy.js'
import {battedBall} from '../src/flight.js'
import {liveCall} from '../src/broadcast.js'

test('receiver leaves the slide lane clear through contact, rise and standing on the bag',()=>{
  for(const style of ['head','feet','hook'])for(const base of [1,2,3,4]){
    for(const scale of [1,1.4])for(const force of [true,false]){
      const slide={base,start:1,duration:.43,contact:1.43,style,force}
      const r={slide,pos:base,goal:base,forced:false}
      const bag=bases[base],copy=[...bag]
      const ready=slideTiming(slide,2).ready
      for(const t of [1.38,1.43,1.67,ready,ready+.3]){
        if(t>ready)r.slide=null
        const lane=slideLane(r,t)
        const move=clearSlide([lane],bag,scale,true)
        assert.ok((move.x*lane.nx+move.z*lane.nz)/scale>=.48)
        if(t===1.43)assert.equal(move.plant,force?1:0)
        if(t>=ready)assert.ok(Math.hypot(move.x,move.z)>.7*scale)
        const backup=clearSlide([lane],bag,scale,false)
        assert.ok(Math.hypot(backup.x,backup.z)>scale)
        assert.equal(clearSlide([lane],[bag[0]+3,bag[1]],scale,true),undefined)
      }
      assert.deepEqual(bag,copy)
    }
  }
})

test('a late force call keeps the receiver clear on the first frame of an out slide',()=>{
  const r={start:1,goal:2,pos:1.98,forced:true}
  const before=slideLane(r,1)
  r.out=true
  r.slide={start:1,duration:.12,base:2,force:true,style:'feet'}
  assert.equal(slideLane(r,1).weight,before.weight)
})

test('a race through first keeps the normal stretch while a double keeps second clear',()=>{
  assert.equal(slideLane({pos:.99,goal:1,start:0,forced:true},1),undefined)
  assert.equal(slideLane({pos:2,goal:2,start:0,bend:1,velocity:0},8).base,2)
})

test('pickoff dives clear the bag being returned to, and a retired runner releases the lane',()=>{
  for(let i=1;i<=3;i++){
    const r={slide:{base:i+1,start:0,duration:.25,style:'head'},pos:i+.01,out:true}
    const lane=slideLane(r,.25,true)
    assert.equal(lane.bag,bases[i])
    const move=clearSlide([lane],bases[i],1,true)
    const [x,z]=bases[i+1]
    assert.ok(Math.abs(move.x*(x-bases[i][0])+move.z*(z-bases[i][1]))<.001)
    assert.equal(slideLane(r,2,true),undefined)
  }
})

test('return from injury and heavy pitching load ease away independently',()=>{
  const s={day:13,workload:{9:{day:12,load:98}}}
  const p={uid:9,pos:9,recovered:12}
  assert.deepEqual(readiness(s,p),{load:98,easing:3,penalty:5})
  s.day=15
  assert.deepEqual(readiness(s,p),{load:52,easing:1,penalty:1})
  s.day=18
  assert.equal(readiness(s,p).penalty,0)
})

test('pitchers can change eye levels with two strikes and glancing contact loses speed',()=>{
  const g={arsenal:pitches.slice(0,4),heat:[{id:1,pitcherId:2,type:'Changeup',y:-.9,mph:82}],
    hitter:{id:1,bats:'R'},pitcher:{id:2,throws:'L'},balls:1,strikes:2,on:[],outs:0}
  assert.equal(pitchPlan(g,()=>0).elevate,true)
  g.balls=3
  assert.equal(pitchPlan(g,()=>0).elevate,false)
  const contact=(edge,under,derby=false)=>battedBall(.45,false,70,under,derby,()=>.5,90,edge)
  assert.ok(contact(1,.4).speed<contact(0,.4).speed)
  assert.ok(contact(1,.4).elevation>contact(0,.4).elevation)
  assert.ok(contact(1,-.32).elevation<contact(0,-.32).elevation)
  assert.deepEqual(contact(1,.2,true),contact(0,.2,true))
})

test('a repeated deep fly call falls back to a directional call and expires at the catch',()=>{
  const g={active:true,age:.1,play:{angle:.53,holder:-1,air:4,launch:30,rangeFeet:377}}
  assert.equal(liveCall(g),'calls-13')
  assert.equal(liveCall(g,['calls-13']),'calls-12')
  g.age=.5
  assert.equal(liveCall(g),undefined)
})
