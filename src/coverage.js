import {projection} from './league-race.js'
import {pitchBreak} from './batting.js'
import {teams} from './data/teams.js'
import {schedule} from './franchise-engine.js'
import {simulateGame} from './franchise-stats.js'
import {random} from './ground.js'
import {dayNumber} from './telecast-data.js'

export function forecast(clubs){
  const ratings=clubs.map(({roster})=>{
    const avg=k=>Math.round(roster.slice(0,9).reduce((sum,b)=>sum+b[k],0)/9)
    return [avg('contact'),avg('power'),avg('field'),roster[9].arm]
  })
  const value=([bat,power,glove,arm])=>.3*bat+.24*power+.14*glove+.32*arm
  const home=Math.round(100/(1+Math.exp((value(ratings[0])-value(ratings[1])-1.2)/13)))
  return {ratings,odds:[100-home,home]}
}

// The broadcast clock is the user's inning. Never read the next half-inning
// or the result of an unfinished game, even when the simulation has it.
export function leagueSlate(g){
  const halves=2*(g.inning-1)+g.half
  return (g.opts.leagueScores||[]).map(({a,b,away,home,innings,series,reports})=>{
    const seen=innings.map((a,i)=>a.slice(0,Math.floor((halves+1-i)/2)))
    const score=seen.map(a=>a.reduce((sum,n)=>sum+n,0))
    const length=innings[0].length+innings[1].length
    const final=halves>=length
    const i=1-g.half
    const runs=halves>0&&halves<=length?seen[i].at(-1)||0:0
    const gap=score[i]-score[1-i]
    const change=runs>0&&gap>=0&&gap<=runs
    const label=final?'Final':halves===0?'Top 1':(g.half?'Mid ':'End ')+(g.inning-1+g.half)
    const event=final&&halves===length?'Final':change?(gap?'Lead change':'Tied up'):runs?runs+' scored':''
    return {a,b,clubs:[away,home],score,series,label,event,final,report:reports?.[halves],priority:
      halves>length?-1:(change?10:0)+(event?3:0)+runs+(Math.abs(gap)<=1?2:0)}
  })
}
export function leagueCutIn(g){
  if(!g.opts?.leagueScores?.length||g.rainDelay||g.inning===7&&g.half)return ''
  const escape=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
  const half=(g.inning-1)*2+g.half
  const wire=g.opts.tradeWire?.[half-1]
  if(wire)return '<span class="sln-update"><b>Trade wire</b> '+escape(wire)+'</span>'
  const board=leagueSlate(g),race=projection(g,board)
  const weight=m=>m.priority+(m.report?4:0)+(race?.changes.some(i=>i===m.a||i===m.b)?6:0)
  const slate=board.filter(m=>m.priority>=0).sort((a,b)=>weight(b)-weight(a))
  if(race&&slate.length&&(g.inning>=7||!g.half)){
    const game=slate[0]
    return '<span class="sln-update"><b>'+(g.opts.race.day===99?'Final day':'Playoff race')+'</b> '+
      game.clubs[0]+' '+game.score[0]+' / '+game.clubs[1]+' '+game.score[1]+' · '+game.label+
      (game.report?' · '+escape(game.report):'')+'<br>Projected · '+escape(race.text)+'</span>'
  }
  const top=slate[0]
  if(!top||!top.event&&(!g.opts.postseason||g.half)||!g.opts.postseason&&(g.half||g.inning%3!==1))return ''
  const {clubs:[a,b],score:[x,y],event,series,label}=top
  return '<span class="sln-update"><b>'+(g.opts.postseason?'Playoff update':'Around the league')+
    '</b> '+a+' '+x+'  /  '+b+' '+y+' · '+label+(event&&event!==label?' · '+event:'')+(series&&!top.final?' · '+series:'')+(top.report?' · '+escape(top.report):'')+'</span>'
}

// One simulated day per match, independent of live play and franchise saves.
const slates=new WeakMap()
export function scoreSlate(g,day=dayNumber()){
  if(g.opts?.leagueScores)return leagueSlate(g)
  if(!slates.has(g)){
    const games=schedule(day%49).filter(pair=>pair.every(i=>g.teams.every(t=>t.index!==i)))
    slates.set(g,games.map(([a,h])=>{
      const lines=[]
      const {runs}=simulateGame(teams[a],teams[h],9,random(day*71+a),null,(inning,side,score)=>{
        lines[2*(inning-1)+side]=score
      })
      return {clubs:[teams[a].id,teams[h].id],lines,runs}
    }))
  }
  const progress=2*(g.inning-1)+g.half
  return slates.get(g).map(({clubs,lines,runs},i)=>{
    const slot=Math.max(0,progress+(i%5)-1)
    const final=slot>=lines.length||g.phase==='final'
    return {clubs,score:final?runs:lines[slot-1]||[0,0],label:final?'Final':(slot%2?'Bot ':'Top ')+(1+Math.floor(slot/2))}
  })
}
export function wire(g){
  const games=scoreSlate(g)
  if(!games.length)return ''
  const offset=(g.score[0].pitches+g.score[1].pitches)%games.length
  return '<aside class="slb-wire"><b>League scores · Sim</b>'+[0,1,2].slice(0,games.length).map(n=>{
    const {clubs:[a,h],score:[x,y],label}=games[(offset+n)%games.length]
    return `<span>${a} <strong>${x}</strong> &nbsp; ${h} <strong>${y}</strong> <em>${label}</em></span>`
  }).join('')+'</aside>'
}

