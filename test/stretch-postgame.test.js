import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {interview} from '../src/showcase.js'
import {Replay} from '../src/replay.js'
import {answerMotion,linePartner} from '../src/cutscenes.js'
import {saveGame,discardGame} from '../src/checkpoint.js'

const exhibition=()=>new Game({away:teams[1],home:teams[45],user:0,innings:9,time:0,level:0},()=>{})

test('the winning lines agree on a single moving contact for every handshake',()=>{
  for(const count of [17,18,21]){
    const seen=new Set()
    for(let frame=-180;frame<=180;frame++)for(let i=0;i<count;i++){
      const state=linePartner(i,count,frame/100)
      if(!state.weight)continue
      const other=linePartner(state.partner,count,frame/100)
      assert.equal(other.partner,i)
      assert.equal(other.mid,state.mid)
      assert.equal(other.weight,state.weight)
      assert.notEqual(other.right,state.right)
      if(state.weight===1)seen.add(i)
    }
    assert.equal(seen.size,count)
  }
})

test('interview gestures ease in with the answer and settle by the last word',()=>{
  const neutral={lift:0,glance:0,shift:0}
  for(const number of [0,17,26,99]){
    assert.deepEqual(answerMotion(-1,4,number),neutral)
    assert.deepEqual(answerMotion(4,4,number),neutral)
    let previous=0
    for(let frame=0;frame<=240;frame++){
      const {lift}=answerMotion(frame/60,4,number)
      assert.ok(lift>=0&&lift<=1&&Math.abs(previous-lift)<.07)
      previous=lift
    }
    assert.ok(answerMotion(1,4,number).lift>.75)
  }
})

test('a winning starter gets the pitching interview and the correct IP line',()=>{
  const g=exhibition()
  g.score[1].runs=3
  const ace=g.pitcher
  Object.assign(g.stat(ace),{pitches:101,outs:26,so:11,ra:0})
  Object.assign(g.stat(g.teams[1].roster[0]),{h:2,rbi:2})
  Object.assign(g.stat(g.hitter),{h:5,hr:5,rbi:10})
  for(let i=0;i<12;i++){
    const result=interview(g,i)
    assert.equal(result.player,ace)
    assert.equal(result.summary,'8.2 IP · 11 K · 0 R')
    assert.match(result.lines[2][1],/^reply-(man|woman)-1$/)
  }
})

test('every player reply is reachable and finishes before the reporter speaks again',()=>{
  for(const model of ['man','woman']){
    const g=exhibition(),hero=g.hitter
    g.score[0].runs=1
    hero.model=model
    const clips=new Set()
    for(const pitches of [0,92]){
      Object.assign(g.stat(hero),{pitches,outs:pitches?21:0,h:1,rbi:1,hr:pitches?0:1})
      for(let i=0;i<12;i++){
        const {lines,duration}=interview(g,i)
        clips.add(lines[2][1])
        for(const [j,[start,clip]] of lines.entries()){
          const bytes=readFileSync('public/sounds/broadcast/'+clip+'.wav')
          assert.ok(start+(bytes.length-44)/48000<(lines[j+1]?.[0]??duration),clip)
        }
      }
    }
    for(let i=0;i<6;i++)assert.ok(clips.has('reply-'+model+'-'+i))
  }
})

test('running footfalls follow replay distance through slow motion, pause and a seek',()=>{
  const g=exhibition(),r=new Replay()
  g.deliver();r.record(g)
  g.set('live')
  g.play={runners:[],holder:-1}
  const x=g.fielders[8][0]
  for(let i=0;i<=6;i++){
    g.age=i*.05;g.time=(i+1)*.05
    g.fielders[8][0]=x+i*.4
    r.record(g)
  }
  r.start({...r.current,duration:.35})
  r.speed=.5
  const a=r.advance(.35)
  assert.ok(Math.abs(a.strides[8].meters-1)<1e-6)
  assert.ok(Math.abs(a.strides[8].pace-8)<1e-6)
  assert.ok(Math.abs(a.strides[8].heading-Math.PI/2)<1e-6)
  assert.ok(a.strides[8].cycles>0)
  assert.equal(a.strides[7],null)
  r.paused=true
  r.seek(.175)
  assert.deepEqual(r.advance(1).strides,a.strides)
})

test('seventh inning preview never overwrites the saved exhibition',()=>{
  const g=exhibition()
  g.opts.stretchDemo='song'
  assert.equal(saveGame(g),false)
  assert.doesNotThrow(()=>discardGame(g))
})
