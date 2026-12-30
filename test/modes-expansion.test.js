import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {createWorld,fixtures,advanceDay,lineup,rehab,runMatch} from '../src/universe-engine.js'
import {careerLeaders,trainingDay,assign,upgrade,credits,broadcastNotes} from '../src/development.js'
import {Replay} from '../src/replay.js'
import {newPath,pathGame,creditPath} from '../src/events.js'
import {parkDesign} from '../src/park-file.js'
import {turfCuts} from '../src/turf.js'
import {schedule,finishFixture,seasonTable} from '../server/seasons.js'

test('affiliate result replaces only its own game and division',()=>{
  for(const division of [1,2]){
    const s=createWorld(543+division)
    const [a,b]=fixtures(s)[0]
    const match=runMatch(s,a,b,division)
    const game=new Game({home:lineup(s,b,division),away:lineup(s,a,division),innings:7,universe:'slot',watching:true,level:1,user:0},()=>{})
    assert.equal(game.teams[1].roster[0].uid,s.clubs[b][division][0])
    assert.ok(game.autoPitch&&game.autoBat&&game.autoField)
    const result={...match,a,b,division,runs:[22,19]}
    advanceDay(s,result)
    assert.deepEqual(s.minor[0][0][division+1],[22,19])
    assert.equal(s.table[division][a].rf,22)
    assert.ok(s.table.every(board=>board.every(t=>t.w+t.l===1)))
    assert.equal(s.farm[match.teams[0].roster[0].uid].g,1)
    assert.throws(()=>advanceDay(s,result))
  }
})

test('facility budgets refresh, transfers void training and rehab cannot stack',()=>{
  const s=createWorld(2),id=s.clubs[0][2][0],p=s.people[id]
  for(const key of ['contact','medical','medical'])assert.ok(upgrade(s,0,key))
  assert.equal(credits(s,0),0)
  assert.equal(upgrade(s,0,'speed'),false)
  assert.ok(assign(s,0,id,'contact'))
  const old=p.contact
  trainingDay(s,()=>0)
  assert.equal(p.contact,old+1)
  p.club=1
  trainingDay(s,()=>0)
  assert.equal(p.contact,old+1)
  s.year++;assert.equal(credits(s,0),3)
  const veteran=s.people[s.clubs[0][0][0]]
  veteran.injury=12
  assert.ok(rehab(s,0,veteran.uid,'fast'))
  assert.equal(veteran.injury,6)
  assert.equal(rehab(s,0,veteran.uid),false)
})

test('career rates are weighted and broadcast milestones use the current club',()=>{
  const s=createWorld(52),id=s.clubs[0][0][0]
  s.history.push({year:s.year-1,lines:[[id,1,{h:280,ab:800}]]})
  s.lines[id]={h:20,ab:200}
  assert.equal(careerLeaders(s,'avg')[0].score,.3)
  s.career[id]={h:399}
  assert.match(broadcastNotes(s,0,1)[id],/400 career hits/)
})

test('role goals grant credit once per game',()=>{
  const c=newPath(1,'pitch',9)
  c.goal=0
  const opts=pathGame(c)
  const g={opts,stats:new Map([[opts.mode.star,{so:2,outs:3}]]),runs:[0,1]}
  creditPath(c,g)
  assert.equal(c.trust,1)
  assert.equal(c.xp,21)
  assert.equal(creditPath(c,g),'')
  assert.equal(c.chapters.length,1)
})

test('park exports strip unrelated private data and reject unsafe features',()=>{
  const d={team:0,name:'Field',seats:'#246712',height:9,distances:[315,365,404,365,315],items:[],cut:turfCuts[0],roster:[{}]}
  assert.ok(!('roster' in parkDesign(d,[])))
  d.items=[{type:'paint',label:'42',scale:1,x:0,z:-70}]
  assert.equal(parkDesign(d,['paint']).items[0].label,'42')
  d.items[0].z=-3000
  assert.throws(()=>parkDesign(d,['paint']))
})

test('defensive shading stays legal and gusts affect live carry',()=>{
  const make=weather=>new Game({home:teams[0],away:teams[1],user:1,innings:3,level:1,weather},()=>{})
  const g=make('gusts'),still=make('clear')
  g.prepare()
  assert.ok(g.setDefense(4,{6:[999,-999]}))
  assert.deepEqual(g.shading[6],[9,-9])
  for(const game of [g,still]){
    game.time=13;game.ball=[0,1,0];game.startPlay(0,37,27,.92)
  }
  assert.notEqual(g.play.flight(g.play.air),still.play.flight(still.play.air))
  assert.equal(g.setDefense(3),false)
})

test('A/B loops wrap, reset and never bleed into the next clip',()=>{
  const r=new Replay(),clip={duration:3,frames:[{phase:'ready',time:0}]}
  r.start(clip);r.seek(.5);r.markLoop();r.seek(1);r.markLoop()
  r.advance(1);assert.equal(r.time,.5)
  r.markLoop();assert.equal(r.loopEnd,null)
  r.markLoop();r.start(clip);assert.equal(r.loopStart,null)
})

test('each private season plays both sites, counts forfeits and crowns one champion',()=>{
  for(let n=2;n<=8;n++){
    const s={games:schedule(n),members:Array.from({length:n},(_,id)=>({id}))}
    assert.equal(new Set(s.games.map(g=>g.a+'-'+g.b)).size,n*(n-1))
    for(let i=0;i<n*(n-1);i++){
      assert.ok(finishFixture(s,i,0,[2,1],i?'Final':'Forfeit'))
      assert.equal(finishFixture(s,i,1,[2,3]),false)
    }
    assert.equal(seasonTable(s)[0].w,n-1)
    const final=s.games.at(-1)
    assert.ok(final.final)
    finishFixture(s,s.games.length-1,1,[0,1],'Final')
    assert.equal(s.champion,final.b)
  }
})