export function hitNumbers(p){
  if(!p||p.dash||p.dropped||![p.speed,p.launch,p.air].every(Number.isFinite))return null
  const hang=p.catchTime??p.landing?.time??p.air
  return {exit:Math.round(p.speed*2.236936),angle:Math.round(p.launch),hang:Math.min(p.air,hang)}
}
export function contactGraphic(p){
  const n=hitNumbers(p)
  if(!n)return ''
  return `<aside class="slb-impact"><b>Ball tracking</b><span>Exit velocity<strong>${n.exit} mph</strong></span><span>Launch angle<strong>${n.angle}°</strong></span>${Number.isFinite(p.rangeFeet)?'<span>'+(p.landing?'Distance':'Projected')+'<strong>'+p.rangeFeet+' ft</strong></span>':''}</aside>`
}
export function coachBreak(g){
  if(g.phase!=='change'||g.rainDelay||!g.half||g.inning!==Math.ceil(g.opts.innings/2))return
  const side=1,lead=g.runs[1]-g.runs[0]
  const q=lead>0?1:lead<0?2:g.inning===1?0:3
  const [question,answer]=[
    ['What are you telling your hitters right now?','We’ve got to get a pitch we can drive. Stay patient.'],
    ['How do you protect this lead?','Throw strikes, trust our defense. Make them earn it.'],
    ['What gets you back in this game?','One good at bat. Get someone on, give the next guy a chance.'],
    ['What’s the key to breaking this tie?','We’ve got to win the little things. Get that leadoff hitter on.']
  ][q]
  return {manager:true,side,duration:9,lines:[[0,'color-'+(9+q),question],[3.7,'dugout-'+q,answer]]}
}

export function colorCall(g,clip){
  if(g.phase==='result'&&g.reviewResult){
    const {change,bag}=g.reviewResult
    return 'spots-'+(!change?3:bag?0:2)
  }
  if(g.phase!=='result'||g.walkoff||g.outs>=3||g.opts.practice||g.moundVisit)return
  const p=g.play
  if(p?.outs===2&&p.pivot)return 'spots-10'
  if(p?.ruling?.tag)return 'spots-4'
  if(p?.wallHit&&p.hit)return 'spots-5'
  if(p?.log?.some(x=>x.startsWith('Wide throw'))&&p.pickup?.base===1)return 'spots-9'
  if(g.stealResult?.startsWith('Stole'))return 'spots-11'
  if(p?.outs&&g.runs[1-g.half]-g.runs[g.half]===1&&g.on.some(Boolean))return 'spots-8'
  if(g.balls===3&&!g.strikes&&!g.done)return 'spots-7'
  if(g.strikes===2&&!g.done&&g.score?.[1-g.half]?.pitches>0&&g.score[1-g.half].pitches%3===0)return 'spots-6'
  if(p?.homer)return 'color-'+(p.air>4.6?7:15)
  if(p?.caught)return 'color-'+(p.air>4?7:5)
  if(p?.hit&&!p.dash)return 'color-'+(p.ground&&p.speed>40?1:p.runs?13:0)
  if(g.done)return
  if(clip?.previous&&clip.pitch.name!==clip.previous.name&&tunnel(clip.previous,clip.pitch).early<3)return 'color-6'
  if(g.balls===3&&g.strikes<2)return 'color-3'
  if(g.strikes===2)return 'color-2'
  if(g.on[0]&&g.outs<2)return 'color-4'
  if(g.msg==='Ball')return 'color-8'
}

// These use the same release, break and plate coordinates as Game.pitchStep.
export function pitchPoint(p,f){
  const [dx,dy]=pitchBreak(p,f)
  return [(p.origin?.[0]??-.335*p.side)*(1-f)+p.x*.284*f+dx,
    ((p.origin?.[1]??1.865)-1.027)*(1-f)+p.y*.432*f+.36*f*(1-f)+dy]
}
export function tunnel(a,b){
  const gap=f=>Math.hypot(...pitchPoint(a,f).map((v,i)=>v-pitchPoint(b,f)[i]))/.0254
  return {early:gap(.55),plate:gap(1)}
}
export function pitchOverlay(clip){
  const {pitch:b,previous:a}=clip
  if(!a)return ''
  const {early,plate}=tunnel(a,b)
  const paths=[a,b].map((p,i)=>{
    const path=Array.from({length:41},(_,j)=>{
      const [x,y]=pitchPoint(p,j/40)
      return [150+96*x,137-96*y]
    })
    const [x,y]=path.at(-1)
    return `<g stroke="${i?'#c8fb39':'#70dfff'}"><path d="M${path.join('L')}" fill="none" stroke-width="2.3" ${i?'':'stroke-dasharray="5 3"'}/><circle cx="${x}" cy="${y}" r="4" stroke-width="3" fill="#0b192b"/></g>`
  })
  return `<aside class="slb-tunnel" hidden><b>Pitch tunnel · Catcher view</b>
    <svg viewBox="0 0 300 210"><path d="M123 96H177V178H123ZM141 96V178M159 96V178M123 123H177M123 151H177" stroke="#92aac4" fill="#8fb1d31a"/>${paths.join('')}</svg>
    <div>Prior · ${a.name} &nbsp; ${a.mph} mph</div><div>Last · ${b.name} &nbsp; ${b.mph} mph</div>
    <p>Separation &nbsp; ${early.toFixed(1)}″ at 55% of flight &nbsp; / &nbsp; ${plate.toFixed(1)}″ at plate</p></aside>`
}
