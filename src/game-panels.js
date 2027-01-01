import {forecast} from './coverage.js'
import {repertoire} from './strategy.js'
import {rates,newStatLine} from './franchise-stats.js'

// Keep pregame ratings as the prior. Model remaining scoring chances from
// unspent outs and occupied bases, without sampling game RNG or simulating play.
export function winEstimate(g){
  if(g.phase==='final')return g.runs[1]>g.runs[0]?100:0
  const prior=Math.min(.99,Math.max(.01,forecast(g.teams).odds[1]/100))
  const outs=Math.min(3,g.outs)
  const next=Math.max(g.opts.innings-g.inning,0)*3
  const away=next+(g.half?0:3-outs),home=next+(g.half?3-outs:3)
  const runners=g.on.reduce((sum,r,i)=>sum+(r?(i+1)*.18:0),0)*(3-outs)/3
  const edge=g.runs[1]-g.runs[0]+(home-away)*.15+(g.half?1:-1)*runners
  const remaining=(away+home)/(6*g.opts.innings)
  const logit=Math.log(prior/(1-prior))*Math.sqrt(remaining)+1.65*edge/Math.sqrt(.6+(away+home)*.17)
  return Math.max(1,Math.min(99,Math.round(100/(1+Math.exp(-logit)))))
}

// Store both values on the at-bat so a review can rewind the whole record.
export function plateOdds(g){
  if(!Number.isFinite(g.winBefore))return null
  const late=g.inning>=g.opts.innings
  const [away,home]=g.runs
  const final=g.walkoff||late&&g.outs===3&&(g.half?home!==away:home>away)
  const after=final?Number(home>away)*100:winEstimate(g)
  return [g.winBefore,after]
}
export function probabilityLine(g){
  const odds=g.done&&g.atBats?.[0]?.odds
  if(!odds||g.decision?.automatic)return ''
  const [a,b]=odds,change=b-a
  if(Math.abs(change)<8)return ''
  const winner=g.teams[Number(change>0)].id
  return '<small class="sln-odds">'+winner+' win estimate · '+(change>0?a:100-a)+'% → '+(change>0?b:100-b)+'% (+'+Math.abs(change)+' pts)</small>'
}
export function oddsChart(g){
  const log=(g.atBats||[]).filter(a=>a.odds).reverse()
  if(!log.length)return ''
  const odds=[log[0].odds[0],...log.map(a=>a.odds[1])]
  const path=odds.map((v,i)=>[i*400/log.length,101-v].join(',')).join(' ')
  const current=odds.at(-1)
  return '<figure class="sln-chart"><figcaption>Home win estimate · '+g.teams[1].id+' '+current+'%</figcaption>'+
    '<svg viewBox="0 0 400 102" preserveAspectRatio="none" aria-label="Estimated win probability by plate appearance">'+
    '<path d="M0 51H400" stroke="#98abc0" stroke-dasharray="4 5"/><polygon points="0,101 '+path+' 400,101" fill="#ffc56125"/>'+
    '<polyline points="'+path+'" fill="none" stroke="#ffc561" stroke-width="3" stroke-linejoin="round"/></svg></figure>'
}

export function milestones(g){
  if(!g.opts.franchise)return []
  const marks=[]
  for(const player of g.players.flat()){
    if(!player.season)continue
    const today=g.stats.get(player.id)
    if(!today)continue
    for(const [key,step,label] of [['hr',10,'HR'],['h',50,'hits'],['rbi',25,'RBI'],['so',50,'strikeouts']]){
      const before=player.season[key]||0,total=before+(today[key]||0)
      if(Math.floor(total/step)>Math.floor(before/step))marks.push(player.name+' · '+step*Math.floor(total/step)+' '+label)
    }
  }
  return marks
}

export function gameSummary(g,weather,time){
  const marks=milestones(g)
  const clouds=weather.wet>.1?'Rain':weather.cover>.69?'Overcast':weather.cover>.4?'Partly cloudy':'Clear'
  return `<div class="pause-field"><span>${time} · ${clouds}</span></div>
    <div class="pause-pair">${[g.hitter,g.pitcher].map((p,i)=>`<div style="--club:${(i?g.defense:g.offense).primary}"><div>
    <small>${i?p.throws+'HP · '+Math.round(g.energy)+'% energy':'At bat · '+g.stat(p).h+' for '+g.stat(p).ab}</small>
    <strong>${p.name}</strong></div></div>`).join('')}</div>
    ${oddsChart(g)}
    ${marks.length?'<h3>Season milestones</h3><p>'+marks.join('<br>')+'</p>':''}
    `
}

export function pitchingPreview(p,readiness){
  const pitches=repertoire(p)
  return `<div class="pitch-preview"><span>${p.throws}HP · ${p.arm} ARM</span><b>${pitches.map(q=>q.name+' '+q.speed).join(' / ')} mph</b>
    <progress max="1" value="${readiness}" aria-label="${p.name} readiness"></progress></div>`
}

export function pitchSummary(pitches){
  if(!pitches.length)return ''
  const count=pitches.length
  const zone=pitches.filter(p=>Math.abs(p.x)<=1&&Math.abs(p.y)<=1).length
  const avg=pitches.reduce((n,p)=>n+p.mph,0)/count
  return `<details class="pitch-history"><summary>Pitch log · ${avg.toFixed(1)} mph avg · ${Math.round(zone/count*100)}% in zone</summary>
    <ol reversed start="${count}">${pitches.slice(-20).reverse().map(p=>`<li>${p.type} · ${p.mph} mph · ${p.hit?'Hit':Math.abs(p.x)<=1&&Math.abs(p.y)<=1?'In zone':'Outside'}</li>`).join('')}</ol></details>`
}

export function plateRates(s){
  const {avg,obp,slg}=rates({...newStatLine(),...s})
  return [avg,obp,slg].map(n=>n==null?'—':n.toFixed(3).replace(/^0\./,'.'))
}

export function clipEvents(clip){
  const first=key=>clip.frames.find(f=>f.play?.[key])?.time-clip.start
  const events=[['Release',clip.pitch.mph?clip.pitch.wind:null],['Contact',clip.contact],['Pickup',first('pickup')],['Throw',first('throw')],['Tag',clip.review?.at]]
  return events.filter(([,t])=>Number.isFinite(t)&&t>=0&&t<=clip.duration).sort((a,b)=>a[1]-b[1])
}
export function timeline(clip){
  return `<div class="timeline"><input aria-label="Seek replay" id="scrub" type="range" min="0" max="1" step=".001" value="0">
    <div>${clipEvents(clip).map(([name,t])=>`<button data-jump="${t}" title="Go to ${name} at ${t.toFixed(2)} s" aria-label="${name} at ${t.toFixed(2)} seconds" style="--cue:${100*t/clip.duration}%"></button>`).join('')}</div></div>`
}
export function pitchPath(p){
  if(!p?.mph||!Number.isFinite(p.dx)||!Number.isFinite(p.dy))return ''
  const inches=n=>Math.round(Math.abs(n)/.0254)
  return `<span class="pitch-path">${p.name} · ${p.mph} mph · ${inches(p.dx)}″ lateral · ${inches(p.dy)}″ drop</span>`
}
