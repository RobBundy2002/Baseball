import test from 'node:test'
import assert from 'node:assert/strict'
import {createWorld,broadcastLineup,leagueBaseline} from '../src/universe-engine.js'
import {socketBlend} from '../src/fielding.js'

test('a champion on the road still has its home ceremony to come',()=>{
  const s=createWorld(431,2032)
  s.history.push({year:2029,winner:0},{year:2031,winner:0})
  s.boxes.push([{a:0,b:1}])
  const club=broadcastLineup(s,0,1)
  assert.equal(club.titleSeason,2031)
  assert.equal(club.titleCount,2)
  assert.equal(club.titleOpener,true)
  s.boxes.push([{a:1,b:0}])
  assert.equal(broadcastLineup(s,0,1).titleOpener,false)
  assert.equal(broadcastLineup(s,1,0).titleOpener,false)
})

test('league-wide skill gains move the reference once per day',()=>{
  const s=createWorld(37)
  const before=leagueBaseline(s)
  for(const [major] of s.clubs)for(const id of major){
    for(const stat of ['contact','power','arm'])s.people[id][stat]+=2
  }
  assert.equal(leagueBaseline(s),before)
  s.day++
  const after=leagueBaseline(s)
  for(const key of Object.keys(before))assert.ok(Math.abs(after[key]-before[key]-2)<1e-8)
  s.lines={}
  assert.notEqual(leagueBaseline(s),after)
})

test('short feeds and long throws both leave the hand and reach the glove',()=>{
  for(const duration of [.19,.37,1.5]){
    const at=elapsed=>socketBlend({duration,elapsed,setup:.15})
    assert.deepEqual(at(.15),[1,0])
    assert.deepEqual(at((duration+.15)/2),[0,0])
    assert.deepEqual(at(duration),[0,1])
  }
})
