import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createWorld,ballot,hallPoints} from '../src/universe-engine.js'

test('Hall of Fame pitcher points reward run prevention and require a stronger career',()=>{
  const pitcher={pos:9}
  const line=(era,outs=3000,w=120,so=1200)=>({outs,er:era*outs/27,w,so,sv:0})
  assert.ok(hallPoints(pitcher,line(3.2))>hallPoints(pitcher,line(4.2)))
  assert.ok(hallPoints(pitcher,line(3.2))-hallPoints(pitcher,line(4.2))>180)

  const s=createWorld(431,2030)
  const arm=s.people.find(p=>p.pos===9)
  arm.retired=2029
  s.career[arm.uid]=line(4.2)
  assert.ok(!ballot(s).some(entry=>entry.p.uid===arm.uid))
  s.career[arm.uid]=line(3.2)
  assert.ok(ballot(s).some(entry=>entry.p.uid===arm.uid))
})

test('Hall of Fame hitter points count AVG and OPS so weak rates cannot ride counting stats',()=>{
  const hitter={pos:4}
  const strong={ab:6341,h:1790,hr:267,bb:626,doubles:320,triples:24,rbi:935,r:971,sb:47}
  const weak={ab:6341,h:1500,hr:130,bb:300,doubles:240,triples:15,rbi:700,r:650,sb:25}
  assert.ok(hallPoints(hitter,strong)>=600)
  assert.ok(hallPoints(hitter,strong)>hallPoints(hitter,weak)+300)
  const s=createWorld(912,2030),player=s.people.find(p=>p.pos!==9)
  player.retired=2029
  s.career[player.uid]=weak
  assert.ok(!ballot(s).some(entry=>entry.p.uid===player.uid))
  s.career[player.uid]=strong
  assert.ok(ballot(s).some(entry=>entry.p.uid===player.uid))
})
