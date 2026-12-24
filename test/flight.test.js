import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {battedBall,trajectory,homerPosition,landing} from '../src/flight.js'
import {Game} from '../src/game.js'
import {restore,snapshot} from '../src/checkpoint.js'
import {cutAt} from '../src/finish.js'

test('above-center contact stays low and only elite, barreled power can reach 500 feet',()=>{
  for(const derby of [false,true]){
    for(const power of [false,true]){
      const top=battedBall(1.08,power,99,-.35,derby,()=>1)
      assert.ok(top.elevation<0)
      const regular=battedBall(1.08,power,89,.12,derby,()=>1)
      assert.ok(trajectory(regular.speed,36,1.72,100).distance<499*.3048)
    }
  }
  const rolls=[.5,1,.01],rare=battedBall(1.07,true,99,.23,false,()=>rolls.shift())
  assert.ok(trajectory(rare.speed,rare.elevation,1.2,100).distance>500*.3048)
})
test('a drive clears the seats and continues on the same trajectory beyond the fence',()=>{
  const g=new Game({home:teams[1],away:teams[4],user:0,innings:3,level:1},()=>{})
  g.ball=[0,1,0];g.startPlay(.31,55,35,1)
  while(g.active)g.tick(1/120,new Set())
  const p=g.play
  assert.equal(p.landing.kind,'ground')
  assert.ok(p.landing.time>p.elapsed+1)
  assert.ok(cutAt(g)>p.landing.time-p.elapsed)
  const restored=restore(snapshot(g),()=>{})
  for(let i=0;i<90;i++){
    g.tick(1/120,new Set());restored.tick(1/120,new Set())
    assert.deepEqual(g.ball,restored.ball)
    assert.ok(Math.abs(g.ball[1]-p.elev(p.elapsed+g.age))<1e-5)
  }
  assert.deepEqual(g.runs,[1,0])
  const short={...trajectory(48,30,1,110),angle:.2,wall:110,elapsed:3}
  const hit=landing(short,teams[1])
  assert.equal(hit.kind,'stands')
  assert.ok(Math.abs(homerPosition({...short,landing:hit},hit.time-short.elapsed)[1]-hit.point[1])<.001)
})
