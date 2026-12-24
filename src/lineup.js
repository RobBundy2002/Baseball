import {positionCodes} from './data/teams.js'

export function defaultCard(){
  return {order:Array.from({length:9},(_,i)=>i),slots:Array.from({length:16},(_,i)=>i)}
}
export function positionAt(team,index){
  return positionCodes[team.order?.[index]??index]
}
export function defensiveSlot(team,i){
  if(!i)return 9
  return team.order?team.order.indexOf(i-1):i-1
}
export function arrange(players,card){
  if(!card)return players
  return card.slots.map((slot,i)=>players[i<9?card.slots[card.order[i]]:slot])
}
export function swap(list,i,j){
  ;[list[i],list[j]]=[list[j],list[i]]
}
