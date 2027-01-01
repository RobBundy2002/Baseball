import test from 'node:test'
import assert from 'node:assert/strict'
import {rateClips,numberClips,commentary} from '../src/story-voice.js'
import {titleScenes,walkoffWin,clincher,playerFilm} from '../src/league-stories.js'
import {firstBaseFrame} from '../src/defense-camera.js'
import {walkoffMoment,defensiveMoment} from '../src/cup-walkoff.js'
import {resultTime} from '../src/finish.js'

function fixture(type='Single'){
  const people=Array.from({length:20},(_,uid)=>({uid,number:uid,id:String(uid),club:uid<10?0:1,pos:uid%10,name:'Cole Bishop'}))
  const lastPlay={side:1,inning:9,batter:10,pitcher:9,type}
  const game={a:0,b:1,runs:[2,3],innings:[[2,0,0,0,0,0,0,0,0],[2,0,0,0,0,0,0,0,1]],players:[],
    lastPlay,decisive:{...lastPlay,runner:11},hits:[[10,9,1,9,1,12,152]]}
  const h={boxes:[[game]],year:2032,winner:1,champions:[10,11,12],lines:[]}
  return {s:{history:[h],people,lines:{},career:{}},h,game}
}
test('scorekeeper distinguishes a bottom ninth winner from a skipped ninth or visiting win',()=>{
  const {s,h,game}=fixture()
  assert.ok(walkoffWin(game))
  assert.match(clincher(s,h).finish,/Walk-off single/)
  delete game.decisive
  assert.ok(walkoffWin(game))
  game.innings[1]=[3,0,0,0,0,0,0,0,0]
  assert.equal(walkoffWin(game),false)
  game.runs=[4,3]
  assert.equal(walkoffWin(game),false)
})
test('an archived walk-off is one continuous play even in a reserve player’s career film',()=>{
  const {s,h}=fixture()
  const scenes=titleScenes(s,h)
  assert.equal(scenes.length,1)
  const {shot}=scenes[0]
  assert.ok(shot.final&&shot.walkoff&&shot.banner)
  assert.equal(shot.batter,10)
  assert.equal(shot.runner,11)
  assert.equal(shot.champions.length,3)
  assert.equal(playerFilm(s,12).filter(c=>c.shot?.final).length,1)
  assert.equal(playerFilm(s,13).filter(c=>c.shot?.final).length,0)
  assert.ok(commentary(scenes)[0].victory.length>0)
})
test('last possession picks the defender, and championship offense follows the batter',()=>{
  const {s}=fixture(),g={teams:[{seed:1},{seed:2}],inning:9,half:1,fielders:Array.from({length:9},(_,i)=>[i,-i*6]),defender:i=>s.people[i],hitter:s.people[10]}
  assert.equal(defensiveMoment(g).kind,'strikeout')
  g.play={holder:2,runners:[{pos:.87}]}
  assert.equal(defensiveMoment(g).star,2)
  g.play.caught=true;g.play.catchIndex=8
  assert.equal(defensiveMoment(g).star,8)
  assert.equal(walkoffMoment(g,{finishType:'Double'}).base,2)
  assert.equal(walkoffMoment(g,{finishType:'Home run'}).base,4)
  assert.ok(resultTime({walkoff:true,opts:{homeCanClinch:true},play:{}})<.1)
  assert.ok(resultTime({walkoff:true,opts:{homeCanClinch:false},phase:'result',play:{}})>5)
})
test('the first-base tracking shot holds its lens and target on the catch frame',()=>{
  const bag=[19.4,-19.4],ball=[19.4,1.26,-19.4]
  const before=firstBaseFrame({throw:{base:1,elapsed:1,duration:1,setup:.26}},ball,3,bag,1.77)
  const after=firstBaseFrame({pickup:{base:1}},ball,3.02,bag,1.77)
  assert.deepEqual(before,after)
})
test('batting averages and earned run averages use baseball phrasing',()=>{
  assert.deepEqual(rateClips(.275,'avg'),[...numberClips(2),...numberClips(75)])
  assert.deepEqual(rateClips(.300,'avg'),numberClips(300))
  assert.deepEqual(rateClips(3.13,'era'),[...numberClips(3),...numberClips(13)])
  assert.deepEqual(rateClips(10.02,'era'),[...numberClips(10),...numberClips(0),...numberClips(2)])
  assert.deepEqual(numberClips(275),['story-446','story-472','story-469','story-449'])
})
