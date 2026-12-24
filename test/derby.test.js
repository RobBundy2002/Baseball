import test from 'node:test'
import assert from 'node:assert/strict'
import {drawBracket,finishRound,simulateRound,userPair,leaders,logRounds} from '../src/derby.js'
import {teams} from '../src/data/teams.js'
import {random} from '../src/ground.js'

test('a shuffled eight-club field resolves three rounds and records individual results',t=>{
  const draw=drawBracket({club:2,slot:3},teams[45],random(12))
  assert.equal(new Set(draw.rounds[0].flat().map(e=>e.club)).size,8)
  for(const n of [4,2,1]){
    assert.equal(draw.rounds.at(-1).length,n)
    const rival=userPair(draw).find(e=>!e.user)
    finishRound(draw,{hr:rival.hr,best:rival.best+1})
  }
  assert.equal(draw.results.length,14)
  assert.ok(draw.champion.user)
  const storage=new Map()
  globalThis.localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}
  t.after(()=>delete globalThis.localStorage)
  logRounds(draw.results,draw.champion)
  const champ=leaders().find(e=>e.club===2)
  assert.equal(champ.titles,1)
  assert.equal(champ.rounds,3)
  assert.equal(leaders().length,8)
})
test('elimination simulates the remaining games once and rating affects CPU carry',()=>{
  const draw=drawBracket({club:2,slot:3},teams[45],random(4))
  userPair(draw).find(e=>!e.user).hr=1
  finishRound(draw,{hr:0,best:0})
  assert.ok(!draw.champion.user)
  assert.equal(draw.rounds.length,3)
  finishRound(draw,{hr:9,best:480})
  assert.equal(draw.results.length,14)
  function total(power){
    const rng=random(55)
    return Array.from({length:100},()=>simulateRound({contact:80,power},teams[0],rng).hr).reduce((a,b)=>a+b)
  }
  assert.ok(total(95)>total(70))
})
