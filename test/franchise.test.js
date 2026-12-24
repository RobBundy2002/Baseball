import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {Game} from '../src/game.js'
import {
  newSeason, schedule, parseSeason, teamFor, nextMatch, advance, standings, myGames,
  champion, fixtures, train, moveBatter, trade, tradeAllowed, canTrade, nextSeason
} from '../src/franchise-engine.js'

test('balanced 49-game schedule includes all 1,225 pairs and flips venues next year',()=>{
  const seen=new Map(), homes=teams.map(()=>0)
  for(let year=1;year<=2;year++){
    for(let day=0;day<49;day++){
      const round=schedule(day,year)
      assert.equal(new Set(round.flat()).size,50)
      for(const [a,h] of round){
        const key=[a,h].sort().join(',')
        if(year===1){
          assert.ok(!seen.has(key))
          seen.set(key,h)
          homes[h]++
        }else assert.equal(seen.get(key),a)
      }
    }
  }
  assert.equal(seen.size,1225)
  assert.ok(homes.every(count=>count===24||count===25))
})

test('a live win advances the league once, then save/load resumes with the correct opponent',()=>{
  const s=newSeason(0,{level:1,time:2,innings:7})
  const match=nextMatch(s)
  const game=new Game(match,()=>{})
  assert.equal(game.teams[match.user].index,0)
  game.score[match.user].runs=2
  const p=game.teams[match.user].roster[0]
  Object.assign(game.stat(p),{ab:3,h:2,hr:1,bb:1,k:1})
  const live={fixtureId:match.fixtureId,runs:game.runs,stats:game.stats}
  assert.equal(advance(s,{...live,runs:[1,1]}),false)
  assert.equal(advance(s,live),true)
  assert.equal(advance(s,live),false)
  assert.equal(s.days.length,1)
  assert.equal(s.days[0].length,25)
  assert.equal(s.points,5)
  const loaded=parseSeason(JSON.stringify(s))
  assert.deepEqual(loaded.batting[0],[3,2,1,1,1])
  assert.equal(standings(loaded).find(r=>r.club===0).w,1)
  assert.equal(myGames(loaded).length,1)
  assert.notEqual(nextMatch(loaded).fixtureId,match.fixtureId)
  assert.deepEqual(nextMatch(loaded),nextMatch(s))
  assert.equal(parseSeason('malformed'),null)
})

test('lineup and player improvements apply in games without changing exhibition players',()=>{
  const s=newSeason(20)
  const p=teams[20].roster[1]
  const original=p.contact
  assert.ok(moveBatter(s,1,-1))
  assert.equal(moveBatter(s,8,1),false)
  for(let i=0;i<3;i++)assert.ok(train(s,0,0))
  assert.equal(train(s,0,0),false)
  const match=nextMatch(s)
  const g=new Game(match,()=>{})
  const first=g.teams[match.user].roster[0]
  assert.equal(first.id,p.id)
  assert.equal(first.contact,original+3)
  assert.equal(p.contact,original)
})

test('trades preserve ten players and jersey numbers, reject mismatched roles and enforce limits',()=>{
  const s=newSeason(30)
  assert.equal(trade(s,0,3,9),false)
  assert.equal(trade(s,9,3,1),false)
  assert.equal(trade(s,0,30,0),false)
  for(let count=0;count<3;count++){
    const t=teams.find(t=>tradeAllowed(s,count,t.index,1)).index
    const target=s.players[t][1],source=s.players[30][count]
    assert.ok(trade(s,count,t,1))
    assert.equal(s.players[30][count],target)
    assert.equal(s.players[t][1],source)
    assert.equal(new Set(teamFor(s,30).roster.map(p=>p.number)).size,10)
  }
  assert.equal(canTrade(s),false)
  assert.equal(new Set(s.players.flat()).size,500)
  assert.deepEqual(parseSeason(JSON.stringify(s)),s)
})

test('playoffs progress through eight seeds to a champion and a persistent offseason',()=>{
  const s=newSeason(0)
  assert.equal(nextSeason(s),false)
  for(let day=0;day<52;day++){
    if(day===49){
      assert.equal(canTrade(s),false)
      assert.equal(fixtures(s).length,4)
      assert.equal(standings(s)[0].club,0)
    }
    const match=nextMatch(s)
    assert.ok(match)
    if(day>=49)assert.equal(match.home.index,0)
    const runs=match.user?[0,3]:[3,0]
    assert.ok(advance(s,{fixtureId:match.fixtureId,runs}))
  }
  assert.equal(myGames(s).length,52)
  assert.equal(champion(s),0)
  assert.equal(advance(s),false)
  assert.equal(nextMatch(s),null)
  assert.deepEqual(s.history,[[1,0,49,0]])
  const s2=parseSeason(JSON.stringify(s))
  assert.ok(nextSeason(s2))
  assert.equal(s2.year,2)
  assert.equal(champion(s2),null)
  assert.equal(s2.days.length,0)
  assert.deepEqual(s2.history,s.history)
  assert.equal(s2.points,s.points+6)
})

test('eliminated teams can simulate to the championship without extra results',()=>{
  const s=newSeason(1)
  for(let day=0;day<49;day++){
    const m=nextMatch(s)
    advance(s,{fixtureId:m.fixtureId,runs:m.user?[3,1]:[1,3]})
  }
  assert.equal(nextMatch(s),null)
  const points=s.points
  for(let r=0;r<3;r++)assert.ok(advance(s))
  assert.equal(myGames(s).length,49)
  assert.equal(s.points,points)
  assert.notEqual(champion(s),null)
  assert.equal(standings(s).at(-1).club,1)
})
