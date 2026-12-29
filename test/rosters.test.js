import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {customize,rosterFor,originalRoster,hasEdits,savePlayer,saveRoster,validatePlayer} from '../src/rosters.js'
import {rosterCsv,prepareImport} from '../src/roster-transfer.js'
import {Game} from '../src/game.js'
import {pitches,repertoire} from '../src/strategy.js'
import {pitchPoint} from '../src/coverage.js'
import {newSeason,teamFor} from '../src/franchise-engine.js'

const entries=new Map()
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>entries.get(key)??null,
  setItem:(key,v)=>entries.set(key,v),
  removeItem:key=>entries.delete(key)
}})
after(()=>{
  if(original)Object.defineProperty(globalThis,'localStorage',original)
  else delete globalThis.localStorage
})

test('pitch slots survive CSV and live movement matches pitch study for every pitch',()=>{
  const team=teams[8],slot=9,base=originalRoster(team)[slot]
  const names=pitches.map(p=>p.name)
  assert.equal(new Set(names).size,18)
  assert.throws(()=>validatePlayer({pitchMix:names.slice(0,3)}))
  assert.throws(()=>validatePlayer({pitchMix:[...names.slice(0,3),names[0]]}))
  assert.throws(()=>validatePlayer({pitchMix:[...names.slice(0,3),'Unknown']}))
  try{
    for(let i=0;i<names.length;i+=4){
      const pitchMix=Array.from({length:4},(_,j)=>names[(i+j)%names.length])
      savePlayer(team,slot,{pitchMix})
      const patch=prepareImport(rosterCsv(team),team).entries[slot].patch
      assert.deepEqual(patch.pitchMix,pitchMix)
      const g=new Game({home:team,away:teams[0],user:1,level:0,innings:1},()=>{})
      assert.deepEqual(g.arsenal.map(p=>p.name),pitchMix)
      for(const pitch of g.arsenal){
        g.pitch={...pitch,side:-1,dx:-pitch.dx,origin:[.3,1.8,-17],x:.52,y:-.79,mph:pitch.speed}
        for(const t of [0,.25,.55,.85,1]){
          const [x,y]=g.pitchPosition(t),[u,v]=pitchPoint(g.pitch,t)
          assert.ok(Math.abs(x-u)<1e-9&&Math.abs(y-1.027-v)<1e-9,pitch.name)
        }
      }
    }
  }finally{
    savePlayer(team,slot,{pitchMix:repertoire(base).map(p=>p.name)})
  }
  assert.equal(hasEdits(base),false)
})

test('all 800 athletes have unique stable IDs and a default hometown',()=>{
  const roster=teams.flatMap(team=>{
    const result=rosterFor(team)
    assert.equal(result.length,16)
    assert.deepEqual(new Set(result.map(p=>p.model)),new Set(['man','woman']))
    assert.equal(new Set(result.map(p=>p.number)).size,16)
    assert.equal(result[0].id,team.roster[0].id)
    assert.equal(result[0].hometown,team.city+', '+team.id)
    return result
  })
  assert.equal(new Set(roster.map(p=>p.id)).size,800)
})

test('model overrides work in any slot and return to the club defaults',()=>{
  const team=teams[42],base=originalRoster(team)
  for(const i of [0,9,10,15]){
    const model=base[i].model==='man'?'woman':'man'
    const changed=savePlayer(team,i,{model})
    assert.equal(changed.model,model)
    assert.equal(changed.id,base[i].id)
    assert.equal(changed.name,base[i].name)
    if(i<10)assert.equal(teamFor(newSeason(42),42).roster[i].model,model)
    assert.deepEqual(savePlayer(team,i,base[i]),base[i])
    assert.equal(hasEdits(base[i]),false)
  }
  assert.throws(()=>validatePlayer({model:'other'}))
})

test('a roster import can swap numbers, preserves existing edits and rejects the whole list on error',()=>{
  const team=teams[9]
  savePlayer(team,1,{track:'custom'})
  const base=rosterFor(team)
  const incoming=base.map(()=>({}))
  incoming[0]={firstName:'Sal',number:base[1].number,model:'woman'}
  incoming[1]={firstName:'Marco',number:base[0].number,model:'man'}
  incoming[15]={firstName:'<script>'}
  assert.throws(()=>saveRoster(team,incoming))
  assert.deepEqual(rosterFor(team),base)
  incoming[15]={hometown:'Miami, FL'}
  const result=saveRoster(team,incoming)
  assert.equal(result[0].number,base[1].number)
  assert.equal(result[1].number,base[0].number)
  assert.equal(result[1].track,'custom')
  assert.equal(result[15].hometown,'Miami, FL')
  assert.equal(result[0].model,'woman')
  assert.throws(()=>saveRoster(team,[...incoming,{}]))
  assert.deepEqual(rosterFor(team),result)
})

test('a failed batch write rolls back all prior changes',t=>{
  const team=teams[14]
  savePlayer(team,0,{firstName:'Ali'})
  const before=rosterFor(team),snapshot=new Map(entries)
  const originalSet=localStorage.setItem
  let writes=0
  t.mock.method(localStorage,'setItem',(key,v)=>{
    if(++writes===3)throw Error('Quota exceeded')
    originalSet(key,v)
  })
  assert.throws(()=>saveRoster(team,[{firstName:'Taylor'},{firstName:'Devon'},{firstName:'Jordan-Alex'}]))
  assert.deepEqual(entries,snapshot)
  assert.deepEqual(rosterFor(team),before)
})

