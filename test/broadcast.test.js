import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game} from '../src/game.js'
import {teams,makeRoster} from '../src/data/teams.js'
import {playerCall,playerName} from '../src/pa.js'
import {opening,liveCall,situation} from '../src/broadcast.js'
import {crowdLevel,contactPoint,deflection} from '../src/ball-contact.js'
import {leap} from '../src/plays.js'
import {introCard} from '../src/pregame.js'
import {rival,interview} from '../src/showcase.js'
import {newSeason,teamFor,parseSeason} from '../src/franchise-engine.js'
const opts={away:teams[1],home:teams[45],user:0,innings:3,level:0,time:0}
const game=(o={})=>new Game({...opts,...o},()=>{})
const dt=1/120,keys=new Set()
test('every matchup gets the correct visit, club and park recordings without roster data',()=>{
  const keys=new Set()
  for(const home of teams){
    const away=teams.find(t=>t.id===rival(home.id))
    assert.equal(rival(away.id),home.id)
    const list=opening({...opts,home,away},0,true).flatMap(r=>r[1])
    for(const k of [home.index,away.index])assert.ok(list.includes('matchup-'+k))
    assert.ok(list.includes('venues-'+home.index))
    for(const id of list)keys.add(id)
  }
  keys.add('matchup-50')
  for(let i=9;i<40;i++)keys.add('calls-'+i)
  for(let i=0;i<=28;i++)keys.add('pregame-'+i)
  for(const key of keys){
    const bytes=readFileSync('public/sounds/broadcast/'+key+'.wav')
    assert.equal(bytes.toString('ascii',0,4),'RIFF')
    assert.ok(bytes.length>10000,key)
  }
})
test('all league names use recordings and unrecognized custom names never become URLs',()=>{
  for(const team of teams)for(const person of makeRoster(team.rosterSeed,16)){
    const keys=playerName(person)
    assert.equal(keys.length,2)
    for(const key of keys)assert.equal(readFileSync('public/sounds/broadcast/'+key+'.wav').toString('ascii',0,4),'RIFF')
  }
  assert.deepEqual(playerCall({name:'Unknown Player'},'batter'),['lead-11'])
  const g=game(),list=opening(opts,0,false,0,g)
  assert.equal(list[0][0],0)
  assert.deepEqual(list[3][1],playerCall(g.hitter,'cage'))
  assert.deepEqual(list[5][1],playerCall(g.pitcher,'starter'))
})
test('the opening follows one hitter and the winning player gets a complete field interview',()=>{
  const g=game()
  for(const chapter of [7,8])assert.equal(introCard(g,chapter)[2],g.hitter.name)
  g.score[1].runs=2
  const star=g.teams[1].roster[2]
  g.stat(star).hr=2
  const scene=interview(g)
  assert.equal(scene.player,star)
  assert.equal(scene.lines[1][1],'field-0')
  for(const [i,[start,key]] of scene.lines.entries()){
    const bytes=readFileSync('public/sounds/broadcast/'+key+'.wav')
    assert.ok(start+(bytes.length-44)/48000<(scene.lines[i+1]?.[0]??scene.duration))
  }
})
test('ten-out derby keeps the same hitter, ignores takes and has no live defense or runners',()=>{
  const g=game({practice:'bat',derby:{club:1,slot:3}}),h=g.hitter
  g.deliver();g.contact();g.advance()
  assert.equal(g.challenge.outs,0)
  for(let i=0;i<15;i++){
    assert.equal(g.phase,'ready')
    assert.equal(g.hitter,h)
    g.deliver()
    g.ball=[0,1,0];g.swing={at:0}
    const hr=i%3===0
    g.startPlay(.15,hr?54:21,34,1)
    assert.deepEqual(g.play.runners,[])
    for(let k=0;k<1200&&g.active;k++)g.tick(dt,keys)
    assert.equal(g.phase,'result')
    assert.equal(!!g.play.homer,hr)
    assert.equal(g.play.holder,-1)
    assert.equal(g.play.throw,null)
    g.advance()
  }
  assert.equal(g.phase,'showcase')
  assert.equal(g.challenge.hr,5)
  assert.equal(g.challenge.outs,10)
  assert.deepEqual(g.runs,[0,0])
})
test('early check cancels the swing and direct fielding keys skip any meter',()=>{
  const g=game()
  g.deliver();g.age=g.pitch.wind+g.pitch.travel-.18;g.input(' ');g.input('c')
  assert.equal(g.swing,null)
  assert.equal(g.appeal,'Held up')
  g.opts.user=1;g.ball=[0,1,0];g.startPlay(.1,44,29,.92)
  g.input('j');assert.ok(leap(.38,g.play.jump)>.99)
  g.input('g');g.input('2')
  assert.equal(g.play.meterAt,undefined)
  assert.equal(g.play.queue,2)
})
test('the posed batter decides the contact and the ball moves off the batter',()=>{
  const g=game()
  g.deliver()
  g.pitch.x=g.hitter.bats==='L'?3:-3
  g.bodyTrace=()=>null
  assert.equal(contactPoint(g),null)
  const point=[g.pitch.x*.284,1,-.16]
  g.bodyTrace=()=>point;g.contact()
  assert.equal(g.msg,'Hit by pitch')
  assert.deepEqual(g.impact,point)
  assert.equal(g.on[0],g.hitter)
  assert.deepEqual(deflection(point,0),point)
  assert.ok(Math.abs(deflection(point,.2)[0])<Math.abs(point[0]))
})
test('booth and crowd react to a walk-off and the music ducks the stadium',()=>{
  const g=game()
  g.half=1;g.inning=3;g.prepare()
  const base=crowdLevel(g,0)
  assert.ok(crowdLevel(g,0,true)<base)
  g.ball=[0,1,0];g.startPlay(.04,52,32,1)
  assert.ok(liveCall(g))
  for(let i=0;i<1100&&g.active;i++)g.tick(dt,keys)
  assert.ok(g.walkoff)
  assert.deepEqual(situation(g),[16,'calls-27'])
  assert.ok(crowdLevel(g,0)>base)
})
test('retiring a number persists in the club and validates saves',()=>{
  const s=newSeason(1),number=teamFor(s,1).roster[0].number
  s.retired=[number]
  const saved=parseSeason(JSON.stringify(s))
  assert.ok(saved)
  assert.ok(!teamFor(saved,1).roster.some(p=>p.number===number))
  s.retired=[-1];assert.equal(parseSeason(JSON.stringify(s)),null)
})
