import {pitchPoint,pitchOverlay} from './coverage.js'
import {clamp} from './game.js'

const grips={
  Fastball:[-15,15,0,'Four-seam'],Slider:[-3,19,32,'Offset fingers'],
  Curveball:[-16,5,63,'Middle finger on seam'],Changeup:[-23,4,-32,'Circle grip'],
  Sinker:[-10,10,-22,'Two-seam'],Cutter:[-5,16,18,'Off-center'],
  Splitter:[-31,31,0,'Split fingers'],Sweeper:[-8,11,54,'Across the seam'],
  'Circle change':[-22,4,-46,'Thumb and index circle'],Slurve:[-14,9,47,'Angled seam'],
  'Two-seam':[-9,9,-9,'Along the narrow seams'],'12-6 curve':[-14,6,82,'Over the top'],
  'Knuckle curve':[-8,6,61,'Tucked index'],'Gyro slider':[-7,13,30,'Offset seam'],
  Forkball:[-38,38,0,'Deep split'],Screwball:[-15,7,-58,'Inside seam'],
  Palmball:[-24,24,-12,'Deep in the palm'],Knuckleball:[-12,12,4,'Fingertip grip']
}
// Replay positions are in metres. Stop at first possession, before any relay.
// Reaction is the first recorded movement of at least 20 cm, not controller latency.
export function routeStudy(clip){
  const points=[]
  let index
  for(const f of clip.frames||[]){
    const p=f.play
    if(!p||p.dash||p.dropped||p.homer||p.foul)continue
    points.push(f)
    index=p.touches?.[0]??p.catchIndex??p.holder
    if(index>=0)break
  }
  if(!(index>=0)||points.length<3)return
  const first=points[0],last=points.at(-1),elapsed=last.time-first.time
  const path=points.map(f=>f.fielders?.[index])
  if(!path.every(Boolean)||!(elapsed>.18))return
  const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v)
  const direct=dist(path[0],path.at(-1))
  const length=path.slice(1).reduce((sum,pos,i)=>sum+dist(pos,path[i]),0)
  const step=path.findIndex(pos=>dist(pos,path[0])>=.2)
  if(length<.7||step<0)return
  const reaction=points[step].time-first.time
  const xs=path.map(([x])=>x),zs=path.map(([,z])=>z)
  const cx=(Math.max(...xs)+Math.min(...xs))/2,cz=(Math.max(...zs)+Math.min(...zs))/2
  const scale=Math.min(240/Math.max(1,Math.max(...xs)-Math.min(...xs)),100/Math.max(1,Math.max(...zs)-Math.min(...zs)))
  const projected=path.map(([x,z])=>[150+(x-cx)*scale,68+(z-cz)*scale].map(v=>Math.round(v)).join(','))
  // Difficulty estimate for an average fielder from distance and available time.
  const required=direct/Math.max(.18,elapsed-.25)
  const chance=last.play.caught&&index>=6?Math.round(100/(1+Math.exp((required-6.25)/1.16))):null
  return {index,reaction,elapsed,feet:Math.round(length/.3048),efficiency:Math.round(100*direct/length),chance,projected}
}
export function routeGraphic(clip){
  const data=routeStudy(clip)
  if(!data)return ''
  const {index,feet,reaction,elapsed,efficiency,chance,projected}=data
  const [x,y]=projected[0].split(','),[u,v]=projected.at(-1).split(',')
  const pos=['P','C','1B','2B','3B','SS','LF','CF','RF'][index]
  return `<aside class="slb-tunnel sln-route" hidden><b>${pos} · Route to the ball</b>
    <svg viewBox="0 0 300 136" role="img" aria-label="Actual path in gold and direct line in blue">
      <path d="M0 68H300M150 0V136" stroke="#ffffff20"/>
      <path d="M${x},${y}L${u},${v}" stroke="#70dfff" stroke-width="5" stroke-dasharray="6 4"/>
      <polyline points="${projected.join(' ')}" fill="none" stroke="#ffc558" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="${x}" cy="${y}" r="6" fill="#70dfff"/><circle cx="${u}" cy="${v}" r="6" fill="#ffc558"/>
    </svg><div>${feet} ft covered · ${efficiency}% efficient</div>
    <div>${reaction.toFixed(2)} s first step · ${elapsed.toFixed(2)} s to ball</div>
    ${chance==null?'':'<p>Estimated catch chance · '+chance+'% for an average fielder</p>'}</aside>`
}
// Nominal spin for the replay seam animation, not measured tracking data.
const spinProfile={'Fastball':2320,'Slider':2490,'Curveball':2600,'Changeup':1750,'Sinker':2150,
  'Cutter':2410,'Splitter':1400,'Sweeper':2690,'Circle change':1650,'Slurve':2520,
  'Two-seam':2120,'12-6 curve':2700,'Knuckle curve':2530,'Gyro slider':2450,'Forkball':1120,
  'Screwball':1870,'Palmball':1270,'Knuckleball':84}
