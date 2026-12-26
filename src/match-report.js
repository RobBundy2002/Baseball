import {drawHitter} from './stadium-graphics.js'
import {pitcherLine} from './pregame-plan.js'
import {pitchSummary} from './game-panels.js'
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

export function portrait(node,club,p,home){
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
    const batters=(g.players?.[i]??team.roster).filter(p=>team.roster.slice(0,9).some(b=>b.id===p.id)||(g.heat||[]).some(row=>row.id===p.id))
    const id=batters[choices[i]]?.id
    const history=(g.heat||[]).filter(row=>row.half===i)
    const ace=g.teams[1-i].roster[9]
    const arms=[...new Map([[ace.id,ace.name],...history.filter(r=>r.pitcherId!=null).map(r=>[r.pitcherId,r.pitcher])])]
    const arm=arms[choices[2+i]]
    const pitches=history.filter(row=>(id==null||row.id===id)&&(!arm||row.pitcherId===arm[0]))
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
        ${batters.map((p,n)=>`<option value="${n}" ${choices[i]===n?'selected':''}>#${p.number} ${p.name}</option>`).join('')}
      </select>
      <select data-scout="${i+2}" aria-label="Pitcher against ${team.id}">
        <option value="-1">All pitchers</option>
        ${arms.map(([,name],n)=>`<option value="${n}" ${choices[2+i]===n?'selected':''}>vs. ${name}</option>`).join('')}
      </select><figure><svg viewBox="0 0 84 84">${cells}<rect x="17" y="17" width="49" height="49" fill="none" stroke="#fff"/></svg>
      <figcaption>${pitches.length} ${pitches.length===1?'pitch':'pitches'} seen</figcaption></figure>
      <figure><svg viewBox="0 0 130 84"><path d="M65 78L14 27Q65 -14 116 27Z" fill="#194942" stroke="#80bab3"/><path d="M65 78l-15-15 15-15 15 15Z" stroke="#b5c6c8" fill="none"/>${dots}</svg>
      <figcaption>${hits.length} ${hits.length===1?'hit':'hits'} · projected</figcaption></figure>${pitchSummary(pitches)}</section>`
  }).join('')+defenseChart(g,choices[4])+'</div>'
}
function defenseChart(g,slot=-1){
  const labels=['P','C','1B','2B','3B','SS','LF','CF','RF']
  const selected=g.fielders[slot]
  const player=selected&&g.defender(slot)
  const detail=selected?`${player.name} · ${Math.round(Math.hypot(...selected)/.3048)} ft from home<br>${player.field} fielding · ${player.arm} arm · ${player.speed} speed`:'Select a defender for positioning and ratings'
  const dots=g.fielders.map(([x,z],i)=>`<g transform="translate(${115+x} ${119+z})">
    <title>${g.defender(i).name} · ${Math.round(Math.hypot(x,z)/.3048)} ft</title>
    <circle r="6" fill="${slot===i?'#ffcf61':'#fff'}"/><text y="2.1" text-anchor="middle" font-size="6.5" font-weight="bold" fill="#0b1e32">${labels[i]}</text></g>`).join('')
  return `<section class="tv-defense"><b>${g.defense.id} defense · ${g.shift}</b>
    <svg viewBox="0 0 230 135"><path d="M115 119L38 42Q115 -36 192 42Z" fill="#194942" stroke="#80bab3"/>
    <path d="M115 119l-19.4-19.4 19.4-19.4 19.4 19.4Z" fill="none" stroke="#b5c6c8"/>
    ${selected?`<path d="M115 119l${selected.join(' ')}" stroke="#ffd577" stroke-dasharray="3 2"/>`:''}${dots}</svg>
    <div><select data-scout="4" aria-label="Defender"><option value="-1">All positions</option>
    ${labels.map((label,i)=>`<option value="${i}" ${slot===i?'selected':''}>${label} · ${g.defender(i).name}</option>`).join('')}
    </select><p>${detail}</p></div></section>`
}
