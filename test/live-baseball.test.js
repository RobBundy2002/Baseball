import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,runnerPosition} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {bases} from '../src/ground.js'
import {ballRadius,skipHeight,rollDistance} from '../src/fielding.js'
import {Replay} from '../src/replay.js'
import {roundBases} from '../src/celebration.js'
import {celebrationStart,finishHero,plateTime,hasFinish,visibleRuns,runThroughFirst} from '../src/finish.js'
import {runnerToWatch,runnerShot} from '../src/runner-camera.js'
import {rates} from '../src/franchise-stats.js'
import {restore,snapshot} from '../src/checkpoint.js'

const game=(user=0,half=0)=>{
  const g=new Game({away:teams[1],home:teams[46],user,innings:1,level:0},()=>{})
  g.half=half;g.prepare()
  return g
}
const dt=1/120,none=new Set(),hold=new Set(['w'])
function start(g,a=-.21,speed=45,angle=11){
  g.ball=[0,1,0];g.startPlay(a,speed,angle,.96);g.play.checked=true
  return g.play
}
function finish(g,replay){
  for(let i=0;i<3000&&g.active;i++){g.tick(dt,none);replay?.record(g)}
  assert.equal(g.phase,'result')
}

test('a taken pitch can hit either side of the box and advances forced runners only',()=>{
  for(const side of ['R','L']){
    const g=game(1)
    const hitter=g.hitter
    hitter.bats=side
    g.on[2]=g.offense.roster[2]
    g.aimAt(side==='R'?-2.9:2.9,0);g.deliver()
    while(g.phase==='delivery')g.tick(dt,none)
    assert.equal(g.msg,'Hit by pitch')
    assert.deepEqual(g.on,[hitter,null,g.offense.roster[2]])
    assert.equal(g.stat(hitter).ab,0)
    assert.equal(g.stat(hitter).bb,0)
    assert.equal(g.stat(hitter).hbp,1)
    assert.equal(g.stat(g.pitcher).hb,1)
    assert.equal(rates(g.stat(hitter)).obp,1)
    g.advance();g.deliver()
    Object.assign(g.pitch,{x:g.hitter.bats==='R'?2:-2,y:0})
    assert.equal(g.hitsBatter(),false)
  }
})

test('walk and hit by pitch with bases loaded trigger the correct walk-off',()=>{
  for(const hit of [true,false]){
    const g=game(0,1)
    g.on=g.offense.roster.slice(1,4);const runner=g.on[2]
    g.balls=3;g.deliver()
    Object.assign(g.pitch,{x:(hit?2.8:1.34)*(g.hitter.bats==='R'?-1:1),y:0})
    g.contact()
    assert.equal(g.msg,hit?'Hit by pitch':'Walk')
    assert.equal(g.winningRunner,runner);assert.ok(g.walkoff&&hasFinish(g))
    assert.equal(g.stat(g.hitter).rbi,1)
    assert.equal(g.stat(runner).r,1)
    g.advance();assert.equal(g.phase,'final')
  }
})

test('skips decay to turf and the ball comes completely to rest',()=>{
  const y=t=>skipHeight(t,4)
  assert.ok(y(.4)>y(1)&&y(1)>y(1.28))
  assert.equal(y(3),ballRadius)
  assert.equal(rollDistance(15,27),rollDistance(45,27))
  assert.ok(rollDistance(2,23)-rollDistance(1,23)<rollDistance(1,23))
})

test('a return from the outfield stays live through the cutoff even with runners stopped',()=>{
  const g=game(1)
  const p=start(g)
  const r=p.runners[0]
  Object.assign(r,{pos:1,goal:1,forced:false})
  g.fielders[7]=[0,-95];g.possess(7)
  for(let i=0;i<120;i++)g.tick(dt,none)
  assert.ok(g.active&&g.needsReturn())
  finish(g)
  assert.ok(p.touches.length>=2)
  assert.deepEqual(g.fielders[p.holder],bases[2])
})

test('the second baseman intercepts a hard grounder before covering the base',()=>{
  const g=game(),p=start(g,.31,42,1)
  assert.equal(p.selected,3)
  finish(g)
  assert.equal(p.touches[0],3)
  assert.equal(g.outs,1)
})

test('holding through first rounds it, releasing before first stops there, and taps do not stack',()=>{
  for(const through of [true,false]){
    const g=game(),p=start(g),r=p.runners[0]
    g.input('w')
    while(g.active&&r.pos<.86)g.tick(dt,hold)
    for(let frames=0;frames<88;frames++)g.tick(dt,through?hold:none)
    if(through)assert.ok(r.pos>1)
    else{
      assert.equal(r.pos,1)
      g.input('w');g.input('w');g.tick(dt,none)
      assert.equal(r.goal,2)
    }
    finish(g)
    assert.ok(r.pos<=2)
  }
})

test('a defender in tagging range can get a reversing runner even on a direction change',()=>{
  const g=game(),p=start(g),r=p.runners[0]
  Object.assign(r,{pos:1.43,goal:2,velocity:.32,forced:false})
  g.fielders[5]=runnerPosition(r.pos)
  g.possess(5);p.holdTime=.36
  g.input('a');g.input('w');g.tick(dt,none)
  assert.ok(r.out&&p.ruling.tag)
})

test('the camera follows a selected runner, supports the wide view and tracks a tag-up',()=>{
  const g=game()
  g.on[2]=g.offense.roster[4]
  const p=start(g,0,41,30)
  assert.equal(runnerToWatch(g),p.runners[1])
  g.input('q');assert.equal(runnerToWatch(g),p.runners[0])
  const shot=runnerShot(g,runnerToWatch(g),null,dt,1.65)
  assert.ok(shot.camera.toArray().every(Number.isFinite))
  g.input('f');assert.equal(runnerToWatch(g),null)
  g.input('f')
  while(!p.caught&&g.active)g.tick(dt,none)
  assert.equal(runnerToWatch(g),p.runners[0])
  finish(g)
})

