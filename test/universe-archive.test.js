import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceDay,createWorld,nextYear} from '../src/universe-engine.js'
import {newStatLine} from '../src/franchise-stats.js'
import {seasonGames,seasonHighlights,seasonRecordBook} from '../src/universe-archive.js'

test('season archive preserves leaders, milestones, daily highlights and box scores across rollover',()=>{
  const s=createWorld(1203,2026)
  // Finish the postseason so rollover has an actual champion and draft class.
  while(advanceDay(s)){}
  assert.notEqual(s.winner,null)
  const hitter=s.clubs[0][0][0],pitcher=s.clubs[1][0][9]
  s.lines={
    [hitter]:{...newStatLine(),g:20,ab:80,h:32,hr:9,rbi:27,r:24,sb:6},
    [pitcher]:{...newStatLine(),g:8,outs:150,er:20,so:112,w:7,sv:2}
  }
  s.records={'Career hits':{amount:401,id:hitter,year:2026,day:22}}
  const box={a:0,b:1,runs:[4,2],innings:[[1,0,0,3],[0,2,0]],players:[
    [hitter,0,4,3,2,4,0,0,0,1,0,2,0],[pitcher,1,0,0,0,0,18,2,9,1,0,0,7]
  ],hits:[[hitter,pitcher,4,4,0,.4,412]]}
  s.boxes=[[box]]
  s.news=[
    {day:21,year:2026,title:'Jordan hits five',detail:'Five-hit game.',club:0,player:hitter,kind:'Milestone'},
    {day:21,year:2026,title:'Jordan leads the daily highlights',detail:'Four hits and two home runs.',club:0,player:hitter,kind:'Around the league'}
  ]
  const before=seasonRecordBook(s,2026)
  assert.equal(before.leaders.batting.find(x=>x.key==='hits').leaders[0].id,hitter)
  assert.equal(before.leaders.pitching.find(x=>x.key==='strikeouts').leaders[0].id,pitcher)
  assert.equal(before.milestones.length,1)
  assert.equal(seasonGames(s,2026,0)[0].hits[0][6],412)
  assert.equal(seasonHighlights(s,2026)[0].player,hitter)

  assert.equal(nextYear(s),true)
  const archived=s.history.at(-1)
  assert.equal(archived.year,2026)
  assert.equal(archived.archiveVersion,1)
  assert.equal(archived.recordBook.records['Career hits'].amount,401)
  assert.equal(seasonRecordBook(s,2026).milestones[0].player,hitter)
  assert.equal(seasonGames(s,2026,0)[0].players[0][0],hitter)
  assert.equal(seasonHighlights(s,2026)[0].player,hitter)
  assert.equal(s.boxes.length,0)
  assert.deepEqual(seasonGames(s,2027),[])
  s.boxes.push([{a:2,b:3,runs:[1,0],innings:[[1],[0]],players:[],hits:[]}])
  assert.equal(seasonGames(s,2026,0)[0].runs[0],4)
})

test('legacy yearbooks without the new archive fields remain readable',()=>{
  const s=createWorld(44,2028)
  s.history.push({year:2027,lines:[],awards:[],winner:0})
  assert.equal(seasonRecordBook(s,2027),null)
  assert.deepEqual(seasonGames(s,2027),[])
  assert.deepEqual(seasonHighlights(s,2027),[])
})
