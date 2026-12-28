import test from 'node:test'
import assert from 'node:assert/strict'
import {createWorld,advanceDay,fixtures,lineup,nextYear,trade,assessTrade,editCard,cardFor,
  milestones,leagueTicker,runMatch,uniqueNames,depth,ballot,swap} from '../src/universe-engine.js'
import {teams} from '../src/data/teams.js'
import {defensiveSlot} from '../src/lineup.js'
import {carom,throwPath} from '../src/fielding.js'

test('2,400 distinct identities and no changes to a custom name on migration',()=>{
  const s=createWorld(20),p=s.people[0],q=s.people[1]
  assert.equal(new Set(s.people.map(p=>p.name)).size,2400)
  q.custom=true;q.name=p.name
  const keep=q.name
  assert.equal(uniqueNames(s),1)
  assert.equal(q.name,keep)
  assert.notEqual(p.name,keep)
})
test('trade AI rejects an overpay by the other team, allows cross-role and uneven packages and honors protection',()=>{
  const s=createWorld(99),a=s.clubs[0][0],b=s.clubs[1][0]
  const weak=s.people[a[0]],star=s.people[b[9]]
  for(const k of ['contact','field','power','speed','arm','potential']){weak[k]=40;star[k]=99}
  const saved=JSON.stringify(s)
  assert.equal(trade(s,[weak.uid],[star.uid]),false)
  assert.equal(JSON.stringify(s),saved)
  assert.ok(assessTrade(s,[star.uid],[weak.uid]).accepted)
  star.custom=true
  assert.equal(trade(s,[star.uid],[weak.uid]),false)
  assert.ok(trade(s,[star.uid],[weak.uid],true))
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
  s.people[id].age=39;s.career[id]={h:472}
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
