import test from 'node:test'
import assert from 'node:assert/strict'
import {createWorld,advanceDay,runMatch} from '../src/universe-engine.js'
import {recordFinish} from '../src/film-recording.js'
import {prepareFilmPlay} from '../src/story-play.js'
import {commentary} from '../src/story-voice.js'
import {priorRead} from '../src/broadcast.js'
import {cupGames,gameScenes,seriesFilm,honorFilm,ringFilm} from '../src/league-stories.js'

function fixture(){
  const s=createWorld(19,2031)
  advanceDay(s)
  const g=s.boxes[0][0]
  const [batter,runner]=s.clubs[g.b][0],pitcher=s.clubs[g.a][0][9]
  const lastPlay={type:'Single',inning:9,side:1,batter,runner,pitcher}
  const game={...g,walkoff:true,decisive:lastPlay,lastPlay,hits:[[batter,pitcher,1,9,1,0,156]],runs:[2,3],
    innings:[[2,0,0,0,0,0,0,0,0],[2,0,0,0,0,0,0,0,1]]}
  const clinch={...game,walkoff:false,runs:[5,1],decisive:null,hits:[],lastPlay:{...lastPlay,type:'Strikeout'}}
  const report={year:2031,winner:g.a,champions:s.clubs[g.a][0],boxes:[[game],[clinch]],rounds:[[{results:[[g.a,g.b,2,3,0],[g.a,g.b,5,1,1]]}]]}
  return {s,game,report,shot:{game,people:s.people,angle:0,feet:156,walkoff:true,...lastPlay}}
}
test('a walk-off before the title game has a film and never awards a championship',()=>{
  const {s,report}=fixture()
  const rows=cupGames(s,report)
  assert.equal(rows.length,2)
  assert.equal(rows[0].walkoff,true)
  assert.equal(rows[0].final,false)
  assert.equal(rows[1].walkoff,false)
  const [early]=gameScenes(s,rows[0])
  assert.ok(early.shot.walkoff&&!early.shot.final)
  assert.equal(seriesFilm(s,report).filter(scene=>scene.shot?.final).length,1)
  assert.equal(ringFilm(s,report)[0].team,report.winner)
  const player=s.people[report.champions[0]]
  player.retired=2035;player.inducted=2040
  s.history=[report]
  assert.equal(honorFilm(s,player.uid,'induction').at(-1).speech,true)
  assert.equal(honorFilm(s,player.uid,'retirement')[0].year,2035)
})
test('reconstructed hits land safely, continue through the bag and preserve the winning run',()=>{
  const {shot}=fixture()
  for(const [type,base] of [['Single',1],['Double',2],['Triple',3],['Home run',4],['Sacrifice fly',0]]){
    const result=prepareFilmPlay({...shot,type,feet:base===4?434:165})
    assert.ok(result,type)
    const {frames}=result.replay.saved
    const play=frames.at(-1).play
    if(base===4)assert.ok(play.homer)
    else if(!base)assert.ok(play.caught&&play.runs)
    else {
      assert.ok(!play.caught&&play.ground&&play.runs)
      assert.ok(play.runners.at(-1).pos>=base)
      assert.ok(!frames.some(f=>f.play?.caught))
    }
  }
})
test('victory is a separate post-play cue and distances are never spelled out in play audio',()=>{
  const {shot}=fixture()
  for(const final of [true,false])for(const walkoff of [true,false]){
    const [script]=commentary([{shot:{...shot,walkoff,final,type:'Home run',banner:{team:shot.game.b}},trace:[12,434]}])
    const live=[...script.calls,...script.contact]
    assert.ok(!live.some(key=>['story-530','story-541','diamondLive-4','story-492','story-562'].includes(key)))
    assert.ok(!live.some(k=>/^story-4(4[4-9]|[56][0-9]|7[0-3])$/.test(k)))
    if(final||walkoff)assert.ok(script.victory.length)
  }
})
test('a saved championship pitch replays its actual fielders and runner with no roster payload',()=>{
  const {shot}=fixture()
  const {replay}=prepareFilmPlay(shot)
  const last=replay.saved.frames.at(-1)
  assert.ok(replay.saved.deciding)
  const game={...shot.game,runs:last.score.map(row=>row.runs)}
  game.recording=recordFinish(replay.saved,game)
  assert.ok(game.recording)
  assert.ok(!game.recording.includes('"roster":'))
  const copy=prepareFilmPlay({...shot,game,final:true})
  assert.equal(copy.recorded,true)
  const finish=copy.replay.advance(replay.saved.duration+.02)
  assert.deepEqual(finish.fielders,last.fielders)
  assert.equal(finish.hitter.uid,shot.batter)
  assert.equal(finish.play.runners.at(-1).player.uid,shot.batter)
  assert.deepEqual(finish.runs,game.runs)
})
test('compact simulation cards give the same outcomes without mutating full profiles',()=>{
  const s=createWorld(73,2030)
  for(const level of [0,1,2]){
    const left={...s},right={...s}
    const full=runMatch(left,2,8,level)
    const fast=runMatch(right,2,8,level,undefined,true)
    assert.deepEqual(fast.runs,full.runs)
    assert.deepEqual(fast.stats,full.stats)
    assert.deepEqual(fast.hits,full.hits)
    assert.equal(left.seed,right.seed)
  }
})
test('previous plate appearance calls follow the current batter and the latest result',()=>{
  const hitter={id:'lead'}
  const g={hitter,half:1,inning:4,stat:()=>({ab:1,h:1}),atBats:[
    {id:'lead',half:0,what:'Strikeout'},{id:'pinch',half:1,what:'Fly out'},
    {id:'lead',half:1,what:'Double'},{id:'lead',half:1,what:'Walk'}]}
  assert.equal(priorRead(g),'prior-2')
  g.hitter={id:'other'}
  assert.equal(priorRead(g),undefined)
})
test('an archived inning cannot turn into a walk-off just because the home club already leads',()=>{
  const {shot}=fixture()
  const scenario={...shot,game:{...shot.game,innings:[[1,0,0,0,0,0,0,0,0],[5,0,0,0,0,0,0,0]]},walkoff:false,type:'Fly out',out:true}
  const match=prepareFilmPlay(scenario)
  assert.ok(match?.replay.saved.frames.at(-1).play.caught)
})
