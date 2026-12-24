import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {classic,harbor,design,fence,wallPanel} from '../src/data/parks.js'
import {landing,homerPosition} from '../src/flight.js'

test('period parks have their own playable dimensions without changing the club',()=>{
  const parks=teams.map(classic).filter(Boolean)
  assert.equal(parks.length,6)
  for(const team of parks){
    assert.notDeepEqual(team.dims,teams[team.index].dims)
    assert.equal(teams[team.index].historic,undefined)
    for(const [i,d] of design(team.id,true).stakes.entries()){
      const a=(i-4)*Math.PI/16
      assert.ok(Math.abs(fence(team,a)-.3048*d)<.0001)
      assert.ok(wallPanel(team,a).height>1)
    }
  }
})
test('only home runs that clear the seats and reach the water splash down',()=>{
  assert.equal(teams.filter(harbor).length,8)
  for(const team of teams.filter(harbor)){
    const angle=.64*harbor(team),wall=fence(team,angle)
    const p={angle,wall,air:2,elapsed:0,flight:t=>wall+16*t,elev:t=>22*(2-t)}
    p.landing=landing(p,team)
    assert.equal(p.landing.kind,'water')
    assert.ok(homerPosition(p,3)[1]<.15)
    assert.equal(landing({...p,air:.6,elev:t=>12*(.6-t)},team).kind,'stands')
  }
})
