import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {teams} from '../src/data/teams.js'
import {originalRoster,validatePlayer} from '../src/rosters.js'
import {rosterCsv,prepareImport} from '../src/roster-transfer.js'
import {athleteChoices,athleteFields,appearanceKey} from '../src/appearance.js'
import {player} from '../src/player.js'
import {impactPhase,contactGrip} from '../src/batting.js'
import {release} from '../src/pitching.js'

const team=teams[1],base=originalRoster(team)[0]
const make=(role,attrs={})=>player(team,true,role,{...base,...attrs},false)

test('athlete profiles validate, affect the appearance cache and round-trip in CSV',()=>{
  for(const key of Object.keys(athleteChoices)){
    for(const v of athleteChoices[key]){
      const result=validatePlayer({[key]:v})
      assert.equal(result[key],v)
      if(v!==base[key])assert.notEqual(appearanceKey({...base,...result}),appearanceKey(base))
    }
    assert.throws(()=>validatePlayer({[key]:'invalid'}))
  }
  for(const change of [{height:59},{weight:301},{height:73.5},{weight:'100'}])
    assert.throws(()=>validatePlayer(change))
  const rows=prepareImport(rosterCsv(team),team).entries
  originalRoster(team).forEach((person,i)=>{
    for(const key of athleteFields)assert.equal(rows[i].patch[key],person[key])
  })
})

test('builds and delivery styles launch the ball from the simulated throwing hand',()=>{
  for(const style of athleteChoices.pitchingStyle)for(const hand of ['L','R']){
    const actor=make('pitch',{pitchingStyle:style,throws:hand,height:hand==='L'?60:82})
    for(const stretch of [false,true]){
      actor.pose(1,{wind:1,stretch})
      const ball=actor.root.children.find(m=>m.geometry?.type==='SphereGeometry')
      const expected=new T.Vector3(...release)
      if(hand==='L')expected.x*=-1
      assert.ok(ball.position.distanceTo(expected)<1e-7)
    }
  }
  const catcher=make('catch',{throws:'R'})
  catcher.pose(0,{returnThrow:.55})
  assert.ok(catcher.ballPosition().distanceTo(new T.Vector3(-.3,1.47,.52))<1e-7)
})

test('all swing styles share the contact plane at every corner of the strike zone',()=>{
  for(const style of athleteChoices.battingStyle)for(const weight of [105,300]){
    const actor=make('bat',{weight,battingStyle:style})
    for(const x of [-1,1])for(const y of [-1,1])for(const bunt of [false,true]){
      actor.pose(0,{swing:impactPhase,load:1,bunt,aim:[x,y]})
      const grip=contactGrip(x,y,bunt)
      const dir=new T.Vector3(0,1,0).applyQuaternion(actor.batFrame().quaternion)
      assert.ok(actor.batFrame().position.distanceTo(new T.Vector3(grip.x,grip.y,grip.z))<1e-7)
      assert.ok(Math.abs(dir.y-Math.sin(grip.angle))<1e-7)
    }
  }
})

test('dirt carries between roles, resets with a new game and does not leak to another player',()=>{
  const person={...base}
  const runner=player(team,true,'run',person,false)
  const fielder=player(team,true,'glove',person,false)
  const colors=a=>{
    const shader={uniforms:{},vertexShader:'',fragmentShader:''}
    a.root.getObjectByName('League performance mesh').material.onBeforeCompile(shader)
    return shader.uniforms.wearMarks.value.toArray()
  }
  const clean=colors(fielder)
  runner.pose(1,{slide:.86})
  fielder.pose(2)
  const dirty=colors(fielder)
  assert.notDeepEqual(dirty,clean)
  fielder.pose(3,{dive:.91})
  assert.notDeepEqual(colors(fielder),dirty)
  assert.deepEqual(colors(player(team,true,'glove',{...person},false)),clean)
  fielder.clean()
  assert.deepEqual(colors(fielder),clean)
})