export function modeledSpin(p){
  const nominal=spinProfile[p.name]??2100
  return Math.round(nominal*p.mph/(p.speed||p.mph||1))
}
export function trackingRead(p){
  const inches=v=>Math.round(v/.0254)
  const x=inches(p.x*.284),y=inches(p.y*.432)
  const at=(n,a,b)=>Math.abs(n)+'″ '+(n<0?a:b)
  return `<small>Model · ${modeledSpin(p)} rpm · ${Math.abs(inches(p.dx||0))}″ lateral · ${Math.abs(inches(p.dy||0))}″ drop</small>
    <small>Plate · ${x?at(x,'left','right'):'center'} / ${y?at(y,'low','high'):'middle'}</small>`
}
export function pitchDiagram(p){
  const [l,r,angle,caption]=grips[p.name]||grips.Fastball
  return `<aside class="pitch-lab" hidden><small>Pitch study · ${p.mph} mph</small><strong>${p.name}</strong>
    <svg viewBox="0 0 240 122" aria-label="Illustrated grip and movement">
      <defs><radialGradient id="hide" cx=".3" cy=".22" r=".82">
        <stop stop-color="white"/><stop offset=".72" stop-color="#f6ecda"/><stop offset="1" stop-color="#9f9483"/>
      </radialGradient></defs>
      <circle cx="60" cy="60" r="48" fill="url(#hide)"/>
      <g class="seams" fill="none" stroke="#ac3221" stroke-width="4" stroke-dasharray="2 2">
        <path d="M32 21Q74 60 32 99M88 21Q46 60 88 99"/></g>
      <g fill="#213b59bb" stroke="#fff" stroke-width="1.5" transform="rotate(${angle*p.side} 60 60)">
        ${[l,r].map(x=>`<rect x="${51+x*p.side}" y="24" width="18" height="49" rx="9"/>`).join('')}
        <ellipse cx="60" cy="88" rx="14" ry="8"/></g>
      <g stroke="#8baec5" fill="none"><rect x="159" y="25" width="48" height="72"/><path d="M175 25V97M191 25V97M159 49H207M159 73H207"/></g>
      <path class="break-line" fill="none" stroke="#d1fa3f" stroke-width="3"/>
      <circle class="break-dot" r="5" fill="#fff"/>
    </svg><span>${caption}</span>${trackingRead(p)}<small>${p.origin?'Release '+(p.origin[1]/.3048).toFixed(2)+' ft high · '+(Math.abs(p.origin[0])/.3048).toFixed(2)+' ft '+(p.origin[0]<0?'left':'right'):'Grip & spin illustration · pitch path'}</small></aside>`
}

export function replayTools(clip){
  const pitch=clip.pitch.mph,route=routeGraphic(clip)
  return `<div class="film-tools">
    ${route?'<button data-film="route" aria-pressed="false">Fielding route</button>':''}
    ${pitch?'<button data-film="pitch" aria-pressed="false">Grip & break</button>':''}
    ${clip.previous?'<button data-film="tunnel" aria-pressed="false">Pitch tunnel</button>':''}
    ${clip.arc?`<button data-film="arc" aria-pressed="true">Flight arc</button><span>${clip.arc.height} ft apex · ${clip.arc.distance} ft projected</span>`:''}
    ${clip.baseline?'<button data-film="baseline" aria-pressed="false">Line cam · ¼×</button>':''}
    ${clip.review?'<button data-film="tag">Freeze tag</button><button data-film="reverse" hidden>Opposite angle</button>':''}
    </div>${route}${pitchOverlay(clip)}${pitch?pitchDiagram(clip.pitch):''}`
}

