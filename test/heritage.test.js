import test from 'node:test'
import assert from 'node:assert/strict'
import {teams,clubRoster} from '../src/data/teams.js'
import {heritage,rival,rivalry,rivalries,region,divisions} from '../src/data/heritage.js'
import {kitColors,kitStyle,kitStyles} from '../src/kits.js'
import {flagPatch,capMark,stateMark} from '../src/club-type.js'
import {newSeason,teamFor} from '../src/franchise-engine.js'

test('club founding years follow statehood, including shared admission years',()=>{
  assert.deepEqual(Object.fromEntries(Object.entries(heritage).filter(([id])=>
    ['DE','VA','RI','WV','AK','HI'].includes(id)).map(([id,h])=>[id,h.year])),
    {DE:1787,VA:1788,RI:1790,WV:1863,AK:1959,HI:1959})
})

test('every state has a club archive, a reciprocal trophy and a single division',()=>{
  const ids=teams.map(t=>t.id).sort()
  assert.deepEqual(Object.keys(heritage).sort(),ids)
  for(const group of [divisions,rivalries])assert.deepEqual(group.flatMap(g=>g.clubs).sort(),ids)
  for(const field of ['slogan','tradition','story','owner','song','legend'])
    assert.equal(new Set(Object.values(heritage).map(h=>h[field])).size,50,field)
  assert.equal(new Set(rivalries.map(r=>r.trophy)).size,25)
  for(const t of teams){
    assert.equal(rival(rival(t.id)),t.id)
    assert.equal(rivalry(t.id),rivalry(rival(t.id)))
    assert.equal(region(t.id).clubs.length,5)
    assert.ok(!clubRoster(t,16).some(p=>p.number===heritage[t.id].number),t.id)
  }
})

test('all nine uniforms travel to either dugout, with texture-safe SVG patches',()=>{
  assert.equal(kitStyle('standard',true),'home')
  assert.equal(kitStyle('standard',false),'away')
  assert.equal(kitStyles.length,9)
  for(const era of ['wool','pullover','roadBlue'])assert.ok(kitStyles.includes(era))
  for(const t of teams){
    const palettes=kitStyles.map(kit=>{
      const team={...t,kit}
      const result=kitColors(team,false)
      assert.deepEqual(kitColors(team,true),result)
      for(const c of Object.values(result))assert.match(c,/^#[a-f0-9]{6}$/i)
      return result.cloth
    })
    assert.equal(new Set(palettes).size,9,t.id)
  }
  for(const mark of [flagPatch,capMark,stateMark]){
    const seen=new Set()
    for(const t of teams){
      const svg=mark(t)
      assert.match(svg,/viewBox="0 0 200 200"/)
      assert.doesNotMatch(svg,/undefined|NaN|<image|<text|href=|url\(/)
      assert.ok(!seen.has(svg),t.id)
      seen.add(svg)
    }
  }
})

test('the reigning champion wears a crown only in the following season',()=>{
  const s=newSeason(3)
  assert.equal(teamFor(s,3).defendingChampion,false)
  s.history.push([1,3,38,11])
  s.year=2
  assert.equal(teamFor(s,3).defendingChampion,true)
  assert.equal(teamFor(s,0).defendingChampion,false)
  s.year=3
  assert.equal(teamFor(s,3).defendingChampion,false)
})
