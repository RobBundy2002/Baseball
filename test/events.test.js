import {test} from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {beginFantasy,fantasyPick,onClock} from '../src/universe-draft.js'
import {createWorld,advanceDay} from '../src/universe-engine.js'
import {newPath,pathGame,pathLevel,creditPath,competition,draft,simulateEvent,nextFixture,customPark} from '../src/events.js'
import {Game} from '../src/game.js'
import {fence,cap} from '../src/data/parks.js'

test('50-team snake draft resumes at a human pick and assigns every active player once',()=>{
  const s=createWorld(271,2027)
  const before=s.clubs.flatMap(c=>c[0])
  assert.ok(beginFantasy(s,13))
  assert.ok(fantasyPick(s,s.fantasy.groups[9][0]))
  assert.equal(onClock(s.fantasy),13)
  assert.equal(s.fantasy.log.length,99)
  const resumed=structuredClone(s)
  assert.ok(fantasyPick(resumed,null,true))
  assert.equal(resumed.fantasyLog.length,900)
  assert.deepEqual(new Set(resumed.clubs.flatMap(c=>c[0])),new Set(before))
  for(const [club,[ids]] of resumed.clubs.entries())ids.forEach((id,k)=>{
    assert.equal(resumed.people[id].club,club)
    assert.equal(resumed.people[id].slot,k)
  })
  assert.ok(advanceDay(resumed))
})
test('vintage, postseason, draft and single elimination all crown one champion',()=>{
  for(const type of ['heritage','post','cup','draft']){
    const s=competition(type,[1,2,3,4])
    if(type==='draft'){
      for(let k=0;k<10;k++)assert.ok(draft(s,k,teams.find(t=>!s.picks.some(([,i,j])=>i===t.index&&k===j)).index))
      assert.equal(new Set(s.picks.map(([,i,k])=>i+'-'+k)).size,40)
    }
    while(nextFixture(s)){assert.ok(simulateEvent(s));assert.ok(s.log.length<80)}
    assert.ok(s.ids.includes(s.champion))
    if(type==='heritage')assert.ok(s.table.every(t=>t.w+t.l===10))
  }
})
test('career position, pitching and two-way assignments and promotions',()=>{
  for(const role of ['field','pitch','both']){
    const c=newPath(1,role,role==='field'?4:9)
    const g=new Game({...pathGame(c),time:0,level:0},()=>{})
    assert.equal(g.autoPitch,role==='field')
    assert.equal(g.defender(g.path.lock).id,g.path.star)
    g.half=1
    assert.equal(g.autoBat,role!=='both')
    g.stat(g.teams[1].roster[9]).so=19
    if(role==='field')g.stat(g.teams[1].roster[4]).po=18
    assert.ok(creditPath(c,g))
    assert.equal(pathLevel(c),1)
    assert.equal(creditPath(c,g),'')
  }
})
test('designer fence dimensions drive the actual ballpark',()=>{
  const team=customPark(teams[0],{distances:[315,355,422,384,342],height:16,seats:'#333333',name:'Park'})
  assert.ok(Math.abs(fence(team,0)/.3048-422)<.01)
  assert.ok(Math.abs(cap(team,12)/.3048-16)<.01)
})
test('manager chooses a pitch and CPU controls both sides through a full inning',()=>{
  const g=new Game({away:teams[0],home:teams[1],user:1,mode:{kind:'manager'},innings:1,time:0,level:0},()=>{})
  g.input('3');g.input(' ')
  assert.equal(g.pitch.name,g.arsenal[2].name)
  const held=new Set()
  for(let i=0;i<200000&&g.phase!=='final';i++){
    if(g.phase==='result')g.advance()
    else g.tick(1/120,held)
  }
  assert.equal(g.phase,'final')
})
