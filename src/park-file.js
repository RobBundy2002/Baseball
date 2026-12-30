import {customPark} from './events.js'
import {teams} from './data/teams.js'
import {turfCuts} from './turf.js'
import {seating} from './video-wall.js'
import {fence} from './data/parks.js'

// Only accept geometry and lettering from a park file. Never deserialize a team.
export function parkDesign(d,types){
  const check=ok=>{if(!ok)throw Error('Check the dimensions and placed features before sharing.')}
  check(Number.isInteger(d.team)&&teams[d.team]&&Number.isInteger(d.height)&&typeof d.name==='string'&&typeof d.seats==='string')
  check(Array.isArray(d.distances)&&d.distances.length===5&&turfCuts.includes(d.cut)&&Array.isArray(d.items)&&d.items.length<=24)
  const {team,name,height,cut,seats,distances}=d
  const clean={team,name,height,cut,seats,distances}
  const park=customPark(teams[team],clean),{open,terrace}=seating(park)
  const used=new Set([...open,terrace])
  clean.items=d.items.map(({type,x,z,bay,label,scale})=>{
    check(types.includes(type)&&typeof label==='string'&&label.length<=16&&Number.isFinite(scale)&&scale>=.7&&scale<=1.4)
    if(type==='paint'){
      const a=Math.atan2(x,-z),r=Math.hypot(x,z)
      check(Number.isInteger(x)&&Number.isInteger(z)&&Math.abs(a)<=.57&&r>=51&&r<=fence(park,a)-17)
      return {type,x,z,label,scale}
    }
    check(Number.isInteger(bay)&&bay>=0&&bay<24&&!used.has(bay))
    used.add(bay)
    return {type,bay,label,scale}
  })
  return clean
}