test('profiles support compound names and persist across exhibition and new franchises',()=>{
  const team=teams[7], first=team.roster[0]
  const saved=savePlayer(team,0,{firstName:' Ana   María ',lastName:"O’Neill-Jones",number:99,
    hometown:'Bayamón, PR',contact:97,power:98,track:'upper-deck'})
  assert.equal(saved.name,'Ana María O’Neill-Jones')
  assert.equal(saved.id,first.id)
  assert.equal(saved.hometown,'Bayamón, PR')
  assert.equal(saved.track,'upper-deck')
  assert.notEqual(saved.name,first.name)
  assert.equal(customize(first).name,saved.name)
  const game=new Game({away:team,home:teams[8],user:0,innings:1,level:0},()=>{})
  assert.equal(game.hitter.name,saved.name)
  assert.equal(game.hitter.power,98)
  const s=newSeason(7)
  assert.equal(teamFor(s,7).roster[0].contact,97)
  assert.equal(teamFor(s,7).roster[0].name,saved.name)
  assert.ok(hasEdits(saved))
  assert.equal(hasEdits(savePlayer(team,0,originalRoster(team)[0])),false)
  assert.equal(customize(first).name,first.name)
})

test('bench and bullpen changes follow player IDs and track changes retain profile edits',()=>{
  const team=teams[32]
  savePlayer(team,11,{firstName:'A.',lastName:'Rivera',hometown:'Durham',track:'custom'})
  savePlayer(team,11,{track:'coast'})
  savePlayer(team,15,{firstName:'Lee',lastName:'Xu',arm:99})
  const game=new Game({away:team,home:teams[2],user:0,innings:1,level:0},()=>{})
  assert.equal(game.offense.bench[1].name,'A. Rivera')
  assert.equal(game.offense.bench[1].track,'coast')
  assert.equal(game.offense.pen[2].name,'Lee Xu')
  assert.equal(game.offense.pen[2].arm,99)
  assert.ok(game.substitute(1))
  assert.equal(game.hitter.name,'A. Rivera')
})

test('reject unsafe fields, fractional ratings and duplicate jerseys without modifying the player',()=>{
  const team=teams[1],players=rosterFor(team)
  for(const patch of [{firstName:'<img src=x>'},{lastName:'"'},{hometown:'<script>'},
    {firstName:'   '},{track:'">bad'},{number:players[15].number},{contact:100},{power:0},{speed:1.4}]){
    assert.throws(()=>savePlayer(team,0,patch))
  }
  assert.deepEqual(rosterFor(team),players)
})

test('tampered saved strings do not enter HUD names',()=>{
  const person={...teams[3].roster[0],id:'other-name-10'}
  entries.set('slb:player:v1:'+person.id,JSON.stringify({firstName:'<script>',name:'<script>',track:'<script>'}))
  const result=customize(person)
  assert.equal(result.name,person.name)
  assert.equal(result.track,'')
})

test('appearance follows the player, while identity stays out of roster files',()=>{
  const team=teams[23],slot=9,original=originalRoster(team)[slot]
  const player=savePlayer(team,slot,{skinTone:7,hairColor:0,race:'  Private   profile  '})
  assert.equal(player.race,'Private profile')
  const game=new Game({away:teams[0],home:team,user:1,innings:1,level:0},()=>{})
  for(const p of [game.pitcher,teamFor(newSeason(team.index),team.index).roster[slot]]){
    assert.equal(p.skinTone,7)
    assert.equal(p.hairColor,0)
    assert.equal(p.arm,original.arm)
  }
  const csv=rosterCsv(team)
  assert.doesNotMatch(csv,/Private profile|race/i)
  const patch=prepareImport(csv,team).entries[slot].patch
  assert.equal(patch.skinTone,7)
  assert.equal(patch.hairColor,0)
  for(const bad of [{skinTone:-1},{skinTone:10},{hairColor:'0'},{hairColor:1.5},{race:'<img>'}]){
    assert.throws(()=>savePlayer(team,slot,bad))
  }
  assert.deepEqual(savePlayer(team,slot,original),original)
})

test('handedness and stance carry across substitutions, franchise and CSV',()=>{
  const team=teams[19]
  const base=originalRoster(team)
  for(const slot of [0,9,10,13]){
    savePlayer(team,slot,{bats:'L',throws:'R',stance:'Open'})
  }
  const game=new Game({away:team,home:teams[3],user:0,innings:1,level:0},()=>{})
  const starters=teamFor(newSeason(team.index),team.index).roster
  assert.ok(game.substitute(0))
  const csv=prepareImport(rosterCsv(team),team)
  for(const p of [game.hitter,game.offense.pen[0],starters[0],starters[9],csv.entries[0].patch]){
    assert.equal(p.bats,'L')
    assert.equal(p.throws,'R')
    assert.equal(p.stance,'Open')
  }
  for(const bad of [{bats:'both'},{throws:0},{stance:'<html>'}]){
    assert.throws(()=>savePlayer(team,0,bad))
  }
  for(const slot of [0,9,10,13])savePlayer(team,slot,base[slot])
})
