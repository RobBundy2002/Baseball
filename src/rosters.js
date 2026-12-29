import {stances} from './batting.js'
import {pitches,repertoire} from './strategy.js'
import {skinTones,hairColors,athleteChoices,measurements,gearFields} from './appearance.js'
import {clubRoster,teams} from './data/teams.js'

export const skills=['contact','power','speed','field','arm']
const prefix='slb:player:v1:'
const keyFor=id=>prefix+id
const cache=new Map()
const origins=new Map()
const clean=v=>typeof v==='string'?v.normalize('NFC').trim().replace(/\s+/gu,' '):''
const namePattern=/^(?=.*\p{L})[\p{L}\p{M} .’'ʻ·\-‐‑]+$/u
const cityPattern=/^(?=.*\p{L})[\p{L}\p{M}\p{N} .’'ʻ·\-‐‑]+$/u
const inRange=(n,min)=>Number.isInteger(n)&&n>=min&&n<=99
const validTrack=id=>typeof id==='string'&&/^[a-zA-Z0-9._-]{0,80}$/.test(id)

if(typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key===null)cache.clear()
  else if(e.key.startsWith(prefix))cache.delete(e.key.slice(prefix.length))
})

export function originalRoster(team){
  return clubRoster(team,16).map(p=>{
    const [firstName,...rest]=p.name.split(' ')
    return {race:'',...p,firstName,lastName:rest.join(' '),model:p.model??'man',hometown:team.city+', '+team.id,track:''}
  })
}

function originOf(id){
  const seed=id.slice(0,id.lastIndexOf('-'))
  if(!origins.has(seed))origins.set(seed,teams.find(t=>t.rosterSeed===seed))
  return origins.get(seed)
}

