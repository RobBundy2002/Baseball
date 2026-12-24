import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {Game} from '../src/game.js'
import {liveCall} from '../src/broadcast.js'
import {bases,random} from '../src/ground.js'
import {newSeason,advance} from '../src/franchise-engine.js'
import {roundup,lookIn,segment,tradition} from '../src/telecast-data.js'

const game=opts=>new Game({home:teams[1],away:teams[0],level:0,innings:9,user:0,...opts},()=>{})
test('a non-force needs a glove sweep while the runner is off base',()=>{
  const g=game()
  g.on[1]=g.offense.roster[2]
  g.ball=[0,1,0];g.startPlay(.2,28,2,.72)
  const r=g.play.runners[0]
  Object.assign(r,{pos:2.98,goal:3,forced:false})
  g.fielders[4]=bases[3].slice()
  g.possess(4)
  g.putout(3)
  g.putout(3,r)
  assert.equal(g.outs,0)
  g.play.holdTime=.17
  r.pos=3;g.putout(3,r)
  assert.equal(g.outs,0)
  r.pos=2.98;g.putout(3,r)
  assert.equal(g.outs,1)
  assert.ok(g.play.tag.touch&&g.play.ruling.tag)
})
test('manual lead runner can break on a fly and must retouch on a catch',t=>{
  t.mock.method(Math,'random',()=>.85)
  const g=game()
  g.on[2]=g.offense.roster[2]
  g.ball=[0,1,0];g.startPlay(0,35,34,.9)
  const p=g.play,r=p.runners[0]
  g.focusRunner(0);g.input('w')
  for(let i=0;i<150;i++)g.tick(1/120,new Set(['w']))
  assert.ok(!p.ground&&!p.caught&&r.pos>3.2)
  for(let i=0;i<500&&!p.caught&&!p.ground;i++)g.tick(1/120,new Set())
  assert.ok(p.caught&&r.retouch)
  assert.equal(p.runs,0)
  assert.equal(g.runs[0],0)
})
test('a relay to the plate is called only when a runner threatens it',()=>{
  const g=game()
  g.ball=[0,1,0];g.startPlay(.2,28,2,.72)
  g.play.throw={relay:true,base:4,duration:.9,relayTime:1}
  assert.equal(liveCall(g),undefined)
  g.play.runners=[{pos:3.43,goal:4,rate:.3}]
  assert.equal(liveCall(g),'calls-14')
  g.play.throw=null;g.play.touches=[7,5];g.play.holder=5;g.play.pickup={base:null}
  assert.equal(liveCall(g),undefined)
})
test('derby always gets the same centered straight pitch',()=>{
  for(const home of teams){
    const g=game({home,practice:'bat',derby:{club:0,slot:3}})
    g.deliver()
    const {x,y,dx,dy,mph,name,travel}=g.pitch
    assert.deepEqual([x,y,Math.abs(dx),dy,mph,name,travel],[0,0,0,0,76,'Fastball',.995])
  }
})
test('weekly highlights read results without advancing the active franchise',()=>{
  const s=newSeason(1,{},'weekly')
  const rng=random(779)
  for(let d=0;d<9;d++)advance(s,null,rng)
  const before=JSON.stringify(s),week=roundup(s)
  assert.equal(week.count,175)
  assert.ok(week.feature.hr>0&&week.feature.batter)
  assert.equal(week.top.length,3)
  assert.equal(roundup(null,1100).count,175)
  assert.equal(JSON.stringify(s),before)
  const g=game()
  g.set('change');g.inning=2
  assert.equal(segment(g),'scores')
  const cut=lookIn(g,3145)
  assert.ok([cut.away,cut.home].every(t=>!g.teams.some(club=>club.id===t.id)))
  assert.ok(cut.play?.batter)
  g.half=1;g.inning=7
  assert.equal(segment(g),'ritual')
  assert.equal(new Set(teams.map(t=>tradition(t).name)).size,50)
})
test('an early break still lets the defense appeal at the original bag',()=>{
  const g=game()
  g.on[0]=g.offense.roster[2];g.ball=[0,1,0]
  g.startPlay(0,18,30,.4)
  const [runner]=g.play.runners
  g.focusRunner(0);g.input('w')
  g.fielders[g.play.selected]=[0,-17]
  g.play.checked=true
  for(let i=0;i<500&&g.active&&!runner.out;i++)g.tick(1/120,new Set())
  assert.ok(runner.out&&g.play.ruling.label.startsWith('Appeal'))
})
