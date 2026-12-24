import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {newSeason,standings,parseSeason,nextMatch,nextSeason,advance,teamFor,champion} from '../src/franchise-engine.js'
import {activeLineup,draftPlayer,leaders,extend,sign,payroll,treat} from '../src/franchise-office.js'
import {newStatLine,recordResult,simulateGame} from '../src/franchise-stats.js'
import {canResumeFranchise,read,save,selectSlot,currentSlot,createBackup,prepareBackup,restoreBackup} from '../src/franchise-saves.js'
import {savePlayer,rosterFor} from '../src/rosters.js'
import {teams} from '../src/data/teams.js'

const storage=new Map()
const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
}})
after(()=>{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
})

function random(seed=128){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

test('live scorekeeping credits a double, RBI, run, assists and putouts',()=>{
  const stats=new Map(), [a,b]=teams
  const g={hitter:a.roster[0],pitcher:b.roster[9],defender:i=>b.roster[i-1],
    stat(p){if(!stats.has(p.id))stats.set(p.id,newStatLine());return stats.get(p.id)}
  }
  g.play={hit:true,outs:1,runs:1,touches:[8,3],runners:[{player:a.roster[8],scored:true},{player:g.hitter,pos:2}]}
  recordResult(g,'Double',true)
  assert.equal(g.stat(g.hitter).doubles,1)
  assert.equal(g.stat(g.hitter).rbi,1)
  assert.equal(g.stat(a.roster[8]).r,1)
  assert.equal(g.stat(g.pitcher).er,1)
  assert.equal(g.stat(g.pitcher).outs,1)
  assert.equal(g.stat(g.defender(8)).assists,1)
  assert.equal(g.stat(g.defender(3)).po,1)
})

test('simulated lines reconcile all runs, strikeouts, hits and defensive outs',()=>{
  const s=newSeason(3,{innings:9}),rng=random()
  const game=simulateGame(teamFor(s,2),teamFor(s,4),9,rng)
  assert.notEqual(game.runs[0],game.runs[1])
  const sum=key=>Array.from(game.stats.values()).reduce((n,r)=>n+r[key],0)
  assert.equal(sum('r'),game.runs[0]+game.runs[1])
  assert.equal(sum('ra'),sum('r'))
  assert.equal(sum('k'),sum('so'))
  assert.equal(sum('h'),sum('ha'))
  assert.equal(sum('outs'),sum('po'))
  assert.equal(sum('bb'),sum('bba'))
  for(let day=0;day<6;day++)advance(s,null,rng)
  const rows=leaders(s)
  assert.equal(rows.reduce((sum,r)=>sum+r.w,0),150)
  assert.equal(rows.reduce((sum,r)=>sum+r.r,0),standings(s).reduce((sum,r)=>sum+r.rs,0))
})

test('injured starters have real replacements and can recover through treatment',()=>{
  const s=newSeason(12)
  const [batter,,,,,,,,,pitcher]=s.players[12]
  s.injuries[batter]=1;s.injuries[pitcher]=3
  const {roster,reserves}=activeLineup(s,12)
  assert.ok(!roster.includes(batter)&&!roster.includes(pitcher))
  assert.equal(reserves.length,4)
  assert.equal(treat(s,batter),true)
  assert.equal(s.points,1)
  assert.ok(activeLineup(s,12).roster.includes(batter))
  advance(s,null,random())
  assert.equal(s.injuries[pitcher],2)
})

test('salary limits block expensive signings and contracts can be extended',()=>{
  const s=newSeason(0)
  assert.ok(extend(s,0,3))
  assert.equal(s.contracts[0][1],3)
  const id=s.free[0],limit=s.budgets[0]
  s.budgets[0]=0
  assert.equal(sign(s,1,id,2),false)
  s.budgets[0]=limit+20
  assert.ok(sign(s,1,id,2))
  assert.ok(payroll(s)<=s.budgets[0])
  assert.ok(s.free.includes(1)&&!s.free.includes(id))
  assert.equal(s.players[0][1],id)
  assert.deepEqual(parseSeason(JSON.stringify(s)),s)
})

test('draft, trophies, annual awards and career records survive multiple offseasons',()=>{
  const s=newSeason(8),rng=random(11)
  for(let year=1;year<=3;year++){
    while(advance(s,null,rng)){}
    assert.ok(champion(s)!==null)
    assert.equal(s.history.length,year)
    assert.equal(s.awards.length,year)
    assert.ok(s.records.h[2]>0)
    const id=s.draft.find(v=>v%10!==9)
    assert.ok(draftPlayer(s,0,id,standings(s)))
    assert.equal(s.draftLog.length,50)
    assert.equal(s.players[8][0],id)
    assert.equal(draftPlayer(s,0,id,standings(s)),false)
    assert.ok(nextSeason(s,rng))
    assert.ok(leaders(s,true).length>400)
    assert.equal(leaders(s).length,0)
    assert.ok(parseSeason(JSON.stringify(s)))
  }
})

test('three slots isolate progress and backup excludes edits by default',()=>{
  for(let i=0;i<3;i++){selectSlot(i);save(newSeason(i))}
  assert.equal(currentSlot(),2)
  assert.equal(read(1).club,1)
  const m={...nextMatch(read(1)),franchiseSlot:1}
  assert.ok(canResumeFranchise(m))
  assert.equal(canResumeFranchise({...m,franchiseSlot:0}),false)
  const p=teams[4]
  savePlayer(p,0,{firstName:'Example',track:'custom',race:'Private identity'})
  const basic=createBackup(read(1))
  assert.ok(!basic.includes('Example'))
  assert.ok(!basic.includes(p.roster[0].name))
  const full=createBackup(read(1),true)
  assert.ok(full.includes('Example')&&!full.includes('custom')&&!full.includes('Private identity'))
  savePlayer(p,0,{firstName:'Temporary'})
  restoreBackup(prepareBackup(full),true)
  assert.equal(rosterFor(p)[0].firstName,'Example')
  assert.equal(read(2).club,1)
  assert.notEqual(read(2).id,read(1).id)
  assert.throws(()=>prepareBackup('{"version":2,"franchise":{}}'))
})
