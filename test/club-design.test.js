import assert from 'node:assert/strict'
import test from 'node:test'
import {cleanDesign,initialDesign,saveDesign,resetDesign} from '../src/club-design.js'
import {teams} from '../src/data/teams.js'
import {kitColors,kitStyles} from '../src/kits.js'
import {appearanceKey,faceKeys} from '../src/appearance.js'
import {validatePlayer} from '../src/rosters.js'
import {prepareImport} from '../src/roster-transfer.js'
import {playedTotals} from '../src/game-history.js'

test('local designs whitelist color values, uniforms and park cuts',()=>{
  const input={primary:'#112233',secondary:'red',turfCut:'Rings',uniforms:{state:{cloth:'#114455',trim:'url(x)'},bonus:{cap:'#224466'}}}
  assert.deepEqual(cleanDesign(input),{primary:'#112233',turfCut:'Rings',uniforms:{state:{cloth:'#114455'}}})
  assert.equal(cleanDesign({turfCut:'misspelled'}).turfCut,'')
  assert.equal(kitStyles.length,6)
  for(const kit of kitStyles){
    const club={...teams[1],kit}
    const result=kitColors({...club,...cleanDesign(input)},false)
    assert.equal(result.cloth,kit==='state'?'#114455':kitColors({...club,primary:'#112233'},false).cloth)
  }
})

test('designs restore on reload, reset to club defaults and roll back on storage failure',t=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const data=new Map()
  const store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store})
  t.after(()=>{if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage})
  const team={id:'AA',primary:'#111111',secondary:'#222222'}
  const updated=initialDesign({...team})
  saveDesign(updated,{primary:'#ff0011',turfCut:'Diamonds'})
  assert.deepEqual(initialDesign({...team}),updated)
  saveDesign(updated,resetDesign(updated))
  assert.equal(updated.primary,team.primary)
  assert.equal(updated.turfCut,'')
  store.setItem=()=>{throw Error('storage full')}
  assert.throws(()=>saveDesign(updated,{primary:'#123123'}))
  assert.equal(updated.primary,team.primary)
})

test('all six face offsets survive roster import and affect the preview cache',()=>{
  const input='firstName,lastName,'+faceKeys.join(',')+'\nAli,Dale,-100,100,10,-12,24,35'
  const {patch}=prepareImport(input,teams[1]).entries[0]
  assert.deepEqual(faceKeys.map(k=>patch[k]),[-100,100,10,-12,24,35])
  for(const k of faceKeys){
    assert.throws(()=>validatePlayer({[k]:101}))
    assert.notEqual(appearanceKey(patch),appearanceKey({...patch,[k]:0}))
  }
  assert.deepEqual(playedTotals(teams[1].roster[0],{getItem:()=>null}),[0,0,0,0])
})
