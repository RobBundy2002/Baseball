import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {random,bases} from '../src/ground.js'
import {lanePoint,plateExit,readGrounder,releaseRead,runEstimate,outMomentum,slideTiming} from '../src/basepaths.js'
import {receiveStep} from '../src/defense.js'
import {tagAttempt} from '../src/tag.js'
import {runnerAdvice} from '../src/plays.js'

function grounder(user=1,first=true,outs=0){
  const g=new Game({away:teams[0],home:teams[1],user,level:0,time:1,innings:3},()=>{})
  g.outs=outs
  if(first)g.on[0]=g.offense.roster[1]
  g.ball=[0,1,0]
  g.startPlay(.13,22,-4,.92)
  return g
}
const dt=1/120,keys=new Set()

test('coverage stays within sprint speed and brakes when the throw allows',()=>{
  for(const seconds of [1,1.4]){
    let loc=[0,0],last=0
    for(let tick=0;tick<120*seconds;tick++){
      const next=receiveStep(loc,[8,0],8,seconds-tick*dt,dt)
      last=next[0]-loc[0]
      assert.ok(last>=0&&last<=8*dt+1e-8)
      loc=next
    }
    assert.deepEqual(loc,[8,0])
    if(seconds>1)assert.equal(last,0)
  }
})

test('retired runners finish their slide at their own pace without changing the ruling',()=>{
  const r={start:1,pos:1.89,out:true,outAt:1,velocity:.31,slide:{start:.95,duration:.43,style:'head'}}
  const coast=outMomentum(r,1+dt)
  assert.ok(coast.pos>r.pos&&coast.pos<=r.pos+r.velocity*dt)
  assert.equal(outMomentum(r,1.6).pos,2)
  assert.equal(r.pos,1.89)
  const ready=slideTiming(r.slide,1).ready
  assert.equal(slideTiming(r.slide,1.38).amount,1)
  assert.ok(slideTiming(r.slide,ready-.3).push>.99)
  assert.equal(slideTiming(r.slide,ready+.01).amount,0)
})

test('an advance after a headfirst slide waits for recovery',()=>{
  const g=grounder(0,false),p=g.play,r=p.runners[0]
  Object.assign(p,{ground:true,selected:7})
  Object.assign(r,{pos:2,min:2,goal:2,forced:false,velocity:0,slide:{base:2,style:'head',start:-.42,duration:.42,contact:0}})
  g.input('w')
  for(let i=0;i<60;i++)g.tick(dt,keys)
  assert.equal(r.pos,2)
  for(let i=0;i<44;i++)g.tick(dt,keys)
  assert.ok(r.pos>2)
  assert.equal(r.slide,null)
})

test('a requested turn uses both transfers and credits the pivot once',t=>{
  t.mock.method(Math,'random',random(731))
  const g=grounder(),p=g.play
  g.input('e')
  assert.equal(p.queue,2)
  for(let j=0;g.active&&j<1600;j++)g.tick(dt,keys)
  assert.equal(g.phase,'result')
  assert.deepEqual(p.log,['Force at 2B','Force at 1B'])
  assert.deepEqual(p.outTouches,[2,3])
  const pivot=g.stat(g.defender(p.touches[1]))
  assert.deepEqual([pivot.po,pivot.assists,pivot.dp],[1,1,1])
  assert.equal(g.score[0].hits,0)
})

test('manual throw and cancellation override a turn without recalling a live ball',()=>{
  const g=grounder(),p=g.play
  g.input('e');g.input('z')
  assert.equal(p.queue,0)
  g.input('e');g.input('3')
  assert.equal(p.queue,3)
  assert.equal(p.turnTwo,false)
  g.possess(5);g.throwTo(2)
  const th=p.throw
  assert.ok(th)
  g.input('e');g.input('z')
  assert.equal(p.throw,th)
  assert.equal(p.turnTwo,false)
  assert.equal(grounder(1,false).canTurnTwo,false)
  assert.equal(grounder(1,true,2).canTurnTwo,false)
})

test('backup charges a slow roller without blocking the runner to second',t=>{
  t.mock.method(Math,'random',random(731))
  const g=grounder(),p=g.play
  g.input('e')
  const move=new Set(['w'])
  for(let i=0;i<1600&&g.active;i++)g.tick(dt,i<445?move:keys)
  assert.equal(g.phase,'result')
  assert.ok(!p.log.some(line=>line.includes('Obstruction')))
  assert.ok(p.touches.length>0)
})

test('rapid field switches can reach all three best routes',()=>{
  const g=grounder(),order=[g.play.selected]
  for(let i=0;i<3;i++){g.input('q');order.push(g.play.selected)}
  assert.equal(new Set(order).size,3)
  assert.equal(order[3],order[0])
})

test('rounded base paths pass through the bag, and tag targets follow the same curve',()=>{
  for(let bag=1;bag<4;bag++){
    const r={start:0,pos:bag,velocity:.3,goal:4}
    assert.deepEqual(lanePoint(r),bases[bag])
    r.pos=bag+.05
    const point=lanePoint(r)
    const tag=tagAttempt({holder:0,pickup:{at:0}},[point],r,1)
    assert.deepEqual(tag.target,point)
    assert.equal(tag.touch,true)
  }
})

test('a runner decelerates past home and leaves the field after scoring',()=>{
  const r={scored:true,scoredAt:1,crossSpeed:8,meters:70}
  const a=plateExit(r,1),b=plateExit(r,1.42),c=plateExit(r,2.2)
  assert.ok(a.pace>b.pace&&b.pace>c.pace)
  assert.ok(a.meters<b.meters&&b.meters<c.meters)
  assert.equal(plateExit(r,4),null)
})

test('an unforced runner freezes on an infield grounder until it gets through',()=>{
  const g=grounder(0,false),p=g.play
  Object.assign(p,{selected:5,ground:true,pos:g.fielders[5]})
  const r={start:3,pos:3.13,goal:4,rate:.29}
  readGrounder(g,p,r)
  assert.equal(r.goal,3)
  assert.equal(runnerAdvice(g,r),'Hold 3B')
  p.selected=7
  releaseRead(p,r)
  assert.equal(r.goal,4)
  assert.ok(runEstimate(r,4)>runEstimate({...r,velocity:r.rate},4))
  p.selected=5
  for(const flag of ['forced','commanded','sent']){
    const other={...r,[flag]:true}
    readGrounder(g,p,other)
    assert.equal(other.goal,4)
  }
})

test('a throw back to the infield after a catch does not steal the putout',()=>{
  const g=grounder(0,false),p=g.play
  Object.assign(p,{caught:true,outs:1,touches:[7,3],outTouches:[1]})
  p.runners[0].out=true
  g.outs=1
  g.endPlay()
  assert.equal(g.stat(g.defender(7)).po,1)
  assert.equal(g.stat(g.defender(3)).po,0)
})

test('thrown out stretching a single still credits one hit and no double',()=>{
  const g=grounder(0,false),p=g.play,hitter=g.hitter
  Object.assign(p,{ground:true,outs:1,touches:[6,3],outTouches:[2]})
  Object.assign(p.runners[0],{pos:1.94,out:true})
  g.outs=1
  g.endPlay()
  assert.equal(g.stat(hitter).h,1)
  assert.equal(g.stat(hitter).doubles,0)
  assert.equal(p.hitBases,1)
})
