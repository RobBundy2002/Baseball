import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {telecast,weeklyMatch,replayHeader} from '../src/network.js'
import {rival} from '../src/showcase.js'

test('the weekly game changes on Monday UTC and rotates through all 50 parks',()=>{
  const monday=Date.UTC(2026,11,21),week=604800000
  const venues=new Set()
  for(let i=0;i<teams.length;i++){
    const t=monday+week*i
    const [away,home]=weeklyMatch(t)
    venues.add(home.id)
    assert.notEqual(away.id,home.id)
    assert.deepEqual(weeklyMatch(t+week-1),[away,home])
    assert.equal(telecast({away,home},t),'Game of the Week')
    assert.equal(telecast({away,home,franchise:true},t),'State League Baseball')
    assert.equal(telecast({away,home},t+week),'State League Baseball')
  }
  assert.equal(venues.size,50)
})
test('championship coverage takes precedence over rivalries and practice skips the telecast',()=>{
  const away=teams[0],home=teams.find(t=>t.id===rival(away.id))
  assert.equal(telecast({away,home}),'Rivalry Series')
  assert.equal(telecast({away,home,championship:true}),'State League Championship')
  assert.equal(telecast({away,home,practice:'pitch'}),'')
})
test('only the postgame reel uses SLB Tonight and shows a highlight index',()=>{
  const clip={label:'Top 1'}
  assert.match(replayHeader(clip,2,4),/Tonight.*\n.*Highlight 2 \/ 4/)
  assert.doesNotMatch(replayHeader(clip,0,0),/Tonight|Highlight/)
})
