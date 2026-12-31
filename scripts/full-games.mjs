// Repeatable release smoke test. Use real pitch clocks, live fielding, scoring,
// steals and extra innings, with simple controller inputs for the human side.
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {teams} from '../src/data/teams.js'
import {random} from '../src/ground.js'
import {impactTime} from '../src/batting.js'

const totals=[{ab:0,h:0,hr:0,k:0,r:0},{ab:0,h:0,hr:0,k:0,r:0}]
let pitches=0,plays=0,runs=0,extra=0
const original=Math.random
try{
  for(let i=0;i<teams.length;i++){
    const home=teams[i],away=teams[(i+17)%teams.length]
    Math.random=random(88171+i*129)
    const user=i%2,innings=process.argv.includes('--nine')||i%10===0?9:3,level=i%3
    const g=new Game({home,away,level,user,time:(i+1)%3,innings},()=>{})
    const keys=new Set([' '])
    let steps=0
    while(g.phase!=='final'){
      assert(++steps<600000&&g.age<48,'Stalled '+home.id+' '+g.label+' '+g.phase+' age '+g.age)
      if(g.phase==='result'){g.advance();continue}
      if(g.phase==='change'){g.prepare();continue}
      if(g.phase==='ready'){
        if(!g.hitting){
          g.pitchId=Math.floor(Math.random()*4)
          g.aimAt((Math.random()-.5)*2.02,(Math.random()-.5)*2.16)
        }
        g.deliver(Math.random()*.12);pitches++
        const p=g.pitch
        p.take=Math.max(Math.abs(p.x),Math.abs(p.y))>1.08
        p.go=p.wind+p.travel-impactTime+(Math.random()-.5)*.185
        if(g.hitting)g.aimAt(p.x*.68+Math.random()*.65-.325,p.y*.68+Math.random()*.65-.36)
      }
      if(g.phase==='delivery'&&g.hitting&&!g.swing&&!g.pitch.take&&g.age>=g.pitch.go)g.input(i%3?' ':'x')
      if(g.active&&!g.hitting&&g.play.holder>=0&&!g.play.queue&&!g.play.dash){
        const base=g.bestThrow()
        if(base)g.input(String(base))
      }
      const active=g.active
      g.tick(1/120,keys)
      if(g.active&&!active)plays++
      assert(g.outs>=0&&g.outs<=3&&(!g.ball||g.ball.every(Number.isFinite)),home.id+' invalid game state')
    }
    assert.notEqual(...g.runs)
    assert(g.inning>=innings)
    for(const score of g.score)assert.equal(score.runs,score.byInning.reduce((a,b)=>a+b,0))
    for(const side of [0,1])for(const player of g.players[side]){
      const row=totals[Number(side===user)]
      for(const key of Object.keys(row))row[key]+=g.stat(player)[key]
    }
    runs+=g.runs[0]+g.runs[1];extra+=Number(g.inning>innings)
  }
}finally{Math.random=original}
console.log({games:teams.length,pitches,plays,runs,extra,totals})