test('a walk-off sacrifice fly follows the retired batter off the first-base line',()=>{
  const g=game(0,1)
  g.on[2]=g.offense.roster[4]
  const hitter=g.hitter
  start(g,0,41,30);finish(g)
  assert.equal(g.msg,'Sacrifice fly')
  assert.equal(g.stat(hitter).sf,1)
  assert.equal(g.stat(hitter).ab,0)
  assert.ok(g.walkoff&&hasFinish(g))
  assert.equal(finishHero(g),hitter)
  const [x,z]=celebrationStart(g)
  assert.ok(x>15&&z< -8)
})

test('home-run trot passes every bag and the broadcast credits home on contact with the plate',()=>{
  for(let i=0;i<=4;i++){
    const pos=roundBases(i)
    assert.deepEqual([pos.x,pos.z],bases[i])
  }
  const g=game(1,1),replay=new Replay()
  g.deliver();replay.record(g);start(g,-.62,51,34);finish(g,replay)
  assert.equal(replay.saved.arc.points.length,81)
  assert.ok(replay.saved.arc.points.flat().every(Number.isFinite))
  assert.ok(g.walkoff)
  g.age=plateTime(g)-dt
  assert.deepEqual(visibleRuns(g),[0,0])
  g.tick(2*dt,none)
  assert.deepEqual(visibleRuns(g),[0,1])
  const back=restore(snapshot(g),()=>{})
  assert.ok(hasFinish(back));back.input(' ')
  assert.equal(back.phase,'final')
})

test('an inside-the-park homer celebrates at home without a second lap or extra scoring',()=>{
  for(const half of [0,1]){
    const g=game(half,half),p=start(g)
    Object.assign(p.runners[0],{pos:4,scored:true,goal:4,forced:false})
    p.runs=1;g.endPlay()
    assert.ok(p.insideHomer&&hasFinish(g)&&!p.homer)
    assert.equal(g.walkoff,half===1)
    assert.deepEqual(celebrationStart(g),[0,0])
    assert.equal(g.runs[half],1)
    assert.equal(g.stat(g.hitter).hr,1)
  }
})


test('varying direction just before the relay cannot bait a trailing fielder into a free homer',()=>{
  for(let i=0;i<180;i++){
    const g=new Game({home:teams[i%50],away:teams[(i+13)%50],user:0,level:i%3,innings:3},()=>{})
    const p=start(g),r=p.runners[0]
    let dir='w'
    g.input(dir)
    while(g.active&&g.age<23){
      const th=p.throw
      if(r.pos>1&&i%4!==0){
        const next=th&&th.duration-th.elapsed<.09*(i%8+1)&&th.base>r.pos?'a':'w'
        if(dir!==next){g.input(next);dir=next}
      }
      g.tick(dt,dir==='w'?hold:none)
    }
    assert.ok(!g.active&&!r.scored,'Unresolved rundown or free homer in scenario '+i)
  }
})

test('first-base turn maintains the stride without ordering a double',()=>{
  const g=game(),p=start(g),r=p.runners.at(-1)
  r.pos=.998;r.velocity=r.rate;r.meters=r.pos*27.432
  for(let i=0;i<5;i++)g.tick(dt,none)
  assert.equal(r.pos,1)
  assert.ok(r.firstStride.speed>5)
  assert.equal(r.goal,1)
  for(let i=0;i<30;i++)g.tick(dt,none)
  assert.equal(r.pos,1)
  g.liveInput('w')
  let meters=runThroughFirst(r,g.age).meters
  assert.ok(meters>27.432)
  for(let i=0;i<120;i++){
    g.tick(dt,hold)
    const next=runThroughFirst(r,g.age)?.meters??r.meters
    assert.ok(next>=meters&&next-meters<.14,'continuous stride when leaving the turn')
    meters=next
  }
  assert.ok(r.pos>1.19)
})

test('a sliced foul stays visible in flight and never adds a third strike',()=>{
  for(const strikes of [0,2]){
    const g=game(),p=start(g,1.7,23,30)
    g.strikes=strikes;p.deadFoul='Foul ball'
    for(let i=0;i<24;i++)g.tick(dt,none)
    assert.ok(g.active&&g.ball[0]>2)
    finish(g)
    assert.equal(g.strikes,Math.min(2,strikes+1))
    assert.equal(g.outs,0)
  }
})

test('beating a throw at first carries the batter straight through the bag',()=>{
  const g=game(),p=start(g),r=p.runners[0]
  r.pos=.999;r.velocity=r.rate;r.meters=r.pos*27.432
  p.ground=true
  g.possess(5)
  g.throwTo(1)
  p.throw.elapsed=p.throw.duration-.03
  g.tick(dt,none)
  assert.equal(r.pos,1)
  assert.ok(r.firstStride.straight)
  for(const time of [.05,.18,.3,.67,1.1]){
    const step=runThroughFirst(r,r.firstStride.at+time)
    const dx=step.position[0]-bases[1][0],dz=step.position[1]-bases[1][1]
    assert.ok(dx>0&&dz<0&&step.turn<=0)
    if(time<.3)assert.ok(Math.abs(dx+dz)<1e-6)
  }
  assert.equal(runThroughFirst(r,r.firstStride.at+4.31),null)
  assert.equal(r.goal,1)
})
