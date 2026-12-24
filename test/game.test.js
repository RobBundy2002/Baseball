import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {teams, fence} from '../src/data/teams.js'
import {random} from '../src/ground.js'

const game=(user=0,innings=1,level=0,team=1)=>new Game(
  {away:teams[team],home:teams[(team+1)%50],user,innings,level},()=>{})
const keys=new Set([' '])
const dt=1/120

test('50 distinct state clubs with ten players and matching distances',()=>{
  for(const field of ['id','state','stadium','nickname','primary']){
    assert.equal(new Set(teams.map(t=>t[field])).size,50)
  }
  for(const t of teams){
    assert.equal(new Set(t.roster.map(p=>p.number)).size,10)
    assert.deepEqual([-1,0,1].map(a=>Math.round(fence(t,a*Math.PI/4)/.3048)),t.dims)
  }
})

test('taking four balls with the bases loaded advances just one run',()=>{
  const g=game()
  g.on=g.offense.roster.slice(1,4)
  const [batter,first,second]=[g.hitter,...g.on]
  for(let i=0;i<4;i++){
    g.deliver()
    Object.assign(g.pitch,{x:1.5,y:0})
    g.contact()
    g.advance()
  }
  assert.deepEqual(g.on,[batter,first,second])
  assert.deepEqual(g.runs,[1,0])
  assert.equal(g.balls,0)
})

test('a no-swing third strike ends a half with two outs',()=>{
  const g=game()
  g.strikes=2
  g.outs=2
  g.deliver()
  Object.assign(g.pitch,{x:.1,y:.1})
  g.contact()
  assert.equal(g.msg,'Strikeout')
  g.advance()
  assert.equal(g.phase,'change')
  g.input(' ')
  assert.equal(g.hitting,false)
  assert.equal(g.outs,0)
})

test('the user can queue a throw to first and beat a runner',()=>{
  const g=game(1)
  g.ball=[0,1,0]
  g.startPlay(.25,21,-5,.3)
  g.input('1')
  for(let i=0;i<1200&&g.active;i++)g.tick(dt,keys)
  assert.equal(g.outs,1)
  assert.equal(g.msg,'Force at 1B')
  assert.equal(g.score[0].hits,0)
})

test('a walk-off grand slam scores all four runners',()=>{
  const g=game(1)
  g.half=1
  g.prepare()
  g.on=g.offense.roster.slice(1,4)
  g.ball=[0,1,0]
  g.startPlay(-.72,51,34,1)
  for(let i=0;i<1200&&g.active;i++)g.tick(dt,keys)
  assert.equal(g.msg,'Grand slam!')
  assert.deepEqual(g.runs,[0,4])
  assert.equal(g.score[1].hits,1)
  g.advance()
  assert.equal(g.phase,'final')
})

test('a tie goes to extras and a leading home team skips its last at bat',()=>{
  const g=game()
  g.half=1
  g.outs=3
  g.advance()
  assert.equal(g.inning,2)
  assert.equal(g.half,0)
  g.score[1].runs=1
  g.outs=3
  g.advance()
  assert.equal(g.phase,'final')
})

test('seeded games finish from either side on all three difficulty levels',t=>{
  t.mock.method(Math,'random',random(271828))
  for(let n=0;n<12;n++){
    const g=game(n%2,n<2?9:1,n%3,n*4)
    const rng=random(100+n)
    let pitches=0
    while(g.phase!=='final'&&pitches<500){
      if(g.phase==='change')g.input(' ')
      assert.equal(g.phase,'ready')
      if(g.hitting){while(g.phase==='ready')g.tick(dt,keys)}
      else g.input(' ')
      if(g.phase==='meter'){
        while(g.meter<.72)g.tick(dt,keys)
        g.input(' ')
      }
      pitches++
      const swing=g.pitch.wind+g.pitch.travel-.176+(rng()-.5)*.45
      while(g.phase==='delivery'){
        if(g.hitting&&g.age>=swing&&!g.swing)g.input(' ')
        g.tick(dt,keys)
      }
      if(g.active){
        if(!g.hitting)g.input('1')
        else if(rng()>.6)g.input('w')
        while(g.active&&g.age<23)g.tick(dt,keys)
      }
      assert.equal(g.phase,'result')
      assert.ok(g.outs<=3)
      g.advance()
    }
    assert.equal(g.phase,'final')
    assert.notEqual(g.runs[0],g.runs[1])
    for(const side of g.score)assert.equal(side.byInning.reduce((a,b)=>a+b,0),side.runs)
  }
})
