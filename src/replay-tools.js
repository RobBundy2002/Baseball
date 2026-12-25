import {pitchOverlay} from './coverage.js'
import {clamp} from './game.js'

const grips={
  Fastball:[-15,15,0,'Four-seam'],Slider:[-3,19,32,'Offset fingers'],
  Curveball:[-16,5,63,'Middle finger on seam'],Changeup:[-23,4,-32,'Circle grip'],
  Sinker:[-10,10,-22,'Two-seam'],Cutter:[-5,16,18,'Off-center'],
  Splitter:[-31,31,0,'Split fingers'],Sweeper:[-8,11,54,'Across the seam']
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
    </svg><span>${caption}</span><small>${p.origin?'Release '+(p.origin[1]/.3048).toFixed(2)+' ft high · '+(Math.abs(p.origin[0])/.3048).toFixed(2)+' ft '+(p.origin[0]<0?'left':'right'):'Grip & spin illustration · pitch path'}</small></aside>`
}

export function replayTools(clip){
  const pitch=clip.pitch.mph
  return `<div class="film-tools">
    ${pitch?'<button data-film="pitch" aria-pressed="false">Grip & break</button>':''}
    ${clip.previous?'<button data-film="tunnel" aria-pressed="false">Pitch tunnel</button>':''}
    ${clip.arc?`<button data-film="arc" aria-pressed="true">Flight arc</button><span>${clip.arc.height} ft apex · ${clip.arc.distance} ft projected</span>`:''}
    ${clip.baseline?'<button data-film="baseline" aria-pressed="false">Line cam · ¼×</button>':''}
    ${clip.review?'<button data-film="tag">Freeze tag</button><button data-film="reverse" hidden>Opposite angle</button>':''}
    </div>${pitchOverlay(clip)}${pitch?pitchDiagram(clip.pitch):''}`
}

export function reviewAction(r,action,ui){
  const clip=r.saved
  const tunnel=ui.querySelector('.slb-tunnel')
  if(tunnel&&action!=='arc'){
    const show=action==='tunnel'&&tunnel.hidden
    tunnel.hidden=!show
    ui.querySelector('[data-film=tunnel]').setAttribute('aria-pressed',show)
    if(action==='tunnel'){
      r.pitchLab=false
      ui.querySelector('[data-film=pitch]').setAttribute('aria-pressed',false)
      r.paused=show
      ui.querySelector('[data-action=toggle-replay]').textContent=show?'Play':'Pause'
      return
    }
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
  lab.querySelector('.seams').setAttribute('transform',`rotate(${p.side*(spin+progress*850)} 60 60)`)
  const path=[]
  for(let i=0;i<=32;i++){
    const f=i/32,b=4*f*(1-f)
    path.push([183+(p.x*f+(p.origin?.[0]??-.335*p.side)/.284*(1-f)+p.dx*b/.284)*21,61-((1-f)*((p.origin?.[1]??1.865)-1.027)/.432+p.y*f+(.09+p.dy)*b/.432)*23])
  }
  lab.querySelector('.break-line').setAttribute('d','M'+path.map(pt=>pt.join(' ')).join('L'))
  const [x,y]=path[Math.round(progress*32)],dot=lab.querySelector('.break-dot')
  dot.setAttribute('cx',x);dot.setAttribute('cy',y)
}
