import test from 'node:test'
import assert from 'node:assert/strict'
import {kitColors,gearColors,savedKits} from '../src/kits.js'
import {gearFields,appearanceKey} from '../src/appearance.js'
import {teams} from '../src/data/teams.js'
import {rosterCsv,prepareImport} from '../src/roster-transfer.js'
import {hasEdits,savePlayer,rosterFor,validatePlayer} from '../src/rosters.js'
import {outOfTown,newSeason,nextMatch,schedule,advance} from '../src/franchise-engine.js'

const team={primary:'#ec4280'}
const mockStorage=t=>{
  const values=new Map()
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)
  }})
  t.after(()=>{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else delete globalThis.localStorage
  })
}

test('classic uniform colors stay intact and each club gets alternate and vintage sets',t=>{
  mockStorage(t)
  assert.deepEqual(kitColors(team,true),{cloth:'#f8f6ef',pants:'#f2f0e8',cap:'#0c192c',trim:team.primary})
  assert.deepEqual(kitColors(team,false),{cloth:'#192e49',pants:'#b9c2ce',cap:team.primary,trim:team.primary})
  for(const club of teams)for(const home of [true,false]){
    const options=['standard','alternate','throwback'].map(kit=>kitColors({...club,kit},home))
    assert.equal(new Set(options.map(c=>c.cloth)).size,3)
    for(const colors of options)for(const color of Object.values(colors))assert.match(color,/^#[a-f0-9]{6}$/i)
  }
  localStorage.setItem('slb:options',JSON.stringify({awayKit:'throwback',homeKit:'alternate'}))
  assert.deepEqual(savedKits(),{awayKit:'throwback',homeKit:'alternate'})
  localStorage.setItem('slb:options',JSON.stringify({awayKit:'unknown',homeKit:null}))
  assert.deepEqual(savedKits(),{awayKit:'standard',homeKit:'standard'})
})

test('gear color overrides are validated, persisted, exported and cleared independently of presets',t=>{
  mockStorage(t)
  const kit={gloveColor:'Blonde',sleeves:'Short'}
  assert.deepEqual(gearColors(kit,team,true),{gloveLeather:'#dbac71',gloveLaces:'#edb468',battingGloves:'#faf7ec',armSleeve:null})
  const colors={gloveLeather:'#110011',gloveLaces:'#abcd33',battingGloves:'#228822',armSleeve:'#336644'}
  for(const key of gearFields){
    assert.notEqual(appearanceKey(kit),appearanceKey({...kit,[key]:colors[key]}))
    for(const bad of ['#ff','purple','#ffefaa00','#aabbcc;',null,{},true,42])
      assert.throws(()=>validatePlayer({[key]:bad}))
  }
  assert.equal(validatePlayer({armSleeve:'#AA9900'}).armSleeve,'#aa9900')
  const club=teams[1]
  savePlayer(club,0,colors)
  assert.deepEqual(gearColors(rosterFor(club)[0],club,true),colors)
  const patch=prepareImport(rosterCsv(club),club).entries[0].patch
  assert.deepEqual(gearColors(patch,club,false),colors)
  assert.throws(()=>prepareImport('firstName,lastName,armSleeve\nAvery,Lane,invalid',club))
  const reset=Object.fromEntries(gearFields.map(k=>[k,'']))
  assert.equal(hasEdits(savePlayer(club,0,reset)),false)
})

test('out-of-town games are scheduled on opening day and previous finals afterward',()=>{
  const s=newSeason(1,{innings:1})
  const opening=nextMatch(s).outOfTown
  assert.equal(opening.games.length,24)
  const opponents=g=>!g.slice(0,2).includes(s.club)
  assert.deepEqual(opening.games,schedule(0).filter(opponents).map(([a,h])=>({away:teams[a].id,home:teams[h].id})))
  advance(s)
  const then=nextMatch(s).outOfTown
  assert.equal(then.label,'Day 1 · Final')
  assert.deepEqual(then.games,s.days[0].filter(opponents).map(([a,h,awayRuns,homeRuns])=>({away:teams[a].id,home:teams[h].id,awayRuns,homeRuns})))
  assert.equal(outOfTown(s,1).label,'Day 2 · Scheduled')
  advance(s)
  assert.deepEqual(outOfTown(s,0),then)
  assert.equal(nextMatch(s).outOfTown.label,'Day 2 · Final')
  s.bracket=[[[0,5,8,2],[1,6,2,3]]]
  assert.deepEqual(outOfTown(s,49).games,[{away:teams[0].id,home:teams[5].id,awayRuns:8,homeRuns:2}])
})
