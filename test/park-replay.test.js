import {cityView,cityModel} from '../src/city.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {teams} from '../src/data/teams.js'
import {horizon,panorama,landscape} from '../src/park-horizon.js'
import {turfCut} from '../src/turf.js'
import {Game} from '../src/game.js'
import {Replay} from '../src/replay.js'

test('each park has a landmark pair, region, turf cut and finite geometry',()=>{
  assert.equal(new Set(teams.map(t=>panorama(t).left+'/'+panorama(t).right)).size,50)
  assert.equal(new Set(teams.map(turfCut)).size,21)
  for(const team of teams){
    const terrain=landscape(team)
    assert.ok(terrain.region)
    if(team.id==='VA'){
      assert.equal(team.city,'Charlottesville')
      assert.equal(panorama(team).left,'rotunda')
      assert.ok(!terrain.alpine&&terrain.relief<=30)
    }
    const check=(_, ...args)=>assert.ok(args.flat().length>=5&&args.flat().every(Number.isFinite),team.id)
    horizon(team,{box:check,beam:check,cylinder:check,put:(_,c,...args)=>check(c,...args),night:true,city:terrain.city})
  }
})
test('recent at-bats track outcomes once per plate appearance',()=>{
  const game=new Game({away:teams[1],home:teams[46],level:0,user:0,innings:3},()=>{})
  game.result('Ball','',false)
  game.result('Foul ball','',false)
  assert.equal(game.atBats.length,0)
  game.result('Walk','',true)
  game.advance()
  game.result('Called strike','',false)
  game.result('Strikeout','',true)
  assert.deepEqual(game.atBats.map(row=>row.what),['Strikeout','Walk'])
  assert.notEqual(game.atBats[0].id,game.atBats[1].id)
})
test('replay playback rate, seeking to an earlier frame and paused end hold',()=>{
  const game=new Game({away:teams[1],home:teams[46],level:0,user:0,innings:3},()=>{})
  const r=new Replay()
  game.deliver();Object.assign(game.pitch,{x:0,y:0})
  while(game.phase==='delivery'){r.record(game);game.tick(1/120,new Set())}
  r.record(game);r.start()
  r.speed=.5;r.advance(.5)
  assert.equal(r.time,.25)
  r.paused=true
  r.seek(r.saved.duration)
  assert.equal(r.advance(1).phase,'result')
  r.seek(.1)
  assert.equal(r.advance(1).phase,'delivery')
  assert.ok(r.discontinuity)
  assert.equal(r.time,.1)
})

test('replay stride distance continues across phase boundaries',()=>{
  const replay=new Replay()
  const clip={
    duration:1,
    frames:[
      {time:0,phase:'delivery',fielders:[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]]},
      {time:.2,phase:'live',fielders:[[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]]},
      {time:.4,phase:'live',fielders:[[0,0],[0,0],[2,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]]},
      {time:.6,phase:'result',fielders:[[0,0],[0,0],[2,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]]}
    ]
  }
  replay.start(clip)
  const first=replay.advance(.3)
  assert.ok(first.strides?.[2]?.meters>0)
  const end=replay.advance(.3)
  assert.ok(end.strides?.[2]?.meters>=first.strides?.[2]?.meters)
})

test('each city has a distinct tour site and finite geometry',()=>{
  const names=new Set()
  for(const team of teams){
    const site=cityView(team,121,1)
    names.add(site.name)
    let count=0
    const check=(_, ...args)=>{count++;assert.ok(args.flat().every(Number.isFinite),team.id)}
    cityModel(site,{box:check,beam:check,cylinder:check,put:(_,c,...args)=>check(c,...args),night:true})
    if(team.id==='VA')assert.equal(count,0)
    else assert.ok(count>5,team.id)
  }
  assert.equal(names.size,50)
})
