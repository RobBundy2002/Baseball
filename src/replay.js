// Record the last pitch as a sequence of immutable view samples. Replay never
// runs the AI, scoring, sound triggers, or franchise persistence a second time.
import {gaitLength} from './running.js'
import {hitNumbers} from './coverage.js'
import {homerPosition} from './flight.js'
import {thrownBall} from './fielding.js'
import {Game,clamp,mix} from './game.js'

function capture(g,clip){
  const p=g.play
  const play=p&&{
    ...p,token:clip.token,touches:p.touches?.slice(),
    runners:p.runners.map(r=>({...r})),throw:p.throw&&{...p.throw}
  }
  return Object.assign(Object.create(Game.prototype),{
    replay:true,featured:clip.featured,cameraId:clip.token,rosterGame:g.cameraId,opts:g.opts,teams:clip.teams,
    score:g.score.map(s=>({...s})),half:g.half,inning:g.inning,outs:g.outs,
    drill:g.drill,challenge:g.challenge,checkedSwing:g.checkedSwing,appeal:g.appeal,doubleSteal:g.doubleSteal,impact:g.impact,phase:g.phase,age:g.age,time:g.time,aim:g.aim,wind:g.wind,pitch:g.pitch,
    balls:g.balls,strikes:g.strikes,msg:g.msg,lead:g.lead,stealAt:g.stealAt,steal:g.steal,swing:g.swing,fielders:g.fielders.map(pos=>pos.slice()),play,ball:g.ball?.slice()??null,on:clip.on
  })
}
const interpolate=(v,w,f)=>v.map((value,i)=>mix(value,w[i],f))

