import {filmPlayer,recordedFinish} from './film-recording.js'
import {rosterFor} from './rosters.js'
import {walkoffMoment,defensiveMoment} from './cup-walkoff.js'
import {Game} from './game.js'
import {teams} from './data/teams.js'
import {planSwing,impactTime} from './batting.js'
import {conditions,trajectory} from './flight.js'
import {fence} from './data/parks.js'

// Reconstruct from an archived box. Never pass the league's live game or
// write stats back to the league. Old saves only contain hit type and spray.
import {Replay} from './replay.js'
export function clubFilmGame(shot,attempt=0){
  const {game,people,side,batter,pitcher,inning,type,angle,feet}=shot
  const clubs=[game.a,game.b].map((index,i)=>{
    const team=teams[index],roster=team.roster.slice()
    const used=new Set()
    for(const [uid,which] of game.players||[]){
      const p=filmPlayer(shot,uid)
      if(which!==i||!p||used.has(p.pos))continue
      used.add(p.pos);roster[p.pos]=p
    }
    if(i===side&&people[batter])roster[Math.min(8,people[batter].pos)]=filmPlayer(shot,batter)
    if(i!==side&&people[pitcher])roster[9]=filmPlayer(shot,pitcher)
    const uniform=p=>{
      if(!p.custom||!teams[p.homeClub])return p
      const local=rosterFor(teams[p.homeClub]).find(q=>q.name===p.name)
      return local?{...p,...local,uid:p.uid,id:p.id,number:p.number,localId:local.id,custom:true}:p
    }
    const reserves=[]
    return {...team,roster:roster.map(uniform),reserves}
  })
  const opts={awayKit:'away',homeKit:'home',away:clubs[0],home:clubs[1],user:side,level:1,innings:9,time:shot.cup?2:1,...game.kits,mode:{squads:true,kind:'film'}}
  const g=new Game(opts,()=>{})
  // Reconstructed line scores can include runs scored later in the inning.
  // Require the archived winning play and its earned bases, never just a lead.
  const earned={Single:1,Double:2,Triple:3}[type]||0
  Object.defineProperty(g,'canWalkOff',{get(){
    return !!shot.walkoff&&(!earned||(this.play?.runners.at(-1)?.pos??0)>=earned)
  }})
  g.infieldFilm=shot.final||/ground out/i.test(type)
  g.replay=true;g.replayAngle=shot.camera||'Director';g.half=side;g.inning=inning
  for(const [i,t] of g.teams.entries()){
    const slot=clubs[i].roster.findIndex(p=>p.uid!=null&&p.uid===(i===side?batter:pitcher))
    if(slot<0)continue
    const want=clubs[i].roster[slot].number,current=t.roster[slot]
    const other=t.roster.find(p=>p.number===want)
    if(other)other.number=current.number
    current.number=want
  }
  g.score[side].order=Math.max(0,g.offense.roster.findIndex(p=>p.uid===batter))
  g.score.forEach((row,i)=>{
    row.byInning=(game.innings?.[i]||[]).slice(0,inning-1+(i<side?1:0))
    row.runs=row.byInning.reduce((a,b)=>a+b,0)
  })
  // The archived line score stops at the previous completed inning. On
  // the final out the score may already include runs from this half.
  if(shot.final&&shot.out)g.score.forEach((row,i)=>row.runs=game.runs[i])
  if(shot.walkoff)g.score[1].runs=g.score[0].runs
  if(shot.runner!=null&&shot.runner!==batter&&people[shot.runner])g.on[2]=filmPlayer(shot,shot.runner)
  if((shot.walkoff||type==='Sacrifice fly')&&type!=='Home run'&&!g.on[2])g.on[2]=g.offense.roster[(g.score[side].order+8)%9]
  if(shot.walkoff&&earned>1){g.on[3-earned]=g.on[2];g.on[2]=null}
  if(shot.walkoff&&type==='Walk')for(let i=0;i<2;i++)g.on[i]=g.offense.roster[(g.score[side].order+7-i)%9]
  if(shot.out)g.outs=2
  if(type==='Strikeout')g.strikes=2
  if(type==='Walk')g.balls=3
  g.prepare()
  g.pitchId=(shot.variant||0)%g.arsenal.length
  g.deliver()
  const p=g.pitch
  p.x=type==='Walk'?1.4:[.08,-.47,.53,-.25][(shot.variant||0)%4];p.y=[-.08,.23,-.52,.62][(shot.variant||0)%4]
  if(type!=='Walk')g.swing=planSwing(p,p.wind+p.travel-impactTime,[p.x,p.y],type==='Home run')
  g.contact=()=>{
    if(type==='Strikeout'||type==='Walk'){
      if(type==='Strikeout')g.outs++
      if(type==='Walk')return g.awardFirst('Walk','Ball four')
      g.msg=type;g.set('result');return
    }
    const sign=Math.sign(angle)||((batter||0)%2?1:-1)
    const gap=[17,20,15,42,38,13,22][attempt]
    const extra=type==='Double'||type==='Triple'
    const single=type==='Single'||type==='Error'
    let aim=Math.max(-43,Math.min(43,angle||0))
    if(extra)aim=sign*(attempt?gap:Math.abs(aim)>36?41:17)
    if(single&&attempt)aim=sign*[0,16,37,9,23,41,19][attempt]
    if(shot.out&&attempt)aim=sign*[0,28,15,34,6,21,13][attempt]
    let a=aim*Math.PI/180
    const homer=type==='Home run',fly=type==='Fly out'||type==='Sacrifice fly'
    // Archived outs must have a reachable landing spot even when the
    // older box contains only an out type and no reliable spray angle.
    let depth=feet*.3048
    if(fly){
      const slot=people[shot.fielder]?.pos
      const index=slot>=1&&slot<=7&&type!=='Sacrifice fly'?slot+1:angle< -15?6:angle>15?8:7
      const [x,z]=g.fielders[index]
      a=Math.max(-.74,Math.min(.74,Math.atan2(x,-z)+.028))
      depth=Math.hypot(x,z)+(type==='Sacrifice fly'?14:-2)
    }
    const degrees=homer?30+attempt%3:fly?49:shot.out?0:single?[10,8,12,6,11,8,9][attempt]:16+attempt%3
    const wall=fence(opts.home,a)
    const target=homer?Math.max(wall+13+attempt*2,feet*.3048):single?
      Math.min(52,Math.max(38,depth*(1-attempt*.03))):extra?
      Math.min(wall-5,Math.max(wall-22,depth+attempt*2)):Math.min(wall-8,depth)
    const env=conditions(opts.home,a,g.time,0);env.spin=Math.max(-1750,Math.min(2700,(degrees-6)*69+.92*310))
    let lo=12,hi=62
    for(let i=0;i<12;i++){
      const speed=(lo+hi)/2
      if(trajectory(speed,degrees,g.ball[1],wall,env).distance>target)hi=speed
      else lo=speed
    }
    g.startPlay(a,shot.out&&!fly?29+attempt%4:(lo+hi)/2,degrees,.92)
    const hitter=g.play.runners.at(-1)
    if(extra){
      hitter.goal=type==='Triple'?3:2
      hitter.sent=true
      hitter.slideStyle='feet'
      // A relay back through the middle keeps the throw and runner visible.
      if(attempt>=2)g.bestThrow=()=>g.play.holder>=6?2:0
    }
    if(shot.out||type==='Sacrifice fly')g.play.recordedOut=true
    if(type==='Sacrifice fly'){
      g.play.tagUp=true
      if(attempt>0)g.bestThrow=()=>g.play.holder>=6?2:0
    }
    if(shot.walkoff&&g.play)for(const r of g.play.runners){
      if(r.start>0){
        const tag=type==='Sacrifice fly'
        r.sent=!tag;r.goal=tag?3:4
        if(tag){r.pos=3;r.velocity=0}
      }
    }
  }
  return g
}

