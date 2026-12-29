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