// Preserve the deciding play and give both offenses room in the recap.
// Clips remain chronological, even after a lower-ranked clip is replaced.
export function selectHighlights(list,clip){
  const next=[...list,clip]
  if(next.length<=5)return next
  const value=c=>{
    if(c.deciding)return Infinity
    const onlyTeam=!next.some(o=>o!==c&&o.half===c.half)
    const onlyInning=!next.some(o=>o!==c&&o.inning===c.inning)
    return c.rank+(onlyTeam?16:0)+(onlyInning?2:0)
  }
  const scores=next.map(value)
  next.splice(scores.indexOf(Math.min(...scores)),1)
  return next
}
export class Replay {
  highlights=[]
  speed=.75
  angle='Director'
  record(g){
    if(g.phase==='live'&&g.play.dash?.pickoff&&!this.current){
      this.current={token:{},featured:new Set(),pitch:{name:'Pickoff',wind:0,travel:0},start:g.time,on:g.on.slice(),frames:[],
        teams:g.teams.map(team=>({...team,roster:team.roster.slice()}))}
    }
    if(g.phase==='delivery'&&(!this.current||!g.opts.multiplayer&&this.current.pitch!==g.pitch)){
      this.current={
        token:{},featured:new Set(),pitch:g.pitch,start:g.time,on:g.on.slice(),frames:[],
        teams:g.teams.map(team=>({...team,roster:team.roster.slice()}))
      }
    }
    const clip=this.current
    // Wait for the actual call before committing a strikeout or final score.
    if(!clip||g.decision?.automatic)return
    if(g.play){
      if(g.play.pickup)clip.featured.add(g.play.pickup.index)
      if(g.play.throw)clip.featured.add(g.play.throw.receiver)
    }
    const last=clip.frames.at(-1)
    // Keep possession changes and the first touch of a bag even when
    // they land between the usual 30 Hz field samples.
    const p=g.play,old=last?.play
    const changed=g.active&&p&&old&&(old.holder!==p.holder||
      old.throw?.from!==p.throw?.from||old.throw?.receiver!==p.throw?.receiver||
      !!old.tag?.touch!==!!p.tag?.touch||old.ground!==p.ground||
      p.runners.some((r,i)=>r.out!==old.runners[i]?.out||r.slide?.contact!==old.runners[i]?.slide?.contact))
    if(!last||last.phase!==g.phase||changed||g.time-last.time>=(g.active?.032:.015))clip.frames.push(capture(g,clip))
    if(g.phase==='result'){
      clip.duration=g.time-clip.start
      clip.walkoff=!!g.walkoff
      clip.infieldFilm=!!g.play&&!g.play.foul&&!g.play.homer&&g.play.launch<12
      if(clip.pitch.mph){
        clip.previous=this.lastPitches?.get(g.pitcher.id)
        this.lastPitches??=new Map()
        this.lastPitches.set(g.pitcher.id,{...clip.pitch})
      }
      const decision=clip.frames.find(f=>f.play?.ruling?.tag)
      if(decision)clip.review={at:decision.time-clip.start,base:decision.play.ruling.base}
      else{
        const close=clip.frames.find(f=>f.play?.pickup?.base&&f.play.runners.some(r=>
          Math.abs(r.pos-f.play.pickup.base)<.105&&(r.start!==f.play.pickup.base||r.slide)))
        if(close)clip.review={at:close.time-clip.start,base:close.play.pickup.base}
      }
      const receipt=clip.frames.find(f=>f.play?.pickup?.base)
      const touch=clip.frames.find(f=>f.play?.runners.some(r=>r.pos>=r.start+.97))
      const target=decision||receipt||touch
      if(target){
        const base=decision?.play.ruling.base||receipt?.play.pickup.base||
          touch.play.runners.find(r=>r.pos>=r.start+.97).start+1
        if(base>=1&&base<=4)clip.baseline={base,at:target.time-clip.start}
      }
      if(g.play?.homer){
        const p=g.play
        clip.duration+=p.followTime||0
        const peak=p.speed*Math.sin(p.launch*Math.PI/180)/10.6
        clip.arc={air:p.landing?.time??p.air,landing:p.landing?.point,height:Math.round(p.elev(peak)/.3048),distance:p.rangeFeet,
          points:Array.from({length:81},(_,i)=>{
            const t=i*(p.landing?.time??p.air)/80,d=p.flight(t)
            return [d*Math.sin(p.angle)+p.sourceX*clamp(1-t*2),p.elev(t),-d*Math.cos(p.angle)]
          })}
      }
      const contact=clip.frames.find(f=>f.play&&!f.play.dash&&!f.play.dropped)
      if(contact)clip.contact=contact.time-clip.start
      clip.verdict=g.escape||g.stealResult||g.msg
      const p=g.play
      const n=hitNumbers(p)
      clip.stats=n?[n.exit+' MPH exit',n.angle+'° launch',n.hang.toFixed(2)+' s hang'].join(' · '):''
      const impact=p?.wallContact??p?.collision
      if(impact&&clip.contact!=null){
        clip.impactAt=clip.contact+impact.at
        clip.stats=[p.wallContact?'At the wall':'Fielders converge',clip.stats].filter(Boolean).join(' · ')
      }
      clip.spectacular=!!(impact||p?.robbed||p?.caught&&(p.dive&&p.dive.index===p.catchIndex||p.jump&&p.jump.index===p.catchIndex)||p?.outs>1||p?.pickup?.scoop&&p.outs)
      clip.recap=p?.outs>1?'roundup-5':p?.caught?'roundup-6':p?.homer?'roundup-7':null
      clip.rank=g.walkoff?15:p?.homer||p?.insideHomer?12:p?.runs?8+p.runs:p?.outs>1?8:p?.dash?6:p?.hit?4:clip.spectacular?7:p?.dive?5:g.msg==='Strikeout'?3:1
      clip.scoreline=g.teams.map((team,i)=>team.id+' '+g.runs[i]).join(' · ')
      clip.label=g.label+' · '+g.hitter.lastName
      const fielders=[...new Set([p?.catchIndex,p?.holder,...(p?.touches||[])])]
        .filter(i=>Number.isInteger(i)&&i>=0&&i<=8).map(i=>g.defender(i))
      clip.participants=[g.hitter,g.pitcher,...fielders,...(p?.runners||[]).filter(r=>r.scored||r.out).map(r=>r.player)]
        .filter(o=>o?.id!=null).map(o=>({id:o.id,name:o.name}))
      clip.half=g.half;clip.inning=g.inning
      clip.deciding=!!g.walkoff||(!g.opts.practice&&g.inning>=g.opts.innings&&g.outs>=3&&
        (g.runs[1]>g.runs[0]||g.half===1&&g.runs[0]>g.runs[1]))
      if(clip.deciding||clip.rank>1||!this.highlights.length){
        this.highlights=selectHighlights(this.highlights,clip)
      }
      this.saved=clip
      this.current=null
    }
  }
  start(clip=this.saved){
    this.loopStart=this.loopEnd=null
    this.saved=clip
    if(this.baseline)this.speed=this.priorSpeed
    this.baseline=false;this.reviewSide=0;this.pitchLab=false;this.showArc=!!clip?.arc
    if(!this.saved)return
    // Use distance along the recorded route as the stride clock. Camera
    // cuts, seeking, and slow motion must all land on the same footfall.
    let previous
    for(const frame of clip.frames){
      if(frame.phase==='live'&&frame.fielders){
        frame.routeMeters??=frame.fielders.map(([x,z],i)=>{
          // A replay can cross delivery, live and result samples between
          // recorded frames. Keep the accumulated route distance through
          // those boundaries so the feet do not restart and slide.
          if(previous?.phase!=='live')return previous?.routeMeters?.[i]??0
          const [px,pz]=previous.fielders[i]
          return previous.routeMeters[i]+Math.hypot(x-px,z-pz)
        })
        // Integrate footfall phase over each segment. Dividing the entire
        // route by the latest stride length jumps phase under braking.
        frame.routeCycles??=frame.routeMeters.map((meters,i)=>{
          const start=previous?.routeCycles?.[i]??0
          if(!previous?.routeMeters||frame.time<=previous.time)return start
          const distance=meters-previous.routeMeters[i]
          return start+distance/gaitLength(Math.min(10,distance/(frame.time-previous.time)))
        })
      }
      previous=frame
    }
    this.index=0;this.time=0;this.playing=true;this.paused=false;this.discontinuity=true
  }
  seek(value){
    this.time=clamp(value,0,this.saved.duration)
    this.index=0;this.discontinuity=true
  }
  markLoop(){
    if(this.loopEnd!=null){this.loopStart=this.loopEnd=null;return 'Set in'}
    if(this.loopStart==null){this.loopStart=Math.min(this.time,Math.max(0,this.saved.duration-.1));return 'Set out'}
    this.loopEnd=Math.min(this.saved.duration,Math.max(this.loopStart+.1,this.time))
    this.seek(this.loopStart);this.paused=false
    return 'Clear loop'
  }
  advance(dt){
    const {frames,duration}=this.saved
    if(!this.paused)this.time+=dt*this.speed
    if(!this.paused&&this.loopEnd!=null&&this.time>=this.loopEnd)this.seek(this.loopStart)
    if(this.time>duration+.65){this.playing=false;return}
    const t=frames[0].time+this.time
    while(this.index+1<frames.length&&frames[this.index+1].time<=t)this.index++
    const a=frames[this.index],b=frames[this.index+1]
    if(!b||a.phase!==b.phase){
      const sample=Object.assign(Object.create(Game.prototype),a)
      if(a.routeMeters){
        sample.strides=a.routeMeters.map(meters=>({meters,pace:0,top:8}))
      }
      // Let the players complete the motion during the short end hold.
      if(!b&&a.phase==='result'){
        sample.age=Math.max(0,t-a.time)
        if(a.play?.homer)sample.ball=homerPosition(a.play,sample.age)
        sample.time=a.time+sample.age
      }
      return sample
    }
    const f=clamp((t-a.time)/(b.time-a.time))
    const copy=Object.assign(Object.create(Game.prototype),a)
    copy.time=t;copy.age=mix(a.age,b.age,f)
    const th=a.play?.throw,next=b.play?.throw
    const sameFlight=th&&next&&th.from===next.from&&th.base===next.base
    if(a.ball&&b.ball&&(!th||sameFlight))copy.ball=interpolate(a.ball,b.ball,f)
    copy.fielders=a.fielders.map((pos,i)=>interpolate(pos,b.fielders[i],f))
    if(a.routeMeters&&b.routeMeters){
      copy.strides=a.routeMeters.map((meters,i)=>{
        const distance=b.routeMeters[i]-meters
        const pace=distance/(b.time-a.time)
        if(!(pace>.08))return null
        const [x,z]=a.fielders[i],[tx,tz]=b.fielders[i]
        return {meters:meters+distance*f,pace:Math.min(10,pace),
          cycles:mix(a.routeCycles[i],b.routeCycles[i],f),heading:Math.atan2(tx-x,tz-z)}
      })
    }
    if(a.play){
      // On the final approach the next sample already belongs to the
      // receiver. Keep advancing the throw to the pocket until then.
      const flight=sameFlight?{...th,elapsed:mix(th.elapsed,next.elapsed,f)}:
        th?{...th,elapsed:Math.min(th.duration,th.elapsed+t-a.time)}:null
      if(flight&&!flight.carry&&flight.elapsed>=flight.setup)copy.ball=thrownBall(flight)
      let tag=a.play.tag
      const end=b.play.tag
      if(tag&&end&&tag.owner===end.owner&&tag.runner===end.runner){
        tag={...tag,sweep:mix(tag.sweep,end.sweep,f),glove:interpolate(tag.glove,end.glove,f),
          target:interpolate(tag.target,end.target,f)}
      }
      copy.play={...a.play,tag,throw:flight,runners:a.play.runners.map((r,i)=>{
        const next=b.play.runners[i]
        return {...r,pos:mix(r.pos,next.pos,f),meters:mix(r.meters??0,next.meters??0,f),
          velocity:mix(r.velocity??0,next.velocity??0,f)}
      })}
    }
    return copy
  }
}
