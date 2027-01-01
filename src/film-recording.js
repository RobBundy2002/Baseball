import {Replay} from './replay.js'
import {trajectory} from './flight.js'

// Save the original view samples, never a second simulation. Store only league
// IDs for people, not textures, audio, roster edits or the live game object.
export function recordFinish(clip,box){
  const last=clip?.frames?.at(-1)
  if(!last||last.phase!=='result'||!clip.deciding||!clip.duration||
    clip.teams[0].index!==box.a||clip.teams[1].index!==box.b||
    last.score.some((v,i)=>v.runs!==box.runs[i]))return
  const frames=clip.frames.map(frame=>{
    const {teams,opts,featured,cameraId,rosterGame,pitch,on,routeMeters,routeCycles,play,...sample}=frame
    if(play){
      const {token,runners,...state}=play
      sample.play={...state,runners:runners.map(({player,...r})=>({...r,who:player?.uid}))}
    }
    return sample
  })
  const squads=clip.teams.map(({roster,order})=>({order,ids:roster.map(p=>p.uid)}))
  if(squads.some(t=>t.ids.some(id=>!Number.isInteger(id))))return
  const {duration,contact,pitch}=clip
  return JSON.stringify({version:1,frames,squads,duration,contact,pitch,on:clip.on.map(p=>p?.uid),featured:[...clip.featured]},
    (key,value)=>value?.uid!=null&&value?.name?{leagueId:value.uid}:value)
}
export function recordedFinish(shot,g){
  const data=(shot.final||shot.walkoff)&&shot.game.recording
  if(!data)return
  try{
    const clip=JSON.parse(data,(_,value)=>value?.leagueId!=null?shot.people[value.leagueId]:value)
    if(clip.version!==1||!clip.frames.length)return
    const teams=clip.squads.map(({ids,order},i)=>({...g.teams[i],order,roster:ids.map(id=>filmPlayer(shot,id))}))
    if(teams.some(t=>t.roster.some(p=>!p)))return
    const on=clip.on.map(id=>id==null?null:filmPlayer(shot,id))
    const featured=new Set(clip.featured),token={}
    let flight
    for(const frame of clip.frames){
      Object.assign(frame,{teams,on,featured,cameraId:token,rosterGame:g.cameraId,opts:g.opts,pitch:clip.pitch,replay:true,infieldFilm:true,replayAngle:'Director'})
      const p=frame.play
      if(!p)continue
      p.token=token
      if(p.speed!=null){
        flight??=trajectory(p.speed,p.launch,p.initial,p.wall,p.conditions)
        Object.assign(p,{flight:flight.flight,elev:flight.elev,range:flight.range})
      }
      for(const r of p.runners)r.player=filmPlayer(shot,r.who)
    }
    const replay=new Replay()
    replay.start(clip)
    replay.speed=1
    return replay
  }catch{
    // Older or incomplete recordings still have their official box score.
    return
  }
}
export function filmPlayer(shot,id){
  const p=shot.people[id]
  if(!p)return
  const archived=shot.game.numbers?.[id]
  return archived==null?p:{...p,number:archived}
}
