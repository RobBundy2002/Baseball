import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {Game} from '../src/game.js'
import {simulateGame} from '../src/franchise-stats.js'
import {createWorld,fixtures,lineup} from '../src/universe-engine.js'
import {hireManager,candidates} from '../src/universe-staff.js'
import {calendar} from '../src/universe-data.js'
import {managerCall,planFor} from '../src/pregame-plan.js'
import {commentary} from '../src/story-voice.js'
import {prepareFilmPlay} from '../src/story-play.js'
import {homerFrame} from '../src/defense-camera.js'
import {homerPosition} from '../src/flight.js'
import {flight} from '../src/league-stories.js'

const game=(user=0,extra={})=>new Game({away:teams[1],home:teams[0],innings:9,level:1,time:0,user,...extra},()=>{})
test('a blowout changes the CPU arm between hitters, independently of fatigue or previous pitchers',()=>{
  for(const extra of [{},{watching:true},{universe:true,home:lineup(createWorld(7,2031),0)}]){
    const g=game(0,extra),starter=g.pitcher
    g.inning=2
    g.stat(starter).ra=4
    g.score[0].runs=4
    g.strikes=1
    g.prepare()
    assert.equal(g.pitcher,starter)
    g.strikes=0
    g.prepare()
    const second=g.pitcher
    assert.notEqual(second.id,starter.id)
    assert.equal(g.energy,100)
    g.prepare()
    assert.equal(g.pitcher,second)
    g.stat(second).ra=3
    g.score[0].runs=7
    g.prepare()
    assert.notEqual(g.pitcher.id,second.id)
    assert.equal(g.events.filter(e=>e.what==='New pitcher').length,2)
    assert.equal(g.phase,'ready')
  }
  const own=game(1),arm=own.pitcher
  own.stat(arm).ra=19
  own.prepare()
  assert.equal(own.pitcher,arm)
})
test('simulated starters can be replaced during the first inning',()=>{
  const s=createWorld(21,2029),home=lineup(s,1),away=lineup(s,0)
  const seen=new Set()
  // A succession of walks followed by routine outs.
  let n=0
  simulateGame(away,home,1,()=>++n<20?.01:.2,null,null,{
    plate:(b,p)=>{if(away.roster.includes(b))seen.add(p.id)}
  })
  assert.ok(seen.size>1)
})
test('opening matchups, opponents and series order rotate while old saves retain their fixtures',()=>{
  const openings=new Set(),schedules=new Set()
  for(let year=2027;year<2047;year++){
    const days=calendar(year),home=Array(50).fill(0)
    assert.equal(days.length,100)
    openings.add(JSON.stringify(days[0].map(([a,b])=>[Math.min(a,b),Math.max(a,b)])))
    schedules.add(JSON.stringify(days))
    let prev
    for(const set of days){
      assert.equal(new Set(set.flat()).size,50)
      for(const [a,b] of set){
        home[b]++
        if(prev&&set!==prev)assert.ok(!prev.some(pair=>pair.includes(a)&&pair.includes(b)))
      }
      prev=set
    }
    assert.ok(home.every(n=>n===50))
    assert.deepEqual(days[12],fixtures({year,day:12,scheduleVersion:2,winner:null}))
    assert.deepEqual(calendar(year,1)[12],fixtures({year,day:12,winner:null}))
  }
  assert.equal(schedules.size,20)
  assert.ok(openings.size>=5)
})
test('both manager introductions follow hires, including recombined recorded names',()=>{
  const s=createWorld(8,2030)
  for(let i=0;i<teams.length;i++)for(const hire of candidates(s,i)){
    const keys=managerCall({manager:hire.name})
    const name=keys.map(k=>{
      const [role,index]=k.split('-'),staff=teams[index].manager
      return role==='manager'?staff:staff.split(' ')[role==='managerGiven'?0:1]
    }).join(' ')
    assert.equal(name,hire.name)
  }
  hireManager(s,0,1)
  hireManager(s,1,2)
  const g=game(0,{universe:true,away:lineup(s,0),home:lineup(s,1)})
  const {calls}=planFor(g,'Full',0,[])
  for(const side of [0,1]){
    assert.equal(g.teams[side].manager,s.leadership[side].name)
    const call=calls.find(([,keys])=>keys[0]==='visitor-'+(10+side))
    assert.deepEqual(call[1].slice(1),managerCall(g.teams[side]))
  }
})
test('career dates remain visual and cannot change the spoken track',()=>{
  const player=teams[0].roster[0]
  const track=year=>commentary([{intro:true,year,player},{line:{h:104,ab:375},career:true,player,year},
    {player,year,ceremony:'induction'}])
  assert.deepEqual(track(2027),track(2053))
})
test('a decisive walk-off hit carries its scorer into the highlight without crediting earlier hits',()=>{
  const first=[2,4,1,6,1],last=[2,4,1,9,1]
  const s={people:{2:teams[1].roster[0]}}
  const g={a:0,b:1,runs:[2,3],hits:[first,last],decisive:{side:1,batter:2,runner:3,inning:9,type:'Single'}}
  assert.equal(flight(s,g,first,2031).shot.walkoff,false)
  const {shot}=flight(s,g,last,2031)
  assert.ok(shot.walkoff&&!shot.final)
  assert.equal(shot.runner,3)
})
test('home run films carry over each park wall and remain in a 16:9 frame through contact and flight',()=>{
  const s=createWorld(19,2031)
  for(let b=0;b<50;b++){
    const a=(b+1)%50,[batter,runner]=s.clubs[b][0],pitcher=s.clubs[a][0][9]
    const shot={game:{a,b,runs:[2,3]},people:s.people,side:1,batter,runner,pitcher,inning:9,
      angle:(b%9-4)*10,feet:407+b%6*8,walkoff:true,final:b%2===0,type:'Home run'}
    const {frames}=prepareFilmPlay(shot).replay.saved
    const p=frames.at(-1).play
    assert.ok(p.homer&&Math.hypot(p.landing.point[0],p.landing.point[2])>p.wall,teams[b].id)
    for(const f of frames)if(f.phase==='live'){
      const aspect=16/9,{eye,aim,fov}=homerFrame(f.play,f.ball,f.age,aspect)
      const unit=pt=>{const v=pt.map((x,i)=>x-eye[i]);return v.map(x=>x/Math.hypot(...v))}
      const [x,y,z]=unit(aim),ball=unit(f.ball)
      const [rx,rz]=[-z,x].map(v=>v/Math.hypot(x,z))
      const dot=(a,b,c)=>a*ball[0]+b*ball[1]+c*ball[2]
      const top=dot(x,y,z)*Math.tan(fov*Math.PI/360)
      assert.ok(Math.abs(dot(rx,0,rz))<aspect*top&&Math.abs(dot(-y*rz,x*rz-z*rx,y*rx))<top,teams[b].id)
    }
  }
  const p={angle:0,elapsed:4,landing:{kind:'ground',point:[0,.04,-147],time:5},elev:()=>.04}
  assert.ok(homerPosition(p,1.4)[2]<-147)
})