export function validatePlayer(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Enter a player profile.')
  const out={}
  for(const field of gearFields){
    const color=input[field]
    if(color===undefined)continue
    if(typeof color!=='string'||(color!==''&&!/^#[0-9a-f]{6}$/i.test(color)))throw Error('Choose a gear color in #RRGGBB format or leave it blank for the default.')
    out[field]=color.toLowerCase()
  }
  for(const [field,palette] of [['skinTone',skinTones],['hairColor',hairColors]]){
    const v=input[field]
    if(v===undefined)continue
    if(!Number.isInteger(v)||v<0||v>=palette.length)throw Error('Select a color from the palette.')
    out[field]=v
  }
  if(input.race!==undefined){
    const race=clean(input.race)
    if(typeof input.race!=='string'||race.length>64||/[<>\p{Cc}]/u.test(race))throw Error('Use up to 64 characters for race or ethnicity.')
    out.race=race
  }
  for(const [field,[min,max]] of Object.entries(measurements)){
    if(input[field]===undefined)continue
    if(!Number.isInteger(input[field])||input[field]<min||input[field]>max)
      throw Error('Choose a whole number between '+min+' and '+max+' for '+field+'.')
    out[field]=input[field]
  }
  for(const [field,allowed] of [['bats',['R','L']],['throws',['R','L']],['stance',stances],...Object.entries(athleteChoices)]){
    if(input[field]===undefined)continue
    if(!allowed.includes(input[field]))throw Error('Choose a valid '+field.replace(/[A-Z]/g,c=>' '+c.toLowerCase())+' option.')
    out[field]=input[field]
  }
  if(input.model!==undefined){
    if(!['man','woman'].includes(input.model))throw Error('Choose Man or Woman as the player model.')
    out.model=input.model
  }
  for(const key of ['firstName','lastName']){
    if(input[key]===undefined)continue
    const v=clean(input[key])
    if(v.length>24||!namePattern.test(v))throw Error('Use up to 24 letters, spaces, apostrophes, periods or hyphens per name.')
    out[key]=v
  }
  if(input.hometown!==undefined){
    const parts=clean(input.hometown).split(',').map(clean)
    if(parts.length>2||parts[0].length>42||!cityPattern.test(parts[0]))throw Error('Enter a hometown using up to 42 characters.')
    if(parts[1]&&(parts[1].length>28||!namePattern.test(parts[1])))throw Error('Use a state name or abbreviation.')
    out.hometown=parts.filter(Boolean).join(', ')
  }
  if(input.number!==undefined){
    if(!inRange(input.number,0))throw Error('Choose a jersey number from 0 to 99.')
    out.number=input.number
  }
  for(const key of skills){
    if(input[key]===undefined)continue
    if(!inRange(input[key],1))throw Error('Each skill must be between 1 and 99.')
    out[key]=input[key]
  }
  if(input.pitchMix!==undefined){
    const mix=input.pitchMix
    if(!Array.isArray(mix)||mix.length!==4||new Set(mix).size!==4||!mix.every(name=>pitches.some(p=>p.name===name)))
      throw Error('Choose four different pitches.')
    out.pitchMix=mix.slice()
  }
  if(input.track!==undefined){
    if(!validTrack(input.track))throw Error('Choose an available walk-up track.')
    out.track=input.track
  }
  return out
}

// Read only whitelisted fields. The game's HUD and roster cards embed names directly.
function edits(id){
  if(cache.has(id))return cache.get(id)
  let value={}
  try{
    if(typeof localStorage==='undefined')return {}
    const raw=localStorage.getItem(keyFor(id))
    if(raw)value=validatePlayer(JSON.parse(raw))
  }catch{}
  cache.set(id,value)
  return value
}

export function customize(person){
  const values=edits(person.id)
  const [first,...last]=person.name.split(' ')
  const team=originOf(person.id)
  const firstName=values.firstName??person.firstName??first
  const lastName=values.lastName??person.lastName??last.join(' ')
  return {...person,firstName,lastName,model:person.model??'man',track:person.track??'',
    hometown:person.hometown??(team?team.city+', '+team.id:''),...values,
    name:[firstName,lastName].filter(Boolean).join(' ')}
}

export function rosterFor(team){
  return originalRoster(team).map(customize)
}

export function hasEdits(person){
  return Object.keys(edits(person.id)).length>0
}

// Validate the whole club before writing. Imports may swap two existing jersey numbers.
export function saveRoster(team,inputs){
  if(!Array.isArray(inputs)||inputs.length>16)throw Error('A roster has 16 player slots.')
  const originals=originalRoster(team)
  const numbers=new Map(),changes=[]
  for(const [index,p] of originals.entries()){
    const patch=validatePlayer(inputs[index]??{})
    const next={...edits(p.id),...patch}
    const number=next.number??p.number
    const name=(next.firstName??p.firstName)+' '+(next.lastName??p.lastName)
    if(numbers.has(number))throw Error('#'+number+' is assigned to both '+numbers.get(number)+' and '+name+'. Choose an unused number.')
    numbers.set(number,name)
    if(!Object.keys(patch).length)continue
    for(const k of Object.keys(next))if(p[k]===next[k])delete next[k]
    if(next.pitchMix&&repertoire(p).every((pitch,i)=>pitch.name===next.pitchMix[i]))delete next.pitchMix
    changes.push([p.id,next])
  }
  const written=[]
  try{
    for(const [id,next] of changes){
      const key=keyFor(id),before=localStorage.getItem(key)
      if(Object.keys(next).length)localStorage.setItem(key,JSON.stringify(next))
      else localStorage.removeItem(key)
      written.push([key,before])
    }
  }catch{
    for(const [key,before] of written.reverse()){
      try{
        if(before===null)localStorage.removeItem(key)
        else localStorage.setItem(key,before)
      }catch{cache.clear()}
    }
    throw Error('This browser could not save the roster. Check local storage permissions and space.')
  }
  for(const [id,next] of changes)cache.set(id,next)
  return originals.map(customize)
}

export function savePlayer(team,slot,input){
  if(!Number.isInteger(slot)||slot<0||slot>=16)throw Error('Select a player.')
  const updates=[]
  updates[slot]=input
  return saveRoster(team,updates)[slot]
}
