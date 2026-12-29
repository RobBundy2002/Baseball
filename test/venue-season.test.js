import {test} from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {deck} from '../src/data/parks.js'
import {rakeCrews} from '../src/park-events.js'
import {attendance} from '../src/crowd.js'
import {advanceDay,createWorld,nextYear,recruit,scout,scoutVisit} from '../src/universe-engine.js'
import {hireManager,staffCard,tradeYears} from '../src/universe-staff.js'
import {civicData} from '../src/universe-city.js'
import {project} from '../src/park-season.js'

test('designer changes selected seating sections without mutating any home venue',()=>{
  for(const team of teams){
    const before=deck(team,0)
    const club={...team,customPark:{items:[{bay:0,type:'lower'},{bay:8,type:'upper'}]}}
    assert.deepEqual(deck(club,0),{upper:false,rows:10})
    assert.ok(deck(club,8).upper)
    assert.deepEqual(deck(club,5),deck(team,5))
    assert.deepEqual(deck(team,0),before)
  }
})

test('two grounds crews work different bases and leave for the tarp',()=>{
  const g={phase:'change',inning:3,age:1,half:0}
  const paths=rakeCrews(g)
  assert.equal(paths.length,2)
  assert.notEqual(paths[0].x,paths[1].x)
  assert.ok(rakeCrews({...g,age:2})[1].z>paths[1].z)
  assert.deepEqual(rakeCrews({...g,rainDelay:true}),[])
  assert.deepEqual(rakeCrews({...g,phase:'pitch'}),[])
})

test('late-season attendance reflects place, visitor strength and the defending title',()=>{
  const records=[{w:28,l:52},{w:40,l:40}],city={place:5,year:2029,champs:[]}
  const g={opts:{home:{universeCity:city},records}}
  const sparse=attendance(g)
  city.place=2
  const race=attendance(g)
  assert.ok(race>sparse)
  records[0]={w:52,l:28}
  const strong=attendance(g)
  assert.ok(strong>race)
  city.champs=[2028]
  assert.ok(attendance(g)>strong)
  assert.equal(attendance({...g,opts:{...g.opts,postseason:true}}),1)
})

test('manager development, scouting and a championship survive a year change',()=>{
  const s=createWorld(431,2027)
  assert.ok(hireManager(s,0,2))
  const manager=staffCard(s,0).name
  while(s.winner===null)assert.ok(advanceDay(s))
  assert.ok(staffCard(s,0).xp>=100)
  const winner=s.winner
  const id=s.draft.find(id=>s.people[id].international)
  const p=s.people[id],before=scout(s,p,0)
  assert.ok(scoutVisit(s,0,id))
  assert.ok(!scoutVisit(s,0,id))
  const after=scout(s,p,0)
  assert.ok(after.focus&&after.high-after.low<=before.high-before.low)
  assert.ok(recruit(s,0,id))
  assert.ok(!s.draft.includes(id))
  assert.ok(nextYear(s))
  assert.equal(staffCard(s,0).name,manager)
  assert.ok(s.clubs[0].flat().includes(id))
  const city=civicData(s,winner)
  assert.deepEqual(city.champs,[2027])
  assert.equal(project(city.seasonNumber),1)
  assert.deepEqual(tradeYears(s,[{years:1,salary:10}],[{years:2,salary:8}]).map(y=>y.delta),[-2,8,0])
})
