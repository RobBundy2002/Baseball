import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {broadcastLineup,createWorld,lineup,fixtures} from '../src/universe-engine.js'

test('the video board receives the selected season and home/road splits, including bench players',()=>{
  const s=createWorld(214)
  const [a,b]=fixtures(s)[0]
  const club=broadcastLineup(s,a,b)
  const first=club.roster[0],bench=club.reserves.find(p=>!p.relief)
  s.lines[first.uid]={ab:10,h:3,homeAB:4,homeHits:2,roadAB:6,roadHits:1}
  s.lines[bench.uid]={ab:3,h:2,roadAB:3,roadHits:2}
  s.career[first.uid]={ab:100,h:25}
  const before=JSON.stringify(s)
  const away=broadcastLineup(s,a,b),home=broadcastLineup(s,b,a)
  for(const watching of [false,true]){
    const g=new Game({away,home,user:0,innings:9,level:1,watching,universe:'slot-year-day'},()=>{})
    const season=g.hitter.season
    assert.equal(season.avg,.3)
    assert.equal(season.homeHits/season.homeAB,.5)
    assert.equal(season.roadHits/season.roadAB,1/6)
    assert.equal(g.teams[0].bench.find(p=>p.uid===bench.uid).season.avg,2/3)
    assert.equal(g.stat(g.hitter).ab,0)
  }
  assert.ok(lineup(s,a).roster.every(p=>!p.season))
  assert.equal(JSON.stringify(s),before)
  s.lines[first.uid].h=4
  assert.equal(away.roster[0].season.h,3)
})

test('opening day, missing stat lines and zero at-bats never produce a bogus rate',()=>{
  const s=createWorld(493)
  const [a,b]=fixtures(s)[0]
  const order=broadcastLineup(s,a,b).roster
  assert.ok(order.every(p=>!p.season))
  s.lines[order[0].uid]=null
  s.lines[order[1].uid]={g:1,ab:0}
  s.lines[order[2].uid]={bb:1}
  const hitters=broadcastLineup(s,a,b).roster
  assert.ok(!hitters[0].season&&!hitters[1].season)
  assert.equal(hitters[2].season.avg,null)
  assert.equal(hitters[2].season.obp,1)
  assert.equal(hitters[2].season.homeAB,0)
  assert.equal(hitters[2].season.roadAB,0)
})
