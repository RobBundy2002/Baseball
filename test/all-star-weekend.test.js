import test from 'node:test'
import assert from 'node:assert/strict'
import {weekendGame,weekendPanel} from '../src/all-star-weekend.js'
import {createWorld,advanceDay} from '../src/universe-engine.js'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {weekendTarget} from '../src/showcase.js'
import {saveGame} from '../src/checkpoint.js'

const world=createWorld(244)
const host=teams.findIndex(t=>t.id==='VA')
const game=(event,user,entrant)=>new Game(weekendGame(world,event,user,host,entrant),()=>{})
test('Weekend unlocks after game 50 and uses real conference selections without advancing standings',()=>{
  assert.equal(weekendPanel(world,host),'')
  assert.throws(()=>game(0,1))
  while(world.day<50)advanceDay(world)
  const snapshot=JSON.stringify(world)
  for(const event of [0,1])for(const mode of [0,1,2]){
    const g=game(event,mode)
    assert.equal(g.opts.home.stadium,teams[host].stadium)
    assert.equal(g.opts.innings,3)
    assert.equal(g.opts.user,mode%2)
    assert.equal(g.opts.watching,mode===2)
    assert.equal(g.opts.level,world.difficulty??1)
    assert.equal(g.cage,false)
    assert.equal(saveGame(g),false)
    assert.deepEqual(g.teams.map(t=>t.roster.map(p=>p.uid)),world.stars[event?'future':'all'].teams)
    assert.equal(new Set(g.players.flat().map(p=>p.uid)).size,g.players.flat().length)
    g.hitter.name='Copy'
  }
  assert.equal(JSON.stringify(world),snapshot)
})
test('each Weekend finalist can bat against the other seven scores with normal Derby rules',()=>{
  for(const [i,[uid]] of world.stars.derby.entries()){
    const g=game(2,0,i)
    assert.equal(g.hitter.uid,uid)
    assert.ok(g.cage&&g.hitting)
    assert.equal(g.opts.weekend.scores.length,7)
    assert.equal(g.challenge.limit,10)
    for(let j=0;j<10;j++){
      g.swing={};g.result('Swing & miss','',false);g.advance()
    }
    assert.equal(g.phase,'showcase')
  }
})
test('the skills contest counts six swings, excludes takes, misses and fouls, and grades each target once',()=>{
  const g=game(3,0,4)
  g.result('Taken','',false);g.advance()
  assert.equal(g.challenge.n,0)
  for(let j=0;j<6;j++){
    g.swing={}
    const angle={Left:-.48,Center:.04,Right:.39}[weekendTarget(j)]
    g.play=j===0?null:{angle,foul:j===1}
    g.result('Contact','',false)
    g.advance()
  }
  assert.equal(g.challenge.points,4)
  assert.equal(g.phase,'showcase')
  assert.equal(world.day,50)
})
