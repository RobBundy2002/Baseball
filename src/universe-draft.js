import {teams,positionCodes} from './data/teams.js'
import {value,range} from './universe-engine.js'

export const draftRole=k=>k===9?'Ace':k===13||k===14?'Rotation '+(k-11):k>=15?'Reliever '+(k-14):k>=10?'Bench '+(k-9):positionCodes[k]
const grade=p=>value(p)+.25*Math.max(0,p.potential-value(p))-.28*Math.max(0,p.age-30)
export function onClock(board){
  const n=board.log.length,count=board.order.length
  return board.order[Math.floor(n/count)%2?count-1-n%count:n%count]
}
export function beginFantasy(s,club){
  if(s.day||s.history.length||s.fantasy||s.fantasyLog||!s.clubs[club])return false
  const width=s.clubs[0][0].length
  const order=range(teams.length).map(i=>(club+i*17)%teams.length)
  const groups=range(width).map(k=>s.clubs.map(([ids])=>ids[k]).sort((a,b)=>grade(s.people[b])-grade(s.people[a])))
  s.fantasy={groups,club,log:[],order,rosters:order.map(()=>Array(width).fill(null))}
  return true
}
// Keep the original rosters intact until every organization can field a team.
// One pool per roster slot guarantees a legal lineup even on the last turn.
export function fantasyPick(s,id,auto=false){
  const d=s.fantasy
  if(!d||onClock(d)!==d.club)return false
  do{
    const owner=onClock(d),line=d.rosters[owner]
    let who=id
    if(auto||owner!==d.club){
      const need=(_id,k)=>line[k]==null
      const available=d.groups.map(group=>group[0]).filter(need)
      const score=uid=>{
        const p=s.people[uid]
        return grade(p)+(p.slot<10?6:0)+(p.slot===9?3:0)+(p.uid*17+owner*23)%7*.43
      }
      who=available.reduce((a,b)=>score(a)>score(b)?a:b)
    }
    const k=s.people[who]?.slot,pool=d.groups[k],index=pool?.indexOf(who)
    if(!(index>=0)||line[k]!=null)return false
    line[k]=who;pool.splice(index,1);d.log.push([owner,who])
    if(d.log.length===d.order.length*d.groups.length){
      for(const [i,ids] of d.rosters.entries()){
        s.clubs[i][0]=ids
        const numbers=new Set()
        for(const uid of ids){
          const p=s.people[uid]
          p.club=i
          while(numbers.has(p.number))p.number=(p.number+1)%100
          numbers.add(p.number)
        }
      }
      const gradeTeam=i=>s.clubs[i][0].slice(0,10).reduce((n,id)=>n+value(s.people[id]),0)
      s.forecast=range(teams.length).sort((a,b)=>gradeTeam(b)-gradeTeam(a))
      s.fantasyLog=d.log
      delete s.fantasy
      return true
    }
  }while(auto||onClock(d)!==d.club)
  return true
}
export function draftScreen(s,filter,{button,select,panel,table,escape}){
  const d=s.fantasy,mine=d.rosters[d.club],n=d.log.length
  const open=d.groups.map((group,k)=>k).filter(k=>mine[k]==null)
  const slot=open.includes(filter)?filter:open[0]
  const pool=d.groups[slot]
  const team=teams[d.club]
  const lineup=table('Role|Player|OVR',mine.map((id,k)=>[draftRole(k),id==null?'Open':escape(s.people[id].name),id==null?'—':value(s.people[id])]))
  return '<div class="u-report" role="status"></div><div class="u-page">'+
    panel(team.nickname+' · Round '+(1+Math.floor(n/50))+' of '+mine.length,
      '<p>Pick '+(n+1)+' of '+(mine.length*50)+' · You draft first. The order reverses every round. Choose an open role and select a player. Each pick saves automatically. The farm system stays with each club.</p>',
      button('autoFantasy','Auto-draft remaining rounds'))+
    '<div class="u-columns"><div>'+panel('Available players',
      table('Player|Age|OVR|POT|CON|PWR|ARM|',pool.map(uid=>{
        const p=s.people[uid]
        return [escape(p.name),p.age,value(p),p.potential,p.contact,p.power,p.arm,button('pickFantasy '+uid,'Draft','u-primary')]
      })),select('Draft role',open.map(k=>[k,draftRole(k)]),slot))+'</div><div>'+
    panel('Your club',lineup)+panel('Recent picks',table('Pick|Team|Player',d.log.slice(-12).reverse().map(([i,id],j)=>[n-j,teams[i].id,escape(s.people[id].name)])))+'</div></div></div>'
}
