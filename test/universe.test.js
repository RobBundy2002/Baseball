import test from 'node:test'
import assert from 'node:assert/strict'
import {hearings,fileHearing,assignStaff,scout,rivalryRecord,draftBoard,workload,extend,createWorld,advanceDay,fixtures,lineup,nextYear,trade,assessTrade,editCard,cardFor,
  milestones,leagueTicker,runMatch,uniqueNames,depth,ballot,swap,marketEligible} from '../src/universe-engine.js'
import {teams} from '../src/data/teams.js'
import {defensiveSlot} from '../src/lineup.js'
import {carom,throwPath} from '../src/fielding.js'

test('legacy protection does not change CPU trades, farm moves or free agency',()=>{
  const ordinary=createWorld(99,2028),local=structuredClone(ordinary)
  local.locked=true
  for(const p of local.people)p.custom=true
  for(const s of [ordinary,local]){
    for(let day=0;day<100;day++)advanceDay(s)
    while(s.winner==null)advanceDay(s)
    const [a,b]=s.clubs.slice(0,2).map(c=>s.people[c[0][0]])
    for(const p of [a,b])Object.assign(p,{years:1,age:25})
    assert.ok(marketEligible(s,0,b.uid))
    nextYear(s)
  }
  assert.ok(ordinary.history[0].deals.length>0)
  assert.ok(ordinary.history[0].signings.length>0)
  assert.deepEqual(local.history[0].deals,ordinary.history[0].deals)
  assert.deepEqual(local.history[0].signings,ordinary.history[0].signings)
  assert.deepEqual(local.clubs,ordinary.clubs)
})

test('2,400 distinct identities and no changes to a custom name on migration',()=>{
  const s=createWorld(20),p=s.people[0],q=s.people[1]
  assert.equal(new Set(s.people.map(p=>p.name)).size,2400)
  q.custom=true;q.name=p.name
  const keep=q.name
  assert.equal(uniqueNames(s),1)
  assert.equal(q.name,keep)
  assert.notEqual(p.name,keep)
})
test('trade AI rejects an overpay by the other team, allows cross-role and uneven packages and treats private players equally',()=>{
  const s=createWorld(99),a=s.clubs[0][0],b=s.clubs[1][0]
  const weak=s.people[a[0]],star=s.people[b[9]]
  for(const k of ['contact','field','power','speed','arm','potential']){weak[k]=40;star[k]=99}
  const saved=JSON.stringify(s)
  assert.equal(trade(s,[weak.uid],[star.uid]),false)
  assert.equal(JSON.stringify(s),saved)
  assert.ok(assessTrade(s,[star.uid],[weak.uid]).accepted)
  star.custom=true
  s.locked=true // Older saves used to protect private players.
  s.watch.push(star.uid)
  const origin=star.id
  assert.ok(trade(s,[star.uid],[weak.uid]))
  assert.equal(star.club,0)
  assert.equal(star.id,origin)
  assert.equal(star.homeClub,1)
  assert.ok(s.watch.includes(star.uid))
  assert.equal(star.pos,9)
  assert.ok(weak.pos<9)
  assert.ok(trade(s,[a[3],a[4]],[b[2]]))
  assert.equal(s.clubs[0][0].length,17)
  assert.equal(s.clubs[1][0].length,19)
  for(const i of [0,1]){
    const row=lineup(s,i).roster
    assert.equal(row[9].pos,9)
    assert.equal(new Set(row.map(p=>p.uid)).size,10)
    assert.ok(row.slice(0,9).every(p=>p.pos!==9))
    s.clubs[i].forEach((ids,l)=>ids.forEach((id,k)=>{
      const p=s.people[id]
      assert.deepEqual([p.club,p.level,p.slot],[i,l,k])
    }))
  }
})
test('left and right lineups keep defenders in position, bench covers injury and starter advances',()=>{
  const s=createWorld(15),org=s.clubs[0][0]
  editCard(s,0,'left',2,0)
  editCard(s,0,'pitching',1,0)
  const team=lineup(s,0,0,'L')
  assert.equal(team.roster[0].uid,org[2])
  assert.equal(team.roster[defensiveSlot(team,1)].uid,org[0])
  assert.equal(lineup(s,0).roster[0].uid,org[0])
  assert.equal(team.roster[9].uid,org[13])
  cardFor(s,0).roles={15:'Closer'}
  assert.equal(lineup(s,0).reserves.find(p=>p.slot===15).penRole,'Closer')
  s.people[org[1]].injury=2
  assert.equal(lineup(s,0).roster[1].uid,depth(s,0,1).uid)
  assert.ok(swap(s,org[6],org[10]))
  advanceDay(s)
  assert.equal(lineup(s,0).roster[9].uid,org[9])
})

