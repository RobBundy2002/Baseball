import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {conditions,battedBall,trajectory} from '../src/flight.js'
import {wallPanel,fence} from '../src/data/parks.js'
import {random} from '../src/ground.js'

test('squared contact can clear real fences while mistimed swings stay much less dangerous',()=>{
  const rng=random(495)
  function rate(power,wide){
    let cleared=0,contacts=0
    for(const park of teams)for(let j=0;j<100;j++){
      const timing=(rng()-.5)*(wide?.18:.055),under=(rng()-.5)*(wide?1.8:.18)
      const error=Math.hypot(under,(rng()-.5)*(wide?1.3:.28))
      const q=1.036-Math.abs(timing)*.64/(power?.145:.17)-error*(power?.34:.25)
      const a=timing*5.15+(rng()-.5)*.92
      if(Math.abs(a)>Math.PI/4)continue
      const wall=fence(park,a),{speed,elevation}=battedBall(q,power,80,under,false,rng)
      const f=trajectory(speed,elevation,1.03,wall,conditions(park,a,j))
      contacts++
      if(f.distance<=wall)continue
      let lo=0,hi=f.air
      for(let k=0;k<16;k++){
        const mid=(lo+hi)/2
        if(f.flight(mid)<wall)lo=mid
        else hi=mid
      }
      if(f.elev(hi)>wallPanel(park,a).height)cleared++
    }
    return cleared/contacts
  }
  const standard=rate(false,false),power=rate(true,false)
  assert.ok(standard>.015&&standard<.09)
  assert.ok(power>.11&&power<.27)
  assert.ok(rate(true,true)<.05)
})
