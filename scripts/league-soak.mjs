// Reproducible multi-season test, isolated from browser saves and private rosters.
import assert from 'node:assert/strict'
import {createWorld,advanceDay,nextYear,marketEligible,marketQuote,offerContract,hireTrainer,rehab,assignStaff} from '../src/universe-engine.js'
const seasons=Number(process.argv[2]||25)
assert.ok(Number.isInteger(seasons)&&seasons>0&&seasons<=100)
const s=createWorld(66102,2027)
let games=0,offers=0,rehabs=0
for(let i=0;i<seasons;i++){
  assignStaff(s,i%50,0,2)
  while(advanceDay(s)){
    assert.ok(s.day<=140)
    if(s.day%10===0){
      const hurt=s.people.find(p=>!p.level&&p.injury>=3&&!p.rehab)
      if(hurt&&rehab(s,hurt.club,hurt.uid))rehabs++
    }
  }
  assert.ok(s.table[0].every(r=>r.w+r.l===100))
  for(const slate of s.boxes)for(const game of slate){
    const winner=Number(game.runs[1]>game.runs[0])
    const decisions=game.players.filter(row=>row[15])
    assert.equal(decisions.filter(row=>row[15]==='W'&&row[1]===winner).length,1)
    assert.equal(decisions.filter(row=>row[15]==='L'&&row[1]!==winner).length,1)
    assert.ok(decisions.filter(row=>row[15]==='SV').length<=1)
    assert.ok(decisions.every(row=>row[14]&&(row[15]!=='SV'||row[1]===winner&&row[6]>0)))
  }
  games+=s.boxes.reduce((n,d)=>n+d.length,0)
  assert.ok(Number.isInteger(s.winner))
  const region=s.people.find(p=>p.retired&&!Object.values(s.coaches).includes(p.uid)&&!Object.values(s.trainers||{}).includes(p.uid))
  if(region)hireTrainer(s,i%50,region.uid)
  const market=s.people.filter(p=>!p.level&&p.years===1)
  for(let c=0;c<50;c++){
    const p=market.find(p=>marketEligible(s,c,p.uid))
    if(p&&offerContract(s,c,p.uid,2,marketQuote(s,p,2))){offers++;break}
  }
  assert.ok(nextYear(s))
  assert.equal(s.history.length,i+1)
  assert.equal(s.year,2028+i)
  const ids=s.clubs.flat(2)
  assert.equal(new Set(ids).size,ids.length,'one roster spot per player')
  for(const [club,org] of s.clubs.entries())for(const [level,list] of org.entries()){
    assert.equal(list.length,level===0?18:10)
    for(const [slot,id] of list.entries()){
      const p=s.people[id]
      assert.ok(p.club===club&&p.level===level&&p.slot===slot,'invalid assignment in '+s.year+' for '+id)
      assert.ok(p.years>=1&&p.salary>=.7&&Number.isFinite(p.salary))
    }
  }
  assert.equal(s.hall.length,new Set(s.hall).size)
  for(const id of s.hall)assert.ok(s.people[id].retired)
  assert.equal(new Set(s.people.map(p=>p.name)).size,s.people.length)
  if(i%5===4||i===seasons-1)console.log({seasons:i+1,games,offers,rehabs,inductees:s.hall.length,players:s.people.length})
}
