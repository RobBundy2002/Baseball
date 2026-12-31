import {Game} from './game.js'

// The game state lives only on this origin. Restore references shared by
// baserunners and fielders, and rebuild the trajectory equations from inputs.
export function snapshot(game){
  const {cameraId,sound,stats,...state}=game
  return JSON.stringify({version:1,state,stats:[...stats]},(key,value)=>key==='race'?undefined:value)
}

export function restore(raw,sound){
  if(typeof raw!=='string'||raw.length>1000000)throw Error('Invalid save size')
  const {version,state,stats}=JSON.parse(raw,(key,value)=>{
    if(key==='__proto__'||typeof value==='string'&&/[<>"]/.test(value))throw Error('Invalid save data')
    return value
  })
  if(version!==1||!Number.isSafeInteger(state.inning)||state.inning<1||state.inning>999||!['ready','meter','delivery','live','result','change','visit'].includes(state.phase)||
    state.teams.length!==2||!state.teams.every(t=>t.roster.length===10)||!state.opts||state.opts.practice)throw Error('Invalid game save')
  const g=Object.assign(Object.create(Game.prototype),state,{cameraId:{},sound,stats:new Map(stats)})
  const byId=new Map(g.teams.flatMap(t=>[...t.roster,...t.bench,...t.pen]).map(p=>[p.id,p]))
  const person=p=>byId.get(p?.id)??p
  g.on=g.on.map(person)
  g.players=g.players.map(list=>list.map(person))
  const p=g.play
  if(p){
    for(const r of p.runners)r.player=person(r.player)
    if(p.dash){if(p.throw)p.dash.th=p.throw}
    else Object.assign(p,g.trajectory(p.speed,p.launch,p.initial,p.wall,p.conditions))
  }
  return g
}

const prefix='slb:game:1:'
const key=g=>prefix+(g.opts.franchise?g.opts.franchiseSlot??0:'exhibition')
export function saveGame(g){
  if(g.opts.stretchDemo||g.opts.mode||g.opts.universe||g.opts.multiplayer||g.opts.practice||g.phase==='final')return false
  try{localStorage.setItem(key(g),snapshot(g))}catch{return false}
  try{localStorage.setItem('slb:recent-game',key(g))}catch{}
  return true
}
export function discardGame(g){
  if(g.opts.stretchDemo||g.opts.mode||g.opts.universe||g.opts.multiplayer||g.opts.practice)return
  try{localStorage.removeItem(key(g))}catch{}
}
export function availableGames(canResume,sound){
  const list=[]
  for(const row of ['exhibition',0,1,2]){
    try{
      const raw=localStorage.getItem(prefix+row)
      if(!raw)continue
      const g=restore(raw,sound)
      if(!g.opts.franchise||canResume(g.opts))list.push(g)
    }catch{}
  }
  try{
    const recent=localStorage.getItem('slb:recent-game')
    list.sort((a,b)=>Number(key(b)===recent)-Number(key(a)===recent))
  }catch{}
  return list
}
