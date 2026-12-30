import {logo} from './art.js'
import {plateRates} from './game-panels.js'

export function scoreRibbon(g){
  const team=i=>{
    const t=g.teams[i]
    return `<div style="--club:${t.primary}">${logo(t)}<b>${t.id}</b><strong>${g.runs[i]}</strong></div>`
  }
  const bags=g.on.map((r,i)=>r?['first','second','third'][i]:'').filter(Boolean).join(', ')
  return `<div class="score-ribbon">${team(0)}
    <section><div class="bases" role="img" aria-label="${bags?'Runners on '+bags:'Bases empty'}">${g.on.map(r=>'<i class="'+(r?'occupied':'')+'"></i>').join('')}</div>
    <div><b>${g.label}</b><small>${g.balls}–${g.strikes} · ${g.outs} OUT${g.outs===1?'':'S'}</small></div></section>${team(1)}</div>`
}

export function switchPanels(root,labels,selected,onChange){
  const panels=[...root.children]
  const nav=document.createElement('div')
  nav.className='menu-tabs'
  nav.innerHTML=labels.map(label=>'<button>'+label+'</button>').join('')
  root.before(nav)
  function select(n){
    panels.forEach((panel,i)=>{
      panel.hidden=n!==i
      nav.children[i].setAttribute('aria-pressed',n===i)
    })
    onChange?.(n)
  }
  ;[...nav.children].forEach((button,i)=>button.onclick=()=>select(i))
  select(selected)
}

const groups=[
  ['Batting',['AB','H','R','HR','RBI','BB','HBP','K','SB','AVG','OBP','SLG'],s=>[s.ab,s.h,s.r,s.hr,s.rbi,s.bb,s.hbp||0,s.k,s.sb,...plateRates(s)]],
  ['Pitching',['IP','H','ER','BB','SO','P','ERA','WHIP'],s=>[Math.floor(s.outs/3)+'.'+s.outs%3,s.ha,s.er,s.bba,s.so,s.pitches,
    s.outs?(27*s.er/s.outs).toFixed(2):'—',s.outs?(3*(s.ha+s.bba)/s.outs).toFixed(2):'—']],
  ['Fielding',['PO','A','E'],s=>[s.po,s.assists,s.errors]]
]
export function boxRows(g,team,group,index=-1,direction=-1){
  const rows=[]
  for(const p of g.players[team]){
    const st=g.stat(p)
    const arm=st.outs||st.pitches||st.ha||st.bba||st.so||st.er
    if(group===1&&!arm)continue
    if(group===0&&!(st.ab||st.h||st.bb||st.r||st.hbp||st.sf||st.sh||st.sb||st.cs))continue
    rows.push({name:p.name,values:groups[group][2](st)})
  }
  if(index<0)return rows
  return rows.sort((a,b)=>{
    const x=a.values[index],y=b.values[index]
    if(x==='—'||y==='—')return Number(x==='—')-Number(y==='—')
    return direction*(Number(x)-Number(y))
  })
}
export function boxTables(g,root){
  root.innerHTML=groups.map(() => '<div></div>').join('')
  function render(n){
    const panel=root.children[n]
    let index=-1,direction=-1
    function draw(){
      panel.innerHTML=g.teams.map((t,i)=>`<h3>${logo(t)}${t.state} ${t.nickname}</h3><div class="scroll"><table>
        <thead><tr><th><button data-stat="-1" title="Restore player order">Player</button></th>
        ${groups[n][1].map((label,j)=>`<th aria-sort="${index!==j?'none':direction>0?'ascending':'descending'}"><button data-stat="${j}">${label}${index!==j?'':direction>0?' ↑':' ↓'}</button></th>`).join('')}</tr></thead>
        <tbody>${boxRows(g,i,n,index,direction).map(row=>'<tr><th>'+row.name+'</th>'+row.values.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`).join('')
    }
    panel.onclick=e=>{
      const b=e.target.closest('[data-stat]')
      if(!b)return
      const j=+b.dataset.stat
      const side=[...panel.querySelectorAll('table')].indexOf(b.closest('table'))
      const scroll=b.closest('.scroll').scrollLeft
      direction=j===index?-direction:-1
      index=j
      draw()
      const table=panel.querySelectorAll('table')[side]
      table.parentNode.scrollLeft=scroll
      table.querySelector('[data-stat="'+j+'"]').focus({preventScroll:true})
    }
    draw()
  }
  switchPanels(root,groups.map(group=>group[0]),0,render)
}
