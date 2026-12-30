import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'

// Player IDs are stable server badges. Never store account keys, sockets,
// exhibition cards or private rosters in a season.
export function seasonTable(s){
  const rows=s.members.map((p,i)=>({...p,i,w:0,l:0,diff:0}))
  for(const g of s.games){
    if(g.final||g.win==null)continue
    rows[g.win].w++
    rows[g.win===g.a?g.b:g.a].l++
    const margin=g.forfeit?(g.win===g.a?1:-1):g.runs[0]-g.runs[1]
    rows[g.a].diff+=margin;rows[g.b].diff-=margin
  }
  return rows.sort((a,b)=>b.w-a.w||b.diff-a.diff||a.i-b.i)
}
export function schedule(n){
  const ids=Array.from({length:n},(_,i)=>i),games=[]
  if(n%2)ids.push(-1)
  for(let round=1;round<ids.length;round++){
    for(let i=0;i<ids.length/2;i++){
      const a=ids[i],b=ids.at(-1-i)
      if(a>=0&&b>=0)games.push(round%2?{a,b,round}:{a:b,b:a,round})
    }
    ids.splice(1,0,ids.pop())
  }
  return games.concat(games.map(({a,b,round})=>({a:b,b:a,round:round+ids.length-1})))
}
export function finishFixture(s,index,winner,runs,reason){
  const g=s.games[index]
  if(!g||g.win!=null||![0,1].includes(winner))return false
  Object.assign(g,{win:winner?g.b:g.a,runs:runs.slice(),forfeit:reason==='Forfeit'})
  if(g.final)s.champion=g.win
  else if(s.games.every(x=>x.win!=null)){
    const [first,second]=seasonTable(s)
    s.games.push({a:second.i,b:first.i,round:g.round+1,final:true})
  }
  return true
}
export function seasonDesk(dir=process.env.SLB_DATA_DIR||join(homedir(),'.local/share/slb-online'),send,unique,launch,busy){
  const path=dir&&join(dir,'seasons.json'),all=new Map(),connections=new Map(),playing=new Map()
  if(path)try{
    for(const s of JSON.parse(readFileSync(path,'utf8')))all.set(s.code,s)
  }catch(e){if(e.code!=='ENOENT')throw e}
  let saved=!!path
  function save(){
    if(!path)return
    try{
      mkdirSync(dir,{recursive:true,mode:0o700})
      writeFileSync(path+'.next',JSON.stringify([...all.values()]),{mode:0o600})
      renameSync(path+'.next',path);saved=true
    }catch{saved=false}
  }
  function show(s){
    const table=seasonTable(s),online=s.members.map(p=>connections.has(p.id))
    for(const [i,p] of s.members.entries()){
      const w=connections.get(p.id)
      if(w?.season!==s)continue
      const index=s.games.findIndex(g=>g.win==null&&(g.a===i||g.b===i))
      send(w,{type:'season',code:s.code,me:i,index,table,online,saved,games:s.games,champion:s.champion,
        ready:s.members.map(p=>connections.get(p.id)?.seasonReady??-1),active:playing.has(s.code+'-'+index)})
    }
  }
  function leave(w){
    const s=w.season
    if(!s)return
    connections.delete(w.profile.id)
    w.season=null;w.seasonReady=null
    show(s)
  }
  function handle(w,m,team){
    const deny=message=>send(w,{type:w.season?'notice':'error',message})
    if(!w.profile||w.room||busy(w))return deny('Finish your current game before entering a season.')
    const {id,name}=w.profile
    if(!w.season){
      if(connections.has(id))return deny('Season open in another tab.')
      const create=m.type==='season'
      if(create&&(all.size>=2048||[...all.values()].filter(s=>s.members[0]?.id===id&&s.champion==null).length>=8))return deny('Season hosting limit reached.')
      const s=create?{code:unique(),members:[],games:[]}:all.get(m.code)
      if(!s)return deny('Season not found.')
      if(!s.members.some(p=>p.id===id)){
        if(s.games.length||s.members.length>=8)return deny('Registration has closed.')
        if(s.members.some(p=>p.team===team))return deny('Club already taken. Choose another team in Play Now.')
        s.members.push({id,name,team});all.set(s.code,s);save()
      }
      connections.set(id,w);w.season=s
      return show(s)
    }
    const s=w.season,me=s.members.findIndex(p=>p.id===id)
    if(m.type==='lockSeason'&&!me&&!s.games.length&&s.members.length>=2){
      s.games=schedule(s.members.length);save()
    }
    if(m.type==='seasonReady'){
      const index=s.games.findIndex(g=>g.win==null&&(g.a===me||g.b===me))
      const g=s.games[index],key=s.code+'-'+index
      if(!g||index!==m.index||playing.has(key))return deny('This game is unavailable.')
      w.seasonReady=w.seasonReady===index?null:index
      const peers=[g.a,g.b].map(i=>connections.get(s.members[i].id))
      if(peers.every(p=>p?.season===s&&p.seasonReady===index&&!busy(p))){
        playing.set(key,true)
        for(const p of peers){
          p.team=s.members.find(x=>x.id===p.profile.id).team
          leave(p)
        }
        const room=launch(...peers,g.final?'Championship':'Season · Round '+g.round)
        room.fixture={s,index,key}
      }
    }
    show(s)
  }
  function release(room,winner,reason){
    if(!room.fixture)return
    const {s,index,key}=room.fixture
    delete room.fixture;playing.delete(key)
    if(winner!=null&&finishFixture(s,index,winner,room.match.game.runs,reason))save()
    show(s)
  }
  return {has:code=>all.has(code),handle,leave,release}
}
