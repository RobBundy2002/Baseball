import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {classic,design,deck} from '../src/data/parks.js'
import {defaultCard,swap} from '../src/lineup.js'
import {teamPreview,parkMap,hostPark,choiceList,comparisonSheet,attendanceLabel} from '../src/matchup.js'
import {clipEvents,plateRates,pitchSummary,winEstimate,timeline} from '../src/game-panels.js'

test('scouting follows lineup changes, relief starters and sort order',()=>{
  const card=defaultCard()
  swap(card.order,0,7);swap(card.slots,9,13)
  const club=teamPreview(teams[0],card),baseline=teamPreview(teams[0])
  assert.equal(club.roster[0].id,baseline.roster[7].id)
  assert.equal(club.roster[9].id,baseline.roster[13].id)
  assert.equal(club.ratings[2],baseline.roster[13].arm)
  assert.equal(club.ratings[4],Math.round(club.roster.slice(0,9).reduce((sum,p)=>sum+p.field,0)/9))
  const all=teams.map(t=>teamPreview(t))
  assert.equal(choiceList(all,'Boston massachusetts',-1)[0].id,'MA')
  assert.equal(choiceList([club],club.roster[9].name,-1)[0],club)
  const sorted=choiceList(all,'',1)
  assert.ok(sorted.every((t,i)=>!i||t.ratings[1]<=sorted[i-1].ratings[1]))
  assert.equal(all[0].id,'AL')
  const report=comparisonSheet([club,all[1]],all[1],'Night game','')
  assert.ok(report.includes(club.roster[9].name))
  assert.doesNotMatch(report,/Win projection|preview-odds/)
  for(const metric of ['Contact','Power','Starter arm','Speed','Defense'])assert.ok(report.includes('<strong>'+metric+'</strong>'))
  const [left,center,right]=all[1].dims
  assert.ok(report.includes(`LF ${left}′ · CF ${center}′ · RF ${right}′`))
})

test('hosting at the visiting park swaps sides, preserves club and uses selected lighting and era',()=>{
  const ma=teams.find(t=>t.id==='MA')
  const opts={away:ma,home:teams[1],user:0,time:1}
  assert.equal(hostPark(opts,classic(ma),2),'MA')
  assert.equal(opts.home,ma)
  assert.equal(opts.away,teams[1])
  assert.equal(opts.user,1)
  assert.equal(opts.time,2)
  assert.equal(hostPark(opts,teams[3],0),'')
  assert.equal(opts.home,teams[3])
  assert.equal(opts.away,teams[1])
  assert.equal(opts.user,1)
  assert.notEqual(attendanceLabel(opts,true),attendanceLabel(opts,false))
})

test('outfield guide uses actual dimensions, upper deck boundaries and batter’s eye for each park',()=>{
  for(const t of [...teams,...teams.map(classic).filter(Boolean)]){
    const svg=parkMap(t)
    assert.doesNotMatch(svg,/undefined|NaN/)
    for(const distance of design(t.id,t.historic).stakes.filter((_,i)=>i%2===0))
      assert.ok(svg.includes('>'+distance+'</text>'))
    const upper=Array.from({length:24},(_,i)=>i!==11&&i!==12&&deck(t,i).upper).filter(Boolean)
    assert.equal(svg.match(/<title>Bay /g).length,22)
    assert.equal(svg.match(/Upper deck/g)?.length??0,upper.length)
  }
})

test('the win estimate responds to runs, occupied bases, and final results',()=>{
  const game={teams:teams.slice(0,2),runs:[0,0],opts:{innings:9},half:1,inning:9,outs:2,on:[null,null,null]}
  const tie=winEstimate(game)
  game.on[2]={}
  assert.ok(winEstimate(game)>tie)
  game.runs[0]=2
  assert.ok(winEstimate(game)<tie)
  game.phase='final'
  assert.equal(winEstimate(game),0)
  game.runs[1]=3
  assert.equal(winEstimate(game),100)
})

test('replay markers track real clip timestamps and ignore missing events',()=>{
  const clip={pitch:{mph:90,wind:1},contact:1.6,review:{at:4.2},start:5,duration:5,frames:[
    {time:7,play:{pickup:{}}},{time:7.5,play:{throw:{}}}]}
  assert.deepEqual(clipEvents(clip),[['Release',1],['Contact',1.6],['Pickup',2],['Throw',2.5],['Tag',4.2]])
  assert.match(timeline(clip),/--cue:50%/)
  assert.deepEqual(clipEvents({pitch:{wind:0},frames:[],duration:1}),[])
})

test('game rates use the appropriate denominators and pitch log counts actual locations',()=>{
  assert.deepEqual(plateRates({ab:4,h:2,hr:1,doubles:1,bb:1,sf:1}),['.500','.500','1.500'])
  assert.deepEqual(plateRates({ab:0,h:0,hr:0}),['—','—','—'])
  assert.equal(pitchSummary([]),'')
  assert.match(pitchSummary([{type:'Slider',x:1.5,y:0,mph:82},{type:'Cutter',x:0,y:0,mph:90}]),/86.0 mph avg · 50% in zone/)
})

test('season milestones only fire when a live franchise stat crosses a threshold',async()=>{
  const {milestones}=await import('../src/game-panels.js')
  const player={id:'ace',name:'Casey',season:{hr:9,h:48,so:50}}
  const g={opts:{franchise:true},players:[[player],[]],stats:new Map([[player.id,{hr:1,h:3,so:5}]])}
  assert.deepEqual(milestones(g),['Casey · 10 HR','Casey · 50 hits'])
  g.opts.franchise=false
  assert.deepEqual(milestones(g),[])
})
