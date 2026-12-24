import {teams} from './data/teams.js'
import {originalRoster,saveRoster,validatePlayer,rosterFor} from './rosters.js'
import {nextMatch,parseSeason} from './franchise-engine.js'

const base='slb:franchise:v1'
const activeKey='slb:active-slot'
const key=n=>n===0?base:base+':'+n
const fallback=new Map()
const validSlot=n=>Number.isInteger(n)&&n>=0&&n<3
let active=0
try{
  const value=Number(localStorage.getItem(activeKey))
  if(validSlot(value))active=value
}catch{}

export const currentSlot=()=>active
export const temporary=()=>fallback.has(active)
export function selectSlot(n){
  if(!validSlot(n))return
  active=n
  try{localStorage.setItem(activeKey,String(n))}catch{}
}
export function read(n=active){
  if(!validSlot(n))return null
  if(fallback.has(n))return fallback.get(n)
  try{return parseSeason(localStorage.getItem(key(n)))}catch{return null}
}
export function save(s,n=active){
  if(!validSlot(n))return
  try{
    localStorage.setItem(key(n),JSON.stringify(s))
    fallback.delete(n)
  }catch{fallback.set(n,s)}
}
export function canResumeFranchise(opts){
  const s=read(opts.franchiseSlot??0)
  return !!(s&&opts.franchise&&opts.fixtureId&&nextMatch(s)?.fixtureId===opts.fixtureId)
}

export function createBackup(s,includeEdits=false){
  const bundle={version:2,franchise:s,edits:[]}
  if(includeEdits){
    // Export user-written overrides only. Do not serialize athletes or audio.
    for(const team of teams)originalRoster(team).forEach((p,i)=>{
      const raw=localStorage.getItem('slb:player:v1:'+p.id)
      if(!raw)return
      const patch=validatePlayer(JSON.parse(raw))
      delete patch.race
      if(patch.track==='custom')delete patch.track
      if(Object.keys(patch).length)bundle.edits.push([team.index,i,patch])
    })
  }
  return JSON.stringify(bundle)
}

export function prepareBackup(text){
  if(text.length>5000000)throw Error('Use a backup smaller than 5 MB.')
  const bundle=JSON.parse(text)
  const s=parseSeason(JSON.stringify(bundle.franchise))
  if(bundle.version!==2||!s||!Array.isArray(bundle.edits)||bundle.edits.length>800)throw Error('Invalid franchise backup.')
  const changes=new Map()
  for(const [club,slot,source] of bundle.edits){
    if(!Number.isInteger(club)||!teams[club]||!Number.isInteger(slot)||slot<0||slot>15)throw Error('Invalid player in backup.')
    if(!changes.has(club))changes.set(club,Array(16).fill(null))
    const batch=changes.get(club)
    if(batch[slot])throw Error('Duplicate roster slot.')
    const patch=validatePlayer(source)
    delete patch.race
    if(patch.track==='custom')delete patch.track
    batch[slot]=patch
  }
  return {s,changes,count:bundle.edits.length}
}

export function restoreBackup({s,changes},includeEdits=false){
  const written=[]
  if(includeEdits){
    try{
      for(const [club,patches] of changes){
        const team=teams[club],before=rosterFor(team)
        saveRoster(team,patches)
        written.push([team,before])
      }
    }catch(error){
      for(const [team,before] of written.reverse())saveRoster(team,before)
      throw error
    }
  }
  s.id=globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
  save(s)
  return s
}

export function downloadBackup(s,withEdits){
  const file=new Blob([createBackup(s,withEdits)],{type:'application/json'})
  const link=document.createElement('a')
  link.download='SLB-'+teams[s.club].id+'-season-'+s.year+'.json'
  link.href=URL.createObjectURL(file)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1500)
}
