import {drawHitter} from './stadium-graphics.js'
import {pitcherLine} from './pregame-plan.js'
import './match-report.css'

export function story(g){
  const s=g.stat(g.hitter),prev=g.atBats?.find(a=>a.id===g.hitter.id)
  if(s.h>=2)return s.h+' for '+s.ab+' today · '+s.rbi+' RBI'
  if(s.ab>=3&&!s.h)return 'Looking for a first hit · 0 for '+s.ab
  if(prev)return prev.what+' · '+prev.inning
  if(g.opts.championship)return 'Championship · '+g.hitter.hometown
  return ''
}

export function contactLabel(input){
  if(!input?.offset)return ''
  const [x,y]=input.offset
  const side=Math.abs(x)<.18?'':x>0?'left':'right'
  const level=Math.abs(y)<.15?'':y>0?'low':'high'
  const miss=[level,side].filter(Boolean).join(' ')
  return miss?'Barrel '+miss:'On barrel'
}

function portrait(node,club,p,home){
  const canvas=document.createElement('canvas')
  canvas.width=292;canvas.height=330
  const c=canvas.getContext('2d')
  c.translate(0,-112);c.textAlign='center';c.textBaseline='middle'
  drawHitter(c,club,p,home)
  node.prepend(canvas)
}

// Each comparison uses the selected nine and starter, including a last-minute swap.
export function broadcastPanel(root,g,cue,chapter){
  root.querySelector('.match-pair')?.remove()
  if(chapter===3){
    root.querySelectorAll('.lineup').forEach((lineup,side)=>{
      const team=g.teams[side]
      lineup.querySelectorAll('li').forEach((row,i)=>{
        row.style.setProperty('--row',i)
        if(!row.querySelector('canvas'))portrait(row,team,team.roster[i],!!side)
      })
    })
  }
  if(cue.part==='lineup'){
    const card=root.querySelector('.venue-intro')
    const team=g.teams[cue.side]
    card.querySelector('.mascot')?.remove()
    portrait(card,team,team.roster[cue.i],!!cue.side)
    return
  }
  const arms=cue.part==='team'&&cue.side===1
  if(cue.part!=='team')return
  const panel=document.createElement('section')
  panel.className='match-pair'
  panel.innerHTML='<b>'+(arms?'Pitching matchup':'Bats to watch')+'</b>'
  g.teams.forEach((club,i)=>{
    const p=arms?club.roster[9]:club.roster.slice(0,9).sort((a,b)=>b.contact+b.power-a.contact-a.power)[0]
    const row=document.createElement('div')
    row.style.setProperty('--team',club.primary)
    row.innerHTML='<div><small>'+club.id+'  /  #'+p.number+'</small><strong></strong><span></span></div>'
    row.querySelector('strong').textContent=p.name
    row.querySelector('span').textContent=arms?pitcherLine(p):p.contact+' CON · '+p.power+' PWR'
    portrait(row,club,p,!!i)
    panel.append(row)
  })
  root.append(panel)
}

export function scouting(g,choices=[]){
  return '<div class="charts">'+g.teams.map((team,i)=>{
    const id=team.roster[choices[i]]?.id
    const pitches=(g.heat||[]).filter(row=>row.half===i&&(id==null||row.id===id))
    const hits=pitches.filter(row=>row.hit&&Number.isFinite(row.angle))
    const bins=Array(25).fill(0)
    const bin=x=>Math.max(0,Math.min(4,Math.round(x*1.5)+2))
    for(const p of pitches)bins[bin(-p.y)*5+bin(p.x)]++
    const peak=Math.max(1,...bins)
    const cells=bins.map((count,k)=>{
      const x=k%5*16+2,y=Math.floor(k/5)*16+2
      return `<rect x="${x}" y="${y}" width="15" height="15" fill="#fd9c4b" opacity="${count?.24+.72*count/peak:.06}"/>
        <text x="${x+7.5}" y="${y+11}" font-size="10" text-anchor="middle" fill="white">${count||''}</text>`
    }).join('')
    const dots=hits.map(p=>{
      const d=Math.min(72,p.distance*.16)
      return `<circle cx="${65+d*Math.sin(p.angle)}" cy="${78-d*Math.cos(p.angle)}" r="2.85" fill="#ffd577"/>`
    }).join('')
    return `<section><b>${team.id} at bat</b>
      <select data-scout="${i}" aria-label="${team.id} batter">
        <option value="-1">All batters</option>
        ${team.roster.slice(0,9).map((p,n)=>`<option value="${n}" ${choices[i]===n?'selected':''}>#${p.number} ${p.name}</option>`).join('')}
      </select><figure><svg viewBox="0 0 84 84">${cells}<rect x="17" y="17" width="49" height="49" fill="none" stroke="#fff"/></svg>
      <figcaption>${pitches.length} ${pitches.length===1?'pitch':'pitches'} seen</figcaption></figure>
      <figure><svg viewBox="0 0 130 84"><path d="M65 78L14 27Q65 -14 116 27Z" fill="#194942" stroke="#80bab3"/><path d="M65 78l-15-15 15-15 15 15Z" stroke="#b5c6c8" fill="none"/>${dots}</svg>
      <figcaption>${hits.length} ${hits.length===1?'hit':'hits'} · projected</figcaption></figure></section>`
  }).join('')+'</div>'
}
