import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'

export const chats=['Good luck!','Nice pitch!','Great play!','What a catch!','Close one!','Good game!','One more?','Back in a minute.']
export function elo(a,b,won){
  const points=Math.round(28*(Number(won)-1/(1+10**((b-a)/400))))
  return [a+points,b-points]
}
// The bearer credential never goes to another player or into a save.
export function league(dir=process.env.SLB_DATA_DIR||join(homedir(),'.local/share/slb-online')){
  const table=new Map(),online=new Map()
  const path=dir&&join(dir,'players.json')
  if(path){
    try{for(const p of JSON.parse(readFileSync(path,'utf8')))table.set(p.id,p)}
    catch(e){if(e.code!=='ENOENT')throw e}
  }
  function save(){
    if(!path)return
    try{
      mkdirSync(dir,{recursive:true,mode:0o700})
      writeFileSync(path+'.new',JSON.stringify([...table.values()].filter(p=>p.history.length)),{mode:0o600})
      renameSync(path+'.new',path)
    }catch{console.warn('Could not save player standings')}
  }
  function identify(auth){
    if(typeof auth?.key!=='string'||!/^([a-f0-9]{64})$/.test(auth.key))return
    const id=createHash('sha256').update(auth.key).digest('hex').slice(0,16)
    if(!table.has(id)&&table.size>=20000)return
    const p=table.get(id)||{id,rating:1200,w:0,l:0,history:[]}
    p.name=typeof auth.name==='string'&&/^[\p{L}\p{N} ._-]{2,20}$/u.test(auth.name)?auth.name:'Slugger '+id.slice(-4)
    p.avatar=Number.isInteger(auth.avatar)&&auth.avatar>=0&&auth.avatar<50?auth.avatar:0
    table.set(id,p)
    return p
  }
  const badge=p=>p&&({id:p.id,name:p.name,avatar:p.avatar,rating:p.rating,w:p.w,l:p.l})
  const presence=(ws,p)=>{
    online.set(ws,p)
    ws.once('close',()=>online.delete(ws))
  }
  function directory(ws,p,ids){
    const active=new Set([...online.values()].map(x=>x.id))
    const friends=(Array.isArray(ids)?ids:[]).slice(0,40).map(id=>({...badge(table.get(id)),id,online:active.has(id)}))
    ws.send(JSON.stringify({type:'directory',player:p,friends,
      leaders:[...table.values()].filter(p=>p.history.some(x=>x.ranked)).sort((a,b)=>b.rating-a.rating).slice(0,10).map(badge)}))
  }
  function settle(r,winner,reason){
    const ps=r.players
    if(!ps.every(Boolean)||ps[0]===ps[1])return
    const g=r.match.game
    const ratings=r.ranked?elo(ps[0].rating,ps[1].rating,winner===0):null
    for(const [i,p] of ps.entries()){
      const change=ratings?ratings[i]-p.rating:0
      p.rating+=change;p[i===winner?'w':'l']++
      p.history.unshift({at:Date.now(),vs:ps[1-i].name,id:ps[1-i].id,score:g.runs,clubs:g.teams.map(t=>t.id),
        side:i,win:winner===i,ranked:!!r.ranked,change,reason,mode:g.opts.onlineDerby?'Derby':r.cup?'Cup':'Game'})
      p.history.length=Math.min(50,p.history.length)
    }
    save()
  }
  return {settle,badge,presence,directory,identify}
}

export function lineup(raw){
  if(!Array.isArray(raw)||raw.length!==10)return
  const team=[]
  for(const p of raw){
    if(typeof p?.name!=='string'||!/^[\p{L} .’'\-]{2,49}$/u.test(p.name))return
    const person={name:p.name}
    for(const k of ['contact','arm','speed','power','field']){
      if(!Number.isInteger(p[k])||p[k]<1||p[k]>99)return
      person[k]=p[k]
    }
    for(const k of ['bats','throws'])if(['L','R'].includes(p[k]))person[k]=p[k]
    if(['man','woman'].includes(p.model))person.model=p.model
    team.push(person)
  }
  return team
}
