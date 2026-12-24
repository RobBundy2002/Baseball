import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {crossesGlove,carom} from '../src/fielding.js'
import {restore,snapshot} from '../src/checkpoint.js'
import {repertoire,manageCPU,adjustChallenge} from '../src/strategy.js'
import {command,remap,padState} from '../src/controls.js'
import {cue,starOfGame} from '../src/broadcast.js'
import {Replay} from '../src/replay.js'
import {bases} from '../src/ground.js'
const create=(user=0,extra={})=>new Game({away:teams[1],home:teams[46],level:0,user,innings:3,time:0,...extra},()=>{})
const tick=g=>g.tick(1/120,new Set([' ']))
function finish(g){
  for(let i=0;g.active&&i<3000;i++)tick(g)
  assert.equal(g.phase,'result')
}
function steal(g,lead){
  g.on[0]=g.offense.roster[7]
  g.lead=lead
  g.steal=1;g.stealAt=.55
  g.deliver()
  Object.assign(g.pitch,{wind:.9,travel:.89,x:.25,y:.25})
  g.contact()
}

test('lead distance changes a real throw and tag without a probability roll',()=>{
  const close=create(),long=create()
  for(const g of [close,long])g.offense.roster[7].speed=70
  steal(close,.45);steal(long,5.7)
  assert.equal(cue(long),12)
  finish(close);finish(long)
  assert.equal(close.outs,1);assert.equal(long.outs,0)
  assert.equal(long.stat(long.on[1]).sb,1)
  assert.equal(close.stat(close.offense.roster[7]).cs,1)
  assert.equal(cue(close),14)
})
test('manual catcher transfer shortens the play only once',()=>{
  const g=create(1)
  steal(g,3)
  const duration=g.play.throw.duration
  g.input('2');g.input('2')
  assert.equal(g.play.throw.duration,duration-.13)
  finish(g)
})
test('pickoff at first leaves count and hitter intact, even after restoring a throw',t=>{
  t.mock.method(Math,'random',()=>.99)
  const g=create(1)
  g.balls=2;g.strikes=1;g.on[0]=g.offense.roster[2];g.lead=5.7
  g.input('k')
  for(let i=0;i<50;i++)tick(g)
  const back=restore(snapshot(g),()=>{})
  assert.equal(back.play.throw,back.play.dash.th)
  finish(back)
  assert.ok(back.pickoffOut);assert.equal(back.stat(back.pitcher).outs,1)
  back.advance()
  assert.deepEqual([back.balls,back.strikes,back.hitter.id],[2,1,g.hitter.id])
})
test('wild pitches and passed balls advance everyone once with scoring credit',t=>{
  t.mock.method(Math,'random',()=>0)
  for(const y of [-1.6,-1.35]){
    const g=create()
    const runners=g.offense.roster.slice(1,4)
    g.on=runners.slice();g.deliver()
    Object.assign(g.pitch,{x:0,y});g.contact()
    assert.equal(g.escape,y===-1.6?'Wild pitch':'Passed ball')
    assert.equal(g.stat(runners[2]).r,1)
    assert.equal(g.stat(g.defender(1)).pb+g.stat(g.pitcher).wp,1)
    assert.deepEqual(g.on,[null,runners[0],runners[1]])
    assert.deepEqual(g.runs,[1,0])
  }
})
test('a bobble is charged once without a hit',t=>{
  const g=create(1)
  t.mock.method(Math,'random',()=>0)
  g.ball=[0,1,0];g.startPlay(.28,31,-5,.48)
  finish(g)
  assert.equal(g.score[1].errors,1)
  assert.equal(g.stat(g.defender(g.play.error)).errors,1)
  assert.equal(g.score[0].hits,0)
})
test('a saved ball in flight has the same trajectory, participants and outcome',t=>{
  t.mock.method(Math,'random',()=>.5)
  const g=create(1)
  g.on[0]=g.offense.roster[6];g.ball=[0,1,0];g.startPlay(.15,37,22,.83)
  for(let i=0;i<80;i++)tick(g)
  const back=restore(snapshot(g),()=>{})
  assert.equal(back.play.runners[0].player,back.on[0])
  assert.equal(back.play.elev(1.5),g.play.elev(1.5))
  for(const item of [g,back]){item.input('2');finish(item)}
  assert.deepEqual(back.runs,g.runs)
  assert.deepEqual([...back.stats],[...g.stats])
  assert.equal(back.msg,g.msg)
})
test('fielder covers the pivot and relays a double play, canceling a third-out force run',()=>{
  const g=create()
  g.outs=1;g.on[0]=g.offense.roster[1];g.ball=[0,1,0];g.startPlay(.38,21,-4,.6)
  g.play.ground=true;g.fielders[3]=bases[2];g.fielders[2]=bases[1];g.possess(3)
  g.putout(2);g.throwTo(1)
  g.play.runs=1
  finish(g)
  assert.equal(g.msg,'Double play!');assert.equal(g.runs[0],0)
  assert.equal(g.stat(g.defender(2)).dp,1)
})
test('a retreating runner can be tagged away from the bag',()=>{
  const g=create()
  g.on[1]=g.offense.roster[5];g.ball=[0,1,0];g.startPlay(.1,20,-4,.4)
  const r=g.play.runners[0]
  Object.assign(r,{goal:2,pos:2.5,forced:false})
  g.fielders[5]=[-9.7,-29.1];g.play.ground=true;g.possess(5);g.play.holdTime=.16
  tick(g)
  assert.ok(r.out);assert.ok(g.play.ruling.tag)
})
test('swept catches and padded wall deflections use the ball trajectory',()=>{
  assert.ok(crossesGlove([-2,1,0],[2,1,0],[0,0],[0,0]))
  assert.ok(!crossesGlove([-2,4,0],[2,4,0],[0,0],[0,0]))
  const impact={height:2,speed:23,down:1,time:2,land:.55}
  const hit=carom(101,2,impact),bounce=carom(101,3,impact)
  assert.ok(hit.range>bounce.range&&hit.y>bounce.y&&bounce.y>0)
})
test('pitch mixes differ, and CPU staff preserves a late lead',()=>{
  assert.ok(new Set(teams.map(t=>JSON.stringify(repertoire(t.roster[9])))).size>35)
  const g=create()
  const old=g.pitcher
  g.inning=3;g.score[1].runs=2;g.score[1].stint=51
  const strongest=Math.max(...g.defense.pen.map(p=>p.arm))
  manageCPU(g)
  assert.notEqual(g.pitcher.id,old.id)
  assert.equal(g.pitcher.arm,strongest)
})
test('drills keep the same user on the mound, adaptive difficulty is optional',()=>{
  const g=create(0,{practice:'pitch'})
  g.deliver();g.swing=null;Object.assign(g.pitch,{x:0,y:0});g.contact()
  assert.equal(g.drill.success,1)
  g.outs=3;g.advance()
  assert.ok(!g.hitting&&g.outs===0)
  const a=create()
  a.done=true;a.msg='Walk';adjustChallenge(a);adjustChallenge(a)
  assert.equal(a.opts.level,0)
  a.opts.adaptive=true;adjustChallenge(a);adjustChallenge(a)
  assert.equal(a.opts.level,1)
})
test('standard controllers and key swaps map to the same game actions',()=>{
  const options={bindings:{}}
  assert.ok(remap(options,'b','x'))
  assert.equal(command(options,'X'),'b');assert.equal(command(options,'b'),'x')
  const pad={mapping:'standard',buttons:[{pressed:true}],axes:[-.98,.3]}
  assert.deepEqual([...padState(pad)],[' ','a','s'])
  assert.deepEqual([...padState(null)],[])
})
test('highlights support rewinding and pausing without scoring twice',()=>{
  const g=create(),r=new Replay()
  g.deliver();r.record(g)
  g.ball=[0,1,0];g.startPlay(-.72,51,34,1)
  while(g.active){tick(g);r.record(g)}
  assert.equal(cue(g),'diamondLive-7')
  assert.equal(starOfGame(g).player.id,g.hitter.id)
  r.start(r.highlights[0]);r.paused=true;r.seek(1.1)
  const a=r.advance(1);r.seek(.5);const b=r.advance(2)
  assert.ok(a.time>b.time)
  assert.deepEqual(g.runs,[1,0])
})
