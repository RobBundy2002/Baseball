import {wallPanel} from './data/parks.js'
import {teams,fence} from './data/teams.js'
import {rosterFor} from './rosters.js'
import {battedBall,trajectory,conditions} from './flight.js'

export const rounds=['Quarterfinals','Semifinals','Championship']
const player=e=>rosterFor(teams[e.club])[e.slot]
const take=(pool,rng)=>pool.splice(Math.floor(rng()*pool.length),1)[0]

export function drawBracket(entry,park,rng=Math.random,level=1){
  const clubs=teams.map(t=>t.index).filter(c=>c!==entry.club)
  const seeds=[{...entry,user:true}]
  while(seeds.length<8){
    const club=take(clubs,rng)
    const options=rosterFor(teams[club]).slice(0,9).map((p,slot)=>({slot,value:p.power+.25*p.contact}))
    options.sort((a,b)=>b.value-a.value)
    seeds.push({club,slot:options[rng()<.78?0:1].slot})
  }
  const draw={park,level,rounds:[],results:[],rng}
  addRound(draw,Array.from({length:8},()=>take(seeds,rng)))
  return draw
}
function addRound(draw,entries){
  const matches=[]
  for(let i=0;i<entries.length;i+=2){
    const pair=entries.slice(i,i+2).map(e=>({club:e.club,slot:e.slot,user:e.user}))
    for(const e of pair)if(!e.user)Object.assign(e,simulateRound(player(e),draw.park,draw.rng,draw.level))
    matches.push(pair)
  }
  draw.rounds.push(matches)
}
export function simulateRound(hitter,park,rng=Math.random,level=1){
  let hr=0,best=0,outs=0
  // The CPU uses the same barrel, drag, fence and wall clearance as live swings.
  for(let swing=0;outs<10&&swing<160;swing++){
    const timing=(rng()-.5)*(.48-.0026*hitter.contact-.062*level)
    const under=(rng()-.5)*(.78-.0034*hitter.contact-.062*level)
    const q=1-Math.abs(timing)*5.2-Math.abs(under)*.34+(hitter.contact-70)/210
    const angle=timing*5.15+(rng()-.5)*.92
    if(Math.abs(angle)>Math.PI/4||q<.21){outs++;continue}
    const {speed,elevation}=battedBall(q,true,hitter.power,under,true,rng)
    const f=trajectory(speed,elevation,1.027,Infinity,conditions(park,angle))
    const wall=fence(park,angle)
    if(f.distance<=wall){outs++;continue}
    let a=0,b=f.air
    for(let k=0;k<15;k++){
      const mid=(a+b)/2
      if(f.flight(mid)<wall)a=mid
      else b=mid
    }
    if(f.elev(b)>wallPanel(park,angle).height){hr++;best=Math.max(best,Math.round(f.distance/.3048))}
    else outs++
  }
  return {hr,best}
}
export const userPair=draw=>draw.rounds.at(-1).find(pair=>pair.some(e=>e.user))
export function finishRound(draw,score){
  if(draw.champion)return
  const user=userPair(draw)?.find(e=>e.user)
  if(user)Object.assign(user,{hr:score.hr,best:score.best})
  do{
    const pairs=draw.rounds.at(-1)
    const winners=pairs.map(pair=>{
      const [a,b]=pair
      const diff=a.hr-b.hr||a.best-b.best
      // If distance is also identical, compare one simulated drive per player.
      if(!diff){
        for(const e of pair)e.swingOff=Math.round(2*player(e).power+184+draw.rng()*83)
        if(a.swingOff===b.swingOff)pair[Number(draw.rng()<.5)].swingOff++
      }
      const winner=(diff||a.swingOff-b.swingOff)>0?a:b
      winner.won=true
      draw.results.push(...pair)
      return winner
    })
    if(winners.length===1){draw.champion=winners[0];return}
    addRound(draw,winners)
  }while(!userPair(draw))
}

const storage='slb:derby:leaders:1'
export function leaders(){
  try{
    const list=JSON.parse(localStorage.getItem(storage))
    if(Array.isArray(list))return list.filter(e=>e&&Number.isInteger(e.club)&&teams[e.club]&&Number.isInteger(e.slot)&&e.slot>=0&&e.slot<9&&
      ['best','hr','titles','rounds'].every(k=>Number.isSafeInteger(e[k])&&e[k]>=0))
  }catch{}
  return []
}
export function logRounds(entries,champion){
  const table=leaders()
  for(const e of entries){
    let row=table.find(r=>r.club===e.club&&r.slot===e.slot)
    if(!row)table.push(row={club:e.club,slot:e.slot,hr:0,best:0,titles:0,rounds:0})
    row.hr=Math.max(e.hr,row.hr);row.best=Math.max(e.best,row.best)
    row.rounds++;if(e===champion)row.titles++
  }
  table.sort((a,b)=>b.hr-a.hr||b.best-a.best||b.titles-a.titles)
  try{localStorage.setItem(storage,JSON.stringify(table));return true}catch{return false}
}
export function derbyMarkup(draw,logo,button,head){
  const winner=draw.champion
  const versus=userPair(draw)?.find(e=>!e.user)
  const index=draw.rounds.length-1
  const title=winner?(winner.user?'You won the Derby!':'Derby champion'):rounds[index]
  const row=e=>`<div class="slugger ${e.user?'human':''} ${e.won?'won':''}">
    ${logo(teams[e.club])}<span>${player(e).name}<small>${teams[e.club].id} · ${e.user?'YOU · ':''}${e.best?e.best+' FT':player(e).power+' PWR'}${e.swingOff?' · TB '+e.swingOff:''}</small></span>
    <b>${e.hr??'–'}</b></div>`
  return head('Home Run Derby')+
    `<div class="derby-feature ${winner?'champion':''}">${logo(teams[(winner||versus).club])}<div>
      <small>${title} · ${draw.park.stadium}</small>
      <h2>${winner?player(winner).name:'Beat '+versus.hr+' HR'}</h2>
      <span>${winner?winner.hr+' final round HR · '+winner.best+' ft longest':player(versus).name+' · '+versus.best+' ft longest'}</span></div></div>
    <div class="draw-grid">${rounds.map((name,i)=>`<section><h3>${name}</h3><div>${
      (draw.rounds[i]??Array.from({length:4>>i})).map(pair=>`<article>${pair?pair.map(row).join(''):'<small>Awaiting winners</small>'}</article>`).join('')
    }</div></section>`).join('')}</div>
    <p>Ten outs per round. Ties go to the longest homer, then a simulated one-swing tiebreaker.</p>
    <div class="actions">${button(winner?'derby':'bracket-play',winner?'New Derby':'Play '+rounds[index],'primary')}
    ${button('derby-records','Leaderboard')}${button('menu','Main menu')}</div>`
}
export function recordTable(logo){
  const list=leaders()
  return list.length?`<table><thead><tr><th>Hitter</th><th>Best HR</th><th>Longest</th><th>Titles</th><th>Rounds</th></tr></thead><tbody>${list.map((e,i)=>`<tr><td>${i+1}. ${logo(teams[e.club])} ${player(e).name}</td><td>${e.hr}</td><td>${e.best} ft</td><td>${e.titles}</td><td>${e.rounds}</td></tr>`).join('')}</tbody></table>`:'<p>Finish a round to set your first record.</p>'
}
