import test from 'node:test'
import assert from 'node:assert/strict'
import {pitchingBook,enterPitcher,leadChange,pitchingDecisions} from '../src/pitching-decisions.js'
import {newStatLine} from '../src/franchise-stats.js'
import {createWorld,advanceDay} from '../src/universe-engine.js'

const lines=(...entries)=>new Map(entries.map(([id,outs,ra=0])=>[id,{...newStatLine(),outs,ra}]))

test('a late lead credits the pitcher of record and a separate closer',()=>{
  const book=pitchingBook()
  enterPitcher(book,0,1,[0,0])
  enterPitcher(book,1,2,[0,0])
  leadChange(book,1,null,2)
  enterPitcher(book,0,3,[1,1],[],8)
  enterPitcher(book,1,4,[1,1],[],9)
  leadChange(book,0,null,9)
  enterPitcher(book,0,5,[4,1],[],9)
  const stats=lines([1,21],[2,24],[3,3],[4,3],[5,3])
  assert.deepEqual(pitchingDecisions(book,stats,0),{win:3,loss:4,save:5})
})

test('a walkoff charges an inherited runner to the original pitcher, even after two changes',()=>{
  const book=pitchingBook(),runner={id:17}
  enterPitcher(book,1,9,[0,0])
  enterPitcher(book,0,8,[0,0])
  enterPitcher(book,0,7,[2,2],[runner],9)
  enterPitcher(book,0,6,[2,2],[null,runner],9)
  leadChange(book,1,runner,9)
  assert.deepEqual(pitchingDecisions(book,lines([9,27],[8,24],[7,1],[6,0]),1),
    {win:9,loss:8,save:null})
})

test('a short start awards an effective reliever the win and a blowout does not earn a one-inning save',()=>{
  const book=pitchingBook()
  enterPitcher(book,1,1,[0,0])
  leadChange(book,0,null,1)
  enterPitcher(book,0,2,[1,0])
  enterPitcher(book,0,3,[5,0],[],5)
  enterPitcher(book,0,4,[5,0],[],9)
  assert.deepEqual(pitchingDecisions(book,lines([1,27],[2,12],[3,12],[4,3]),0),
    {win:3,loss:1,save:null})
})

test('Universe stores decisions with pitcher lines and credits saves to season and career stats',()=>{
  const s=createWorld(232)
  for(let i=0;i<4;i++)advanceDay(s)
  let saves=0
  for(const day of s.boxes)for(const game of day){
    const rows=game.players.filter(r=>r[15])
    assert.equal(rows.filter(r=>r[15]==='W').length,1)
    assert.equal(rows.filter(r=>r[15]==='L').length,1)
    for(const [uid] of rows.filter(r=>r[15]==='SV')){
      assert.ok(s.lines[uid].sv>=1&&s.career[uid].sv>=1)
      saves++
    }
  }
  assert.ok(saves>0)
})