export function reviewAction(r,action,ui){
  const clip=r.saved
  if(action!=='arc'){
    for(const key of ['route','tunnel']){
      const panel=ui.querySelector(key==='route'?'.sln-route':'.slb-tunnel:not(.sln-route)')
      if(!panel)continue
      panel.hidden=action!==key||!panel.hidden
      ui.querySelector('[data-film='+key+']').setAttribute('aria-pressed',!panel.hidden)
      if(action===key){
        r.pitchLab=false
        ui.querySelector('[data-film=pitch]')?.setAttribute('aria-pressed',false)
        r.paused=!panel.hidden
        if(key==='route'&&r.paused)r.seek((clip.contact||0)+routeStudy(clip).elapsed)
        ui.querySelector('[data-action=toggle-replay]').textContent=r.paused?'Play':'Pause'
      }
    }
    if(action==='route'||action==='tunnel')return
  }
  if(action==='arc'){
    r.showArc=!r.showArc
    ui.querySelector('[data-film=arc]').setAttribute('aria-pressed',r.showArc)
    ui.querySelector('.film-tools span').hidden=!r.showArc
    return
  }
  const line=action==='baseline'&&!r.baseline
  if(r.baseline)r.speed=r.priorSpeed
  r.baseline=line
  ui.querySelector('[data-film=baseline]')?.setAttribute('aria-pressed',line)
  r.pitchLab=action==='pitch'&&!r.pitchLab
  r.reviewSide=action==='reverse'?-r.reviewSide:action==='tag'&&!r.reviewSide?1:0
  const side=ui.querySelector('[data-film=reverse]')
  if(side){
    side.hidden=!r.reviewSide
    ui.querySelector('[data-film=tag]').textContent=r.reviewSide?'Exit freeze':'Freeze tag'
  }
  ui.querySelector('[data-film=pitch]')?.setAttribute('aria-pressed',r.pitchLab)
  if(line){
    r.priorSpeed=r.speed;r.speed=.25
    r.seek(clip.baseline.at-1.06)
  }else if(r.pitchLab){
    r.speed=.25
    r.seek(clip.pitch.wind-.38)
  }else if(r.reviewSide){
    r.seek(clip.review.at)
  }else if(action==='pitch')r.speed=.75
  r.paused=!!r.reviewSide
  ui.querySelector('#speed').value=r.speed
  ui.querySelector('[data-action=toggle-replay]').textContent=r.paused?'Play':'Pause'
  r.discontinuity=true
}

export function reviewFrame(g,r,ui){
  if(r.baseline)g.lineCam=r.saved.baseline
  if(r.reviewSide)g.freeze={side:r.reviewSide,base:r.saved.review.base}
  if(r.showArc)g.arc=r.saved.arc
  const lab=ui.querySelector('.pitch-lab')
  if(!lab)return
  g.pitchLab=r.pitchLab&&!g.play
  lab.hidden=!g.pitchLab
  if(!g.pitchLab)return
  const p=g.pitch,progress=g.phase==='delivery'?clamp((g.age-p.wind)/p.travel):1
  const spin=grips[p.name]?.[2]||0
  lab.querySelector('.seams').setAttribute('transform',`rotate(${p.side*(spin+progress*modeledSpin(p)*6*p.travel)} 60 60)`)
  const path=[]
  for(let i=0;i<=32;i++){
    const [x,y]=pitchPoint(p,i/32)
    path.push([183+x/.284*21,61-y/.432*23])
  }
  lab.querySelector('.break-line').setAttribute('d','M'+path.map(pt=>pt.join(' ')).join('L'))
  const [x,y]=path[Math.round(progress*32)],dot=lab.querySelector('.break-dot')
  dot.setAttribute('cx',x);dot.setAttribute('cy',y)
}