// Resolve reconstructed plays off-screen. Only show a complete, verified play.
// An archived single can never be replaced by an out from a new dice roll.
const basesByType={Single:1,Double:2,Triple:3,'Home run':4}
export function matchesPlay(shot,g){
  if(g.phase!=='result')return false
  const p=g.play,runner=p?.runners?.at(-1),bases=basesByType[shot.type]
  if(shot.type==='Strikeout')return g.msg==='Strikeout'
  if(shot.type==='Walk')return g.msg==='Walk'
  if(!p)return false
  if(bases===4)return !!p.homer
  if(shot.walkoff&&!p.runs)return false
  if(bases)return p.ground&&!p.caught&&!p.homer&&!runner.out&&runner.pos>=bases&&runner.pos<bases+1
  if(shot.type==='Sacrifice fly')return !!p.caught&&p.runs>0
  if(shot.type==='Fly out')return !!p.caught
  if(shot.out)return !!runner.out&&!p.caught
  return !runner.out&&!p.caught
}
export function prepareFilmPlay(shot){
  const initial=clubFilmGame(shot)
  const saved=recordedFinish(shot,initial)
  if(saved)return {replay:saved,recorded:true}
  const keys=new Set()
  for(let tryNo=0;tryNo<7;tryNo++){
    const g=tryNo?clubFilmGame(shot,tryNo):initial
    const replay=new Replay()
    replay.record(g)
    for(let i=0;i<90*19&&g.phase!=='result';i++){
      g.tick(1/90,keys)
      replay.record(g)
      if(g.play?.caught&&basesByType[shot.type]||g.play?.runners.at(-1)?.out&&!shot.out&&shot.type!=='Sacrifice fly'&&shot.type!=='Strikeout')break
    }
    if(!matchesPlay(shot,g)||!replay.saved)continue
    replay.start()
    replay.speed=1
    return {replay,recorded:false,tryNo}
  }
  return null
}
export function screenHonor(view,frame,slide,done){
  const home=teams[slide.team],away=teams[(slide.team+1)%teams.length]
  const g=new Game({home,away,level:1,innings:9,time:slide.ceremony==='ring'?0:2,user:1,mode:{kind:'film',squads:true}},()=>{})
  g.phase='final';g.replay=true;g.tribute=slide;g.ceremony=.001
  view.setPark(teams[slide.venue]??home,g.opts.time)
  const source=view.renderer.domElement,canvas=document.createElement('canvas')
  canvas.width=source.width;canvas.height=source.height
  const ctx=canvas.getContext('2d',{alpha:false})
  frame.classList.add('story-live')
  frame.querySelector('.story-mark').replaceWith(canvas)
  let last=0,raf,paused=false
  function render(now){
    if(!frame.isConnected)return
    if(paused){last=0;raf=requestAnimationFrame(render);return}
    const dt=last?Math.min(.06,(now-last)*.001):.001
    last=now;g.time+=dt;g.ceremony+=dt
    view.render(g,g.time,dt)
    ctx.drawImage(source,0,0,canvas.width,canvas.height)
    if(g.ceremony>Math.max(6.7,slide.text.length*.052))done()
    else raf=requestAnimationFrame(render)
  }
  raf=requestAnimationFrame(render)
  return {pause(value){paused=value},stop(){cancelAnimationFrame(raf)}}
}
function filmSound(media){
  const {muted=false,crowd=1}=media??{}
  const sounds=new Map()
  function play(name,volume){
    if(muted||volume<=0)return
    if(!sounds.has(name))sounds.set(name,new Audio(import.meta.env.BASE_URL+'sounds/'+name+'.wav'))
    const element=sounds.get(name)
    element.volume=Math.min(1,volume)
    element.loop=name==='crowd'
    if(!element.loop)element.currentTime=0
    element.play().catch(()=>{})
  }
  return {
    open(){play('crowd',.13*crowd)},
    hit(){play('bat',.48)},
    catch(){play('mitt',.31)},
    cheer(){play('cheer',.35*crowd)},
    pause(value){
      for(const element of sounds.values()){
        if(value)element.pause()
        else if(!element.ended)element.play().catch(()=>{})
      }
    },
    stop(){for(const element of sounds.values())element.pause()}
  }
}
export function screenPlay(view,frame,shot,done,onContact,onLift,onVictory,media){
  const prepared=prepareFilmPlay(shot)
  if(!prepared){
    // If a saved box can't support a faithful replay, keep the official
    // result visible. The hold must pause and resume like a rendered play.
    const banner=shot.banner
    if(banner)for(const [tag,value] of [['small',banner.kicker],['h2',banner.title],['p',banner.text]]){
      frame.querySelector('.story-words '+tag).textContent=value
    }
    const label=document.createElement('small')
    label.className='story-tag';label.textContent='Scorebook · '+shot.type
    frame.append(label)
    let remaining=4700,start=performance.now(),timer=setTimeout(done,remaining)
    return {stop(){clearTimeout(timer)},pause(flag){
      if(flag){clearTimeout(timer);remaining=Math.max(1,remaining-performance.now()+start)}
      else{start=performance.now();timer=setTimeout(done,remaining)}
    }}
  }
  const {replay:recording,recorded}=prepared
  const homer=!!recording.saved.frames.at(-1)?.play?.homer
  let called=false
  let g=recording.advance(0)
  view.setPark(g.opts.home,g.opts.time)
  const source=view.renderer.domElement
  const canvas=document.createElement('canvas')
  canvas.width=source.width;canvas.height=source.height
  const ctx=canvas.getContext('2d',{alpha:false})
  frame.classList.add('story-live')
  frame.querySelector('.story-mark').replaceWith(canvas)
  const tag=document.createElement('small')
  tag.className='story-tag'
  tag.textContent=(recorded?'Recorded play':'3D reconstruction')+' · '+g.label
  frame.append(tag)
  let last=0,raf,stopped=false,paused=false,contact=false,finish=false
  const audio=filmSound(media)
  audio.open()
  let touches=0
  const celebrate=!!(shot.final||shot.walkoff)
  function beginFinish(){
    finish=true
    g.ceremony=.001
    g.gameWin=!shot.final
    g.cupRoster=(shot.champions||[]).map(id=>filmPlayer(shot,id)).filter(Boolean)
    if(shot.walkoff){
      g.cupWalkoff=walkoffMoment(g,{...shot,finishType:shot.type})
      if(g.gameWin)g.cupWalkoff.duration=g.cupWalkoff.arrival+7.5
    }
    else g.cupDefense=defensiveMoment(g)
    g.score.forEach((row,i)=>row.runs=shot.game.runs[i])
    g.phase='final'
    tag.textContent=shot.final?(shot.walkoff?'States Cup · Walk-off':'States Cup · Final out'):'Walk-off win · '+g.label
    const words=frame.querySelector('.story-words')
    const banner=shot.final&&shot.banner||{kicker:'Final · '+g.teams.map((t,i)=>t.id+' '+shot.game.runs[i]).join('  /  '),
      title:g.teams[1].nickname+' win',text:g.hitter.name+' · '+shot.type}
    words.querySelector('small').textContent=banner.kicker
    words.querySelector('h2').textContent=banner.title
    words.querySelector('p').textContent=banner.text
    // The win call starts only after the deciding frame is on screen.
    audio.cheer()
  }
  function render(now){
    if(stopped||!frame.isConnected)return
    if(paused){last=0;raf=requestAnimationFrame(render);return}
    const dt=last?Math.min(.06,(now-last)*.001):.001,wasFinished=finish
    last=now
    if(finish){
      const cue=g.cupDefense?.liftAt??(g.cupWalkoff?.arrival||0)+6
      if(shot.final&&g.ceremony<cue&&g.ceremony+dt>=cue)onLift?.()
      g.ceremony+=dt;g.time+=dt
    }else{
      const distance=homer&&g.ball&&g.play?Math.hypot(g.ball[0],g.ball[2])-g.play.wall:-100
      const crossing=Math.max(0,Math.min(1,(distance+12)/12))
      g=recording.advance(dt*(1-.33*crossing*crossing*(3-2*crossing)))??g
      g.replayAngle=shot.camera||'Director'
      g.filmFlight=homer
      g.infieldFilm=homer||shot.final||!!recording.saved.infieldFilm
      if(!contact&&g.phase!=='delivery'){
        contact=true
        if(g.play&&!g.play.dash&&!g.play.dropped)audio.hit()
        else if(/strikeout|walk/i.test(shot.type))audio.catch()
      }
      // The crack is immediate. Wait for the ball to clear the wall before the call.
      if(contact&&!called&&(!homer||g.play?.homer)){
        called=true
        onContact()
      }
      if(g.play?.touches?.length>touches){
        touches=g.play.touches.length
        audio.catch()
      }
      g.impactOffset=recording.time-(recording.saved.contact??0)
      g.contactCam=false
      if(celebrate&&recording.time>=recording.saved.duration)beginFinish()
    }
    view.render(g,g.time,dt)
    ctx.drawImage(source,0,0,canvas.width,canvas.height)
    if(finish&&!wasFinished)onVictory?.()
    const end=celebrate?finish&&g.ceremony>=(g.cupWalkoff?.duration||g.cupDefense?.duration||10.4):
      recording.time>=recording.saved.duration+.56
    if(end){
      audio.stop()
      done()
    }
    else raf=requestAnimationFrame(render)
  }
  raf=requestAnimationFrame(render)
  return {stop(){stopped=true;audio.stop();cancelAnimationFrame(raf)},pause(value){
    paused=value;audio.pause(value)
  }}
}
