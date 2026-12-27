import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {filterClubs,readLibrary,searchClubs,matchupCard,rememberClubs} from '../src/menu-library.js'
import {boxRows} from '../src/score-desk.js'

test('club shortcuts prioritize exact IDs, favorites and recent games',()=>{
  const lib={favorites:['CA','AK'],recent:['OH']}
  assert.equal(searchClubs('VA',lib)[0].id,'VA')
  assert.equal(searchClubs('Charlottesville',lib)[0].id,'VA')
  assert.equal(searchClubs('',lib)[0].id,'CA')
  assert.deepEqual(filterClubs(teams,'favorites',lib).map(t=>t.id),lib.favorites)
  assert.deepEqual(filterClubs(teams,'favorites',lib,true).map(t=>t.id),['AK','CA'])
})
test('saved matchups exclude player data and reject invalid selections',()=>{
  const prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let raw=''
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw,setItem:(_,v)=>{raw=v}}})
  try{
    const opts={home:teams[1],away:teams[2],level:2,user:1,time:1,innings:9}
    const card=matchupCard(opts)
    assert.deepEqual(card,{home:'AK',away:'AZ',level:2,user:1,time:1,innings:9,historic:false})
    raw=JSON.stringify({favorites:['AK','AK','ZZ'],presets:[card,null,{...card,time:5},{...card,away:'AK'}]})
    rememberClubs(opts)
    assert.deepEqual(readLibrary(),{favorites:['AK'],recent:['AK','AZ'],presets:[card]})
    raw='{'
    assert.deepEqual(readLibrary().presets,[])
  }finally{
    if(prev)Object.defineProperty(globalThis,'localStorage',prev)
    else delete globalThis.localStorage
  }
})
test('box score sorts baseball innings and leaves the player order intact',()=>{
  const players=[{name:'A',outs:2},{name:'B',outs:31},{name:'C',outs:6}]
  const g={players:[players],stat:p=>p}
  assert.deepEqual(boxRows(g,0,1,0).map(r=>r.values[0]),['10.1','2.0','0.2'])
  assert.deepEqual(boxRows(g,0,1).map(r=>r.name),['A','B','C'])
})
