import test from 'node:test'
import assert from 'node:assert/strict'
import {district} from '../src/data/districts.js'
import {teams} from '../src/data/teams.js'
import {skyLetters} from '../src/park-venue.js'
import {boardSponsor} from '../src/stadium-graphics.js'
import {selectHighlights} from '../src/replay.js'

test('the fifty host cities have local districts and unique sky lettering',()=>{
  assert.equal(teams.length,50)
  for(const t of teams){
    const {name,feature,sign,palette,height}=district(t)
    assert.ok(name&&feature&&sign&&palette&&height>0)
    assert.ok(skyLetters(t.id).length>10)
  }
  assert.equal(new Set(teams.map(t=>JSON.stringify(skyLetters(t.id)))).size,50)
  assert.equal(district(teams.find(t=>t.id==='VA')).name,'Downtown Mall')
})

test('scoreboard sponsors rotate briefly between batters and clear for the pitch',()=>{
  for(const t of teams){
    const g={half:0,phase:'ready',age:0,score:[{order:0}]}
    assert.equal(boardSponsor(t,g),'')
    const set=new Set()
    for(let i=1;i<=4;i++){
      g.score[0].order=i
      set.add(boardSponsor(t,g))
    }
    assert.ok(set.size>=3)
    for(const state of [{age:2},{balls:1},{strikes:1},{phase:'delivery'},{cage:true}]){
      assert.equal(boardSponsor(t,{...g,...state}),'')
    }
  }
})

test('a routine last out stays in the reel with both clubs in chronological order',()=>{
  const list=Array.from({length:5},(_,i)=>({inning:i+1,half:i?1:0,rank:i?12:4}))
  const last={inning:9,half:1,rank:1,deciding:true}
  const reel=selectHighlights(list,last)
  assert.equal(reel.length,5)
  assert.equal(reel[0],list[0])
  assert.equal(reel.at(-1),last)
  assert.deepEqual(reel.map(c=>c.inning),[1,3,4,5,9])
})
