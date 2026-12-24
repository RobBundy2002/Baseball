// One local recording, sliced on silence. Never send a roster to a voice service.
export function createBooth(){
  let context,buffer,source,last,generation=0
  function stop(){
    generation++
    if(source){source.stop();source=null}
  }
  function call(index,force=false){
    if(index==null||!window.AudioContext||!force&&(source||last===index))return
    if(!context)context=new AudioContext()
    context.resume().catch(()=>{})
    if(!buffer)buffer=fetch(import.meta.env.BASE_URL+'sounds/booth.wav')
      .then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
    stop()
    const token=generation
    buffer.then(data=>{
      if(token!==generation)return
      last=index
      const voice=context.createBufferSource(),volume=context.createGain()
      voice.buffer=data
      source=voice
      volume.gain.value=.83
      voice.connect(volume).connect(context.destination)
      voice.onended=()=>{if(source===voice)source=null}
      voice.start(0,index*1.8,1.795)
    }).catch(()=>{buffer=null})
  }
  return {stop,call}
}

export function cue(g){
  if(g.phase==='final')return 18
  if(g.phase==='ready'&&g.balls===3&&g.strikes===2)return 19
  if(g.phase==='live'&&g.play?.dash&&!g.play.dash.pickoff)return 12
  if(g.phase!=='result')return
  if(g.play?.dash)return g.play.outs?14:13
  if(g.play?.homer)return g.play.runners.length===4?17:16
  if(g.play?.outs===2)return 11
  if(g.outs===3)return 15
  if(g.play?.hit)return g.play.runners.at(-1).pos>=2?9:8
  if(g.play?.caught)return 10
  if(g.msg==='Strikeout')return 6
  if(g.msg==='Walk')return 7
  if(g.escape||g.score[1-g.half].pitches%3!==1)return
  if(g.msg==='Called strike'&&Math.abs(g.pitch.x)>.72&&g.pitch.x*(g.hitter.bats==='L'?-1:1)>0)return 3
  if(g.msg==='Ball')return 4
  if(g.msg==='Foul ball')return 5
  if(g.swing&&!g.play)return 2
}

export function starOfGame(game){
  const index=game.runs[1]>game.runs[0]?1:0
  return game.players[index].map(player=>{
    const s=game.stat(player)
    const score=s.h*2+s.hr*2+s.rbi*2+s.r+s.sb+s.doubles+s.triples*2+s.so*.85+s.outs*.4-s.ra*2+s.assists*.4
    const summary=s.pitches?[Math.floor(s.outs/3)+'.'+s.outs%3+' IP',s.so+' K',s.ra+' R']:[s.h+' FOR '+s.ab,s.rbi+' RBI',s.hr+' HR']
    return {player,score,summary:summary.join(' · ')}
  }).sort((a,b)=>b.score-a.score)[0]
}
