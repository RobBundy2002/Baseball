import {turfCuts} from './turf.js'

const key=id=>'slb:design:v1:'+id
const base=new Map()
const color=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)
export const designFields={cloth:'Jersey',pants:'Pants',cap:'Cap',trim:'Trim',socks:'Socks',belt:'Belt'}
export const designStyles=['home','away','alternate','alternate2','state','throwback','wool','pullover','roadBlue']

// Keep edits out of the shipped team data and accept only the colors a player chose.
export function cleanDesign(input={}){
  const result={uniforms:{},turfCut:turfCuts.includes(input?.turfCut)?input.turfCut:''}
  for(const field of ['primary','secondary'])if(color(input?.[field]))result[field]=input[field]
  for(const style of designStyles){
    const palette={}
    for(const field of Object.keys(designFields)){
      const value=input?.uniforms?.[style]?.[field]
      if(color(value))palette[field]=value
    }
    const finish=input?.uniforms?.[style]?.helmetFinish
    if(['Gloss','Satin','Matte'].includes(finish))palette.helmetFinish=finish
    if(Object.keys(palette).length)result.uniforms[style]=palette
  }
  return result
}

export function initialDesign(team){
  const {primary,secondary,id}=team
  base.set(id,{primary,secondary})
  try{
    const raw=localStorage.getItem(key(id))
    if(raw)Object.assign(team,cleanDesign(JSON.parse(raw)))
  }catch{}
  return team
}
export function resetDesign(team){
  return {...base.get(team.id),uniforms:{},turfCut:''}
}
export function saveDesign(team,draft){
  const data=cleanDesign(draft)
  localStorage.setItem(key(team.id),JSON.stringify(data))
  Object.assign(team,data)
}
