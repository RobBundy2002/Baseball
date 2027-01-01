import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {pressConference,weeklyShow,roadToCup} from '../src/league-network.js'
import {commentary} from '../src/story-voice.js'
import {matchupMemory,transactionNotes} from '../src/development.js'
import {leagueCutIn,leagueSlate,wire} from '../src/coverage.js'
import {modeledSpin,routeStudy,replayTools} from '../src/replay-tools.js'
import {plateOdds,oddsChart,probabilityLine} from '../src/game-panels.js'

test('live scores reveal only completed halves and never invent a second Cup game',()=>{
  const game={away:'AL',home:'AK',innings:[[1,2,0],[2,0,7]],runs:[3,9],series:'Game 2'}
  const g={opts:{leagueScores:[game],postseason:true},score:[{pitches:10},{pitches:12}],inning:2,half:0}
  assert.deepEqual(leagueSlate(g)[0].score,[1,2])
  assert.match(leagueCutIn(g),/AL 1  \/  AK 2/)
  assert.match(leagueCutIn(g),/Game 2/)
  assert.equal(wire(g).match(/AL /g).length,1)
  g.half=1
  assert.deepEqual(leagueSlate(g)[0].score,[3,2])
  g.inning=4;g.half=0
  assert.equal(leagueSlate(g)[0].final,true)
  assert.deepEqual(leagueSlate(g)[0].score,[3,9])
  g.opts.leagueScores=[]
  assert.equal(leagueCutIn(g),'')
  assert.equal(wire(g),'')
})

test('league commentary remembers a return to a former club and the right league result',()=>{
  const s={year:2033,people:[{club:1},{club:0},{club:1}],deals:[[12,0,1,0,1,[0,2],[1]]],
    boxes:[[{a:0,b:1,runs:[2,0]}],[{a:1,b:0,runs:[4,1]}]]}
  assert.match(transactionNotes(s,0,1)[2],/former club/)
  assert.equal(matchupMemory(s,0,1).winner,teams[1].id)
  assert.equal(matchupMemory(s,1,0).margin,3)
  assert.equal(matchupMemory(s,0,3),undefined)
  s.rounds=[[{high:1,low:0,results:[[1,0,4,1,1]]}]]
  s.boxes[1][0].players=[[2,0,4,2,1,2]]
  assert.match(transactionNotes(s,0,1)[2],/2 for 4.*1 HR/)
})

test('weekly editions respect the date boundary and the full run ends with a single championship celebration',()=>{
  const people=teams[1].roster.map((p,uid)=>({...p,uid,club:1}))
  const game={a:0,b:1,runs:[1,2],hits:[[1,9,1,9,1,5,140]],players:[[1,1,4,1,0,1],[9,0,0,0,0,0,21,1,8]],
    decisive:{inning:9,batter:1,pitcher:9,type:'Single',side:1,runner:2},walkoff:true}
  const early={a:0,b:1,runs:[3,0],players:[],hits:[]}
  const boxes=[[early],[],[],[],[],[],[],[game]]
  const rounds=[[{high:1,low:0,winner:1,results:[[0,1,3,0,0]]}],[],[],[{high:1,low:0,winner:1,results:[[0,1,1,2,7]]}]]
  const s={people,year:2032,champions:[1,2],winner:1,rounds,boxes}
  assert.ok(!weeklyShow(s,s,0).some(x=>x.shot?.final))
  assert.ok(weeklyShow(s,s,1).at(-1).shot.final)
  const film=roadToCup(s,s)
  assert.match(film[0].kicker,/Wild card/)
  assert.deepEqual(commentary(film)[0].calls,['story-548'])
  assert.equal(film.filter(x=>x.shot?.final).length,1)
  assert.equal(film.at(-1).shot.walkoff,true)
  assert.equal(film.at(-1).shot.runner,2)
  assert.equal(game.decisive.final,undefined)
})

test('defense study ends at first possession and excludes relays and non-plays',()=>{
  const frames=[0,.3,.6,1,2].map((time,i)=>({time,play:{holder:i>=3?7:-1,caught:i>=3},
    fielders:{7:[i===4?40:i*2,-85]}}))
  const clip={frames,pitch:{name:'Slider',side:1,mph:86,x:1,y:0,dx:.32,dy:.13}}
  const data=routeStudy(clip)
  assert.equal(data.efficiency,100)
  assert.equal(data.elapsed,1)
  assert.equal(data.reaction,.3)
  assert.equal(data.feet,20)
  assert.ok(data.chance>0&&data.chance<100)
  assert.match(replayTools(clip),/Fielding route/)
  assert.match(replayTools(clip),/2490 rpm/)
  assert.ok(modeledSpin({name:'Knuckleball',mph:71})<150)
  assert.equal(routeStudy({frames:[]}),undefined)
})

test('walk-off odds reach 100 and the postgame answers reflect the real winning hit',()=>{
  const p=teams[1].roster[0],line={h:2,ab:4,rbi:2}
  const g={opts:{innings:9},teams:[teams[0],teams[1]],players:[[],[p]],runs:[3,4],stat:()=>line,
    inning:9,half:1,walkoff:true,done:true,winBefore:39}
  const odds=plateOdds(g)
  assert.deepEqual(odds,[39,100])
  g.atBats=[{id:p.id,name:p.name,inning:'Bottom 9',half:1,runs:1,what:'Double',odds}]
  assert.match(probabilityLine(g),/39% → 100%/)
  assert.match(oddsChart(g),/100%/)
  const show=pressConference(g,{player:p})
  assert.match(show[0].text,/2 for 4/)
  assert.match(show[1].text,/Double/)
  assert.equal(show[2].title,teams[1].manager)
  assert.match(show[2].text,/One run came home/)
})
