import test from 'node:test'
import assert from 'node:assert/strict'
import {batterRoutine} from '../src/player-motion.js'
import {appearanceSeed} from '../src/appearance.js'
import {teams} from '../src/data/teams.js'

test('hitters have distinct arrivals and only tap the plate once',()=>{
  const kinds=new Set()
  for(const team of teams){
    const lineup=new Set()
    for(const hitter of team.roster.slice(0,9)){
      const seed=appearanceSeed(hitter.id)
      const at=t=>batterRoutine(t,1,seed,true)
      const kind=Object.keys(at(2.31)).find(key=>Math.abs(at(2.31)[key])>.01)||'quiet'
      kinds.add(kind);lineup.add(kind)
      for(const t of [0,1.84,2.89,7.11,12.1])assert.ok(Object.values(at(t)).every(x=>x===0))
      for(let seq=0;seq<7;seq++)assert.equal(batterRoutine(.46,seq,seed,false).tap,0)
    }
    assert.ok(lineup.size>=2,team.id)
  }
  assert.equal(kinds.size,7)
})