test('farm call-up can take a different active position and lineup order edits persist',()=>{
  const s=createWorld(922)
  const prospect=s.clubs[0][1][2],starter=s.clubs[0][0][4]
  assert.equal(s.people[prospect].pos,2)
  assert.equal(s.people[starter].pos,4)
  assert.ok(swap(s,prospect,starter,true))
  assert.equal(s.people[prospect].level,0)
  assert.equal(s.people[prospect].pos,4)
  assert.equal(s.people[starter].level,1)
  assert.equal(s.people[starter].pos,2)
  const card=cardFor(s,0).batting.slice()
  assert.ok(editCard(s,0,'batting',0,2))
  assert.equal(cardFor(s,0).batting[2],card[0])
})
test('other game feeds match saved results and the annual ballot persists',()=>{
  const s=createWorld(251,2026),[a,b]=fixtures(s)[8],seed=s.seed
  const preview=leagueTicker(s,a)
  assert.equal(s.seed,seed)
  advanceDay(s,{a,b,...runMatch({...s},a,b)})
  assert.equal(preview.length,24)
  for(const m of preview){
    const game=s.boxes[0].find(g=>teams[g.a].id===m.away)
    assert.deepEqual(game.runs,m.runs)
    assert.deepEqual(game.innings,m.innings)
  }
  const hit=s.people.find(p=>p.firsts?.['First hit'])
  assert.ok(milestones(s,hit.uid).some(e=>e.title==='First hit'))
  while(advanceDay(s)){}
  const id=s.clubs[0][0][1]
  s.people[id].age=39;s.career[id]={h:472,ab:1400,hr:100,doubles:75,triples:8,bb:150,rbi:300,r:290,sb:20}
  assert.ok(nextYear(s))
  assert.ok(ballot(s).some(row=>row.p.uid===id))
  s.hallVotes={[id]:true}
  while(advanceDay(s)){}
  assert.ok(nextYear(s))
  const [,share,voted,committee]=s.history.at(-1).ballot.find(([n])=>n===id)
  assert.equal(voted,true)
  assert.equal(share,committee+1)
  assert.equal(s.hall.includes(id),share>=75)
  assert.equal(new Set(s.people.map(p=>p.name)).size,s.people.length)
})
test('harder walls kick farther and moving throws come out lower',()=>{
  const range=material=>carom(110,.5,{material,time:0,speed:17,height:1,land:.24,down:1}).range
  assert.ok(range('metal')<range('brick')&&range('brick')<range('padding'))
  const height=k=>throwPath([10,-5],[0,0],1,false,k).release[1]
  assert.ok(height(.8)<height(0))
})

test('season cycle maintains scouting order, contracts, workload and draft ownership',()=>{
  const s=createWorld(50,2026)
  s.plans={0:'Pitching'}
  const board=draftBoard(s,0)
  assert.equal(board.length,s.draft.length)
  assert.deepEqual(draftBoard(s,0),board)
  const id=s.clubs[0][0][3],p=s.people[id]
  p.years=1;p.age=26
  s.block.push([id,s.clubs[1][0][3]])
  assert.ok(fileHearing(s,0,id))
  assert.match(extend(s,id,2),/Extended/)
  assert.equal(s.filings[0],undefined)
  assert.ok(!s.block.some(pair=>pair.includes(id)))
  advanceDay(s)
  assert.ok(workload(s,s.clubs[0][0][9])>0)
  while(advanceDay(s)){}
  assert.ok(s.table[0].every(row=>row.w+row.l===100))
  const planned=draftBoard(s,0)
  const vet=s.people[s.clubs[0][2][2]]
  vet.age=38
  assert.ok(nextYear(s))
  assert.equal(vet.retired,2026)
  assert.equal(vet.level,-2)
  const replacement=s.people[s.clubs[0][2][2]]
  assert.equal(replacement.level,2)
  assert.equal(replacement.slot,2)
  assert.equal(replacement.club,0)
  assert.ok(replacement.age<26)
  const picks=s.history.at(-1).picks
  assert.equal(new Set(picks.map(([,who])=>who)).size,50)
  const i=picks.findIndex(([club])=>club===0)
  const taken=new Set(picks.slice(0,i).map(([,uid])=>uid))
  assert.equal(picks[i][1],planned.find(uid=>!taken.has(uid)))
  assert.equal(workload(s,id),0)
  assert.equal(p.years,2)
  assert.equal(p.club,0)
})

test('scouting choices, contract hearings and rivalries survive a season rollover',()=>{
  const s=createWorld(159,2026)
  const id=s.clubs[0][0][1],p=s.people[id]
  p.years=1;p.age=24;p.custom=true
  assert.ok(hearings(s,0).includes(id))
  assert.equal(fileHearing(s,1,id),false)
  assert.ok(fileHearing(s,0,id))
  assert.ok(assignStaff(s,0,1,2))
  assert.equal(assignStaff(s,0,0,3),false)
  while(advanceDay(s)){}
  assert.ok(rivalryRecord(s,0).length)
  const prospect=s.people[s.draft.find(id=>s.people[id].international)]
  const raw=scout(s,prospect,0)
  assert.ok(assignStaff(s,0,0,2))
  const precise=scout(s,prospect,0)
  assert.ok(precise.high-precise.low<raw.high-raw.low)
  assert.ok(nextYear(s))
  assert.equal(p.arbitrated,true)
  assert.equal(p.years,1)
  assert.equal(s.history.at(-1).hearings[0][0],id)
  assert.ok(!hearings(s,0).includes(id))
  assert.deepEqual(s.staff[0],[2,2])
  while(advanceDay(s)){}
  assert.ok(nextYear(s))
  assert.equal(s.history.length,2)
  assert.equal(s.history.at(-1).hearings.length,0)
  const active=s.clubs.flatMap(org=>org[0])
  assert.equal(new Set(active).size,active.length)
  for(const [i,org] of s.clubs.entries())for(const uid of org[0])assert.equal(s.people[uid].club,i)
})
