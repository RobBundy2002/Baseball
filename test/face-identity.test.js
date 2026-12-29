import test from 'node:test'
import assert from 'node:assert/strict'
import {player} from '../src/player.js'
import {teams} from '../src/data/teams.js'
import {appearanceSeed} from '../src/appearance.js'
import {faceIdentity} from '../src/league-uniform.js'
import {portraitRelief} from '../src/athlete-face.js'

test('roster slots have distinct stable face mixes even on the same base mesh',()=>{
  const roster=teams.flatMap(team=>team.roster)
  for(const woman of [true,false]){
    const signatures=new Set()
    for(const {id} of roster){
      const face=faceIdentity(appearanceSeed(id),woman)
      assert.deepEqual(face,faceIdentity(appearanceSeed(id),woman))
      assert.notEqual(face.primary,face.secondary)
      for(const tile of [face.primary,face.secondary,face.lips]){
        assert.ok(Number.isInteger(tile) && (woman?tile>=8 && tile<14:tile>=0 && tile<8))
      }
      for(const key of ['mouth','fullness','arch','tilt','cheek','profile']){
        assert.ok(Math.abs(face[key])<=1)
      }
      signatures.add(JSON.stringify(face))
    }
    assert.equal(signatures.size,roster.length)
  }
})

test('portrait relief removes pigment and keeps the original texture usable offline',()=>{
  assert.equal(portraitRelief(undefined),null)
  const pixels=new Uint8Array(14*240*228*3)
  for(let i=0;i<14;i++)pixels.fill(20+i*16,i*240*228*3,(i+1)*240*228*3)
  const map=portraitRelief(pixels)
  assert.equal(map.image.width,240)
  assert.equal(map.image.height,14*228)
  assert.ok(map.image.data.every(value=>value===128))
  map.dispose()
})

test('the field mesh keeps facial contours across equipment, team and name edits',()=>{
  const [first,second]=teams[0].roster
  function shape(team,person,role){
    const actor=player(team,true,role,person,false)
    const shader={uniforms:{},vertexShader:'',fragmentShader:''}
    actor.root.getObjectByName('League performance mesh').material.onBeforeCompile(shader)
    return ['upperShape','lowerShape','mouthShape','contourShape'].flatMap(key=>shader.uniforms[key].value.toArray())
  }
  const initial=shape(teams[0],first,'bat')
  assert.deepEqual(shape(teams[1],{...first,name:'Changed Name',number:99,eyeWear:'Shades'},'glove'),initial)
  assert.notDeepEqual(shape(teams[0],{...first,id:second.id},'bat'),initial)
})
