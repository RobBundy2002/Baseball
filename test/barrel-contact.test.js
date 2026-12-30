import {test} from 'node:test'
import assert from 'node:assert/strict'
import {barrelContact} from '../src/batting.js'

test('contact geometry rewards meeting an inside pitch in front and letting an outside pitch travel',()=>{
  for(const bats of ['R','L']){
    const inside=bats==='R'?-1:1
    const sample=(x,time,aim=x)=>barrelContact({bats},x,aim,time)
    assert.equal(sample(inside,.022).loss,0)
    assert.ok(sample(inside,-.088).loss>0)
    assert.ok(sample(-inside,-.022).spray*inside<0)
    assert.ok(sample(inside,.022).spray*inside>0)
    assert.ok(sample(inside,0,0).miss<0)
    assert.ok(sample(-inside,0,0).miss>0)
  }
})
test('the swing profile affects lift without changing contact at the sweet spot',()=>{
  const hit=battingStyle=>barrelContact({bats:'L',battingStyle},0,0,0)
  assert.ok(hit('Upright lift').loft>hit('Level stroke').loft)
  assert.equal(hit('Upright lift').loss,0)
})
import {barrelStrike,pitchArc} from '../src/batting.js'
import {tunnelDeception,pitches,battingPlan} from '../src/strategy.js'
import {pitchBreak} from '../src/batting.js'

test('sweepers finish glove side, screwballs arm side, and handedness reverses both',()=>{
  for(const [name,sign] of [['Sweeper',1],['Screwball',-1]]){
    const pitch=pitches.find(p=>p.name===name)
    for(const side of [-1,1]){
      const p={...pitch,dx:pitch.dx*side}
      const delta=pitchBreak(p,1)[0]-pitchBreak(p,.8)[0]
      assert.equal(Math.sign(delta),side*sign)
    }
  }
})
test('chase rate drops at higher difficulty without affecting strikes',()=>{
  const g={inning:1,hitter:{contact:70,power:75},balls:0,strikes:0,on:[],half:0,score:[{runs:0},{runs:0}]}
  for(const edge of [.8,1.1,1.6]){
    const [a,b,c]=[0,1,2].map(level=>battingPlan({...g,opts:{level,innings:9}},edge,0).chance)
    assert.ok(edge>1?a>b&&b>c:a===b&&b===c)
  }
})

test('barrel reach is symmetric, tapers toward the handle and misses above the zone',()=>{
  for(const bats of ['R','L']){
    const hitter={bats,contact:70}
    const pitch={mph:92,x:0,y:0,dy:.11}
    const middle=barrelStrike(hitter,pitch,[0,0],0)
    assert.ok(middle.contact&&middle.distance<.001)
    const jam=barrelStrike(hitter,{...pitch,x:bats==='R'?-.95:.95},[0,0],0)
    assert.ok(jam.radius<middle.radius&&jam.loss>middle.loss)
    assert.equal(barrelStrike(hitter,pitch,[0,1.37],0).contact,false)
    assert.equal(barrelStrike(hitter,pitch,[0,-1.37],0).contact,false)
  }
})
test('tunneling rewards matching the early path and separating at the plate',()=>{
  const a={name:'Fastball',x:0,y:0,dx:0,dy:.04}
  const b={...a,name:'Slider',x:1,dx:.18,lateBreak:.04}
  assert.ok(tunnelDeception(a,b)>.6)
  assert.ok(tunnelDeception(a,{...b,x:-1,dx:-b.dx})>.6)
  assert.equal(tunnelDeception(a,{...b,x:-1}),0)
  assert.equal(tunnelDeception(a,a),0)
  for(const f of [0,1])assert.equal(pitchArc(b,f),0)
})
