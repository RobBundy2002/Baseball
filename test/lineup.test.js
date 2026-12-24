import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {positionAt,defaultCard,swap} from '../src/lineup.js'
import {teams} from '../src/data/teams.js'
import {restore,snapshot} from '../src/checkpoint.js'
import {rosterFor} from '../src/rosters.js'
import {planFor} from '../src/pregame-plan.js'

const opts={away:teams[1],home:teams[45],user:1,level:1,time:0,innings:3}
const home=rosterFor(opts.home),away=rosterFor(opts.away)

test('game cards move a defender up the order without changing their field position',()=>{
  const card=defaultCard()
  swap(card.order,0,4)
  swap(card.slots,2,10)
  swap(card.slots,9,14)
  const visitors=defaultCard()
  swap(visitors.order,0,8)
  const cards=new Map([[opts.home.id,card],[opts.away.id,visitors]])
  const g=new Game(opts,()=>{},cards)
  const plan=planFor(g,'Full',0,[])
  const first=plan.segments.find(s=>s.part==='lineup'&&s.side===1)
  assert.equal(plan.calls.find(([t])=>t>first.at)[1][0],'lineupPASolo-6')
  for(const game of [g,restore(snapshot(g),()=>{})]){
    assert.equal(game.hitter.id,away[8].id)
    assert.equal(game.pitcher.id,home[14].id)
    assert.equal(game.defender(0),game.pitcher)
    assert.ok(game.defense.pen.some(p=>p.id===home[9].id))
    assert.equal(game.defender(1).id,home[0].id)
    assert.equal(game.defender(3).id,home[10].id)
    assert.ok(game.defense.bench.some(p=>p.id===home[2].id))
    assert.equal(game.defender(5),game.defense.roster[0])
    assert.equal(positionAt(game.defense,0),'SS')
    assert.equal(new Set(game.players[1].map(p=>p.id)).size,16)
    game.half=1
    assert.equal(game.hitter.id,home[4].id)
    assert.ok(game.substitute(0))
    game.half=0
    assert.equal(game.defender(5).id,home[2].id)
  }
  const plain=new Game(opts,()=>{})
  assert.equal(plain.pitcher.id,home[9].id)
  assert.equal(plain.hitter.id,away[0].id)
})
