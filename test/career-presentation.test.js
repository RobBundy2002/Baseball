import test from 'node:test'
import assert from 'node:assert/strict'
import {playerFilm} from '../src/league-stories.js'
import {allTimeTeam} from '../src/league-legacy.js'
import {commentary} from '../src/story-voice.js'
import {careerHitLocations} from '../src/universe-archive.js'
import {sprayPoint} from '../src/scouting.js'
import {teams} from '../src/data/teams.js'
import {createWorld,advanceDay,hallPoints,ballotMinimum} from '../src/universe-engine.js'

test('all parks put home runs outside the chart fence and ordinary hits inside',()=>{
  for(const park of [undefined,...teams.map(t=>t.index)])for(const angle of [-45,-21,0,38,45]){
    for(const [bases,distance] of [[1,160],[2,420],[4,310],[4,502]]){
      const [x,y]=sprayPoint([bases,angle,distance,park])
      const r=Math.hypot(x-160,y-169)
      assert.ok(bases===4?r>130&&r<160:r<125)
    }
  }
  const s={history:[{boxes:[[{b:4,hits:[[1,4,4,2,0,-14,366]]}]]}],hits:{1:[[1,35,199,2]]}}
  assert.deepEqual(careerHitLocations(s,1),[[4,-14,366,4],[1,35,199,2]])
})
test('career milestones use the original box score and join a debut homer into one scene',()=>{
  const s=createWorld(120)
  assert.equal(s.year,2026)
  for(let i=0;i<4;i++)advanceDay(s)
  const p=s.people.find(p=>p.firsts?.['First home run'])
  assert.ok(p)
  const clips=playerFilm(s,p.uid)
  const homer=clips.find(c=>c.title.includes('First home run'))
  const first=clips.find(c=>c.title.includes('First hit'))
  for(const slide of [first,homer]){
    assert.equal(slide.shot.batter,p.uid)
    assert.ok(s.boxes[slide.day].includes(slide.shot.game))
    assert.ok(slide.shot.game.hits.some(r=>r[0]===p.uid&&r[3]===slide.shot.inning&&r[1]===slide.shot.pitcher))
  }
  assert.equal(homer.shot.type,'Home run')
  const hit=homer.shot.game.hits.find(r=>r[0]===p.uid&&r[2]===4)
  homer.shot.game.hits=[hit]
  p.firsts['First hit']={...p.firsts['First home run']}
  const same=playerFilm(s,p.uid)
  assert.equal(same.filter(c=>c.shot?.game===homer.shot.game&&c.shot?.batter===p.uid).length,1)
  assert.ok(same.some(c=>c.title==='First hit · First home run'))
  for(const scene of commentary(same))for(const call of scene.calls)
    assert.ok(!/^story-(44[4-9]|4[56][0-9]|47[0-9]|48[0-2])$/.test(call))
})
test('all-time team shares a ranking, excludes relievers from starts and responds to new results',()=>{
  const s={people:[],career:{}}
  for(let uid=0;uid<14;uid++){
    s.people.push({uid,pos:uid>9?9:uid%9})
    s.career[uid]=uid>9?{g:24,gs:uid===13?0:24,outs:456,er:62,w:12,so:140}:
      {g:100,ab:370,h:95+uid,hr:14+uid,rbi:55}
  }
  const team=()=>allTimeTeam(s,hallPoints,ballotMinimum)
  const before=team()
  assert.equal(before.top.length,10)
  assert.equal(new Set(before.lineup.map(r=>r.id)).size,9)
  assert.deepEqual(before.rotation.map(r=>r.id),[10,11,12])
  assert.equal(before.lineup[0].id,9)
  s.career[0].h=146;s.career[0].hr=56
  const after=team()
  assert.equal(after.lineup[0].id,0)
  assert.equal(after.top[0].id,0)
})
